-- Invitations: owners and admins invite people to their institution with a role, and the invitee
-- accepts to get a membership.
--
-- Clients never write the table directly: everything goes through the functions below. Each
-- invitation carries a one-time secret token. Only its SHA-256 hash is stored, so a copy of the
-- database can't be used to accept invitations. The plain token is returned once, to the person
-- who creates (or refreshes) the invitation, to be sent to the invitee as a link.

-- ---------------------------------------------------------------------------------------------
-- Table
-- ---------------------------------------------------------------------------------------------

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions (id) on delete cascade,
  -- Stored trimmed and lower case. Length limit from RFC 5321.
  email text not null
    check (char_length(email) <= 254)
    check (email = lower(btrim(email)))
    check (email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  role public.member_role not null,
  token_hash bytea not null unique check (octet_length(token_hash) = 32),
  expires_at timestamptz not null,
  invited_by uuid references public.profiles (id) on delete set null,
  accepted_at timestamptz,
  accepted_by uuid references public.profiles (id) on delete set null,
  revoked_at timestamptz,
  revoked_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (accepted_at is null or revoked_at is null)
);

comment on table public.invitations is
  'Invitations to join an institution with a role. Holds the email of people who may not have an '
  'account yet, so used, revoked and expired invitations are purged after 30 days (GDPR).';
comment on column public.invitations.token_hash is
  'SHA-256 of the secret token. The token itself is never stored. Not readable by clients.';

-- At most one open invitation per institution, email and role. Inviting again refreshes it.
create unique index invitations_open_unique_idx
  on public.invitations (institution_id, email, role)
  where accepted_at is null and revoked_at is null;

create index invitations_institution_id_idx on public.invitations (institution_id, created_at desc);
create index invitations_invited_by_idx on public.invitations (invited_by);
create index invitations_accepted_by_idx on public.invitations (accepted_by);
create index invitations_revoked_by_idx on public.invitations (revoked_by);
create index invitations_expires_at_idx on public.invitations (expires_at);

create trigger set_updated_at
  before update on public.invitations
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------------------------
-- Row-level security and grants: owners and admins can read their institution's invitations,
-- except the token hash. No direct writes.
-- ---------------------------------------------------------------------------------------------

alter table public.invitations enable row level security;

revoke all on table public.invitations from public, anon, authenticated;
grant all on table public.invitations to service_role;
grant select (
  id, institution_id, email, role, expires_at, invited_by, accepted_at, accepted_by, revoked_at,
  revoked_by, created_at, updated_at
) on table public.invitations to authenticated;

create policy "Owners and admins can view their institution's invitations"
  on public.invitations for select to authenticated
  using ((select private.has_role(institution_id, array['owner', 'admin']::public.member_role[])));

-- ---------------------------------------------------------------------------------------------
-- Token helper
-- ---------------------------------------------------------------------------------------------

create function private.invitation_token_hash(p_token text)
returns bytea
language sql
immutable
strict
set search_path = ''
as $$
  select pg_catalog.sha256(pg_catalog.convert_to(p_token, 'UTF8'));
$$;

revoke all on function private.invitation_token_hash(text) from public;

-- ---------------------------------------------------------------------------------------------
-- Create (or refresh) an invitation
-- ---------------------------------------------------------------------------------------------

create function public.create_invitation(
  p_institution_id uuid,
  p_email text,
  p_role public.member_role,
  p_expires_in_days integer default 7
)
returns table (invitation_id uuid, token text, expires_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_email text := lower(btrim(p_email));
  v_token text;
  v_expires_at timestamptz;
  v_id uuid;
begin
  if v_user_id is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;

  if not private.has_role(p_institution_id, array['owner', 'admin']::public.member_role[]) then
    raise exception 'Only owners and admins can invite people' using errcode = '42501';
  end if;

  if p_role = 'owner'
     and not private.has_role(p_institution_id, array['owner']::public.member_role[]) then
    raise exception 'Only owners can invite owners' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.institutions where id = p_institution_id and status = 'active'
  ) then
    raise exception 'The institution is not active' using errcode = 'P0001';
  end if;

  if p_role is null then
    raise exception 'A role is required' using errcode = '22023';
  end if;

  if p_expires_in_days is null or p_expires_in_days not between 1 and 30 then
    raise exception 'Invitations expire after 1 to 30 days' using errcode = '22023';
  end if;

  -- 32 random bytes, hex encoded: 256 bits of entropy.
  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  v_expires_at := now() + make_interval(days => p_expires_in_days);

  insert into public.invitations (institution_id, email, role, token_hash, expires_at, invited_by)
  values (p_institution_id, v_email, p_role, private.invitation_token_hash(v_token), v_expires_at,
          v_user_id)
  on conflict (institution_id, email, role) where accepted_at is null and revoked_at is null
  do update set
    token_hash = excluded.token_hash,
    expires_at = excluded.expires_at,
    invited_by = excluded.invited_by
  returning id into v_id;

  return query select v_id, v_token, v_expires_at;
end;
$$;

comment on function public.create_invitation(uuid, text, public.member_role, integer) is
  'Invite an email address to an institution with a role. Inviting the same email and role again '
  'refreshes the open invitation with a new token and expiry; the old token stops working. Returns '
  'the plain token once.';

revoke all on function public.create_invitation(uuid, text, public.member_role, integer)
  from public, anon;
grant execute on function public.create_invitation(uuid, text, public.member_role, integer)
  to authenticated;

-- ---------------------------------------------------------------------------------------------
-- Revoke an open invitation
-- ---------------------------------------------------------------------------------------------

create function public.revoke_invitation(p_invitation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_invitation public.invitations;
begin
  if v_user_id is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;

  select * into v_invitation from public.invitations where id = p_invitation_id for update;

  -- The same answer for "doesn't exist" and "not yours", so other institutions can't be probed.
  if not found
     or not private.has_role(v_invitation.institution_id,
                             array['owner', 'admin']::public.member_role[]) then
    raise exception 'Invitation not found' using errcode = 'P0002';
  end if;

  if v_invitation.role = 'owner'
     and not private.has_role(v_invitation.institution_id, array['owner']::public.member_role[]) then
    raise exception 'Only owners can revoke owner invitations' using errcode = '42501';
  end if;

  if v_invitation.accepted_at is not null or v_invitation.revoked_at is not null then
    raise exception 'The invitation is no longer open' using errcode = 'P0001';
  end if;

  update public.invitations
  set revoked_at = now(), revoked_by = v_user_id
  where id = p_invitation_id;
end;
$$;

revoke all on function public.revoke_invitation(uuid) from public, anon;
grant execute on function public.revoke_invitation(uuid) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- Accept an invitation
-- ---------------------------------------------------------------------------------------------

create function public.accept_invitation(p_token text)
returns public.memberships
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_invitation public.invitations;
  v_email text;
  v_membership public.memberships;
begin
  if v_user_id is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;

  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then
    raise exception 'Invitation not found' using errcode = 'P0002';
  end if;

  select * into v_invitation
  from public.invitations
  where token_hash = private.invitation_token_hash(p_token)
  for update;

  if not found then
    raise exception 'Invitation not found' using errcode = 'P0002';
  end if;

  if v_invitation.accepted_at is not null then
    raise exception 'The invitation has already been used' using errcode = 'P0001';
  end if;

  if v_invitation.revoked_at is not null then
    raise exception 'The invitation has been revoked' using errcode = 'P0001';
  end if;

  if v_invitation.expires_at <= now() then
    raise exception 'The invitation has expired' using errcode = 'P0001';
  end if;

  -- Only the person the invitation was sent to can accept it, with a confirmed email address.
  select lower(btrim(email)) into v_email
  from auth.users
  where id = v_user_id and email_confirmed_at is not null;

  if v_email is null or v_email <> v_invitation.email then
    raise exception 'The invitation was sent to a different email address' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.institutions
    where id = v_invitation.institution_id and status = 'active'
  ) then
    raise exception 'The institution is not active' using errcode = 'P0001';
  end if;

  insert into public.memberships (institution_id, user_id, role, created_by)
  values (v_invitation.institution_id, v_user_id, v_invitation.role, v_invitation.invited_by)
  on conflict (institution_id, user_id, role) do nothing;

  select * into v_membership
  from public.memberships
  where institution_id = v_invitation.institution_id
    and user_id = v_user_id
    and role = v_invitation.role;

  update public.invitations
  set accepted_at = now(), accepted_by = v_user_id
  where id = v_invitation.id;

  return v_membership;
end;
$$;

comment on function public.accept_invitation(text) is
  'Accept an invitation with its token. The caller must be signed in with the confirmed email '
  'address the invitation was sent to. Returns the membership.';

revoke all on function public.accept_invitation(text) from public, anon;
grant execute on function public.accept_invitation(text) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- Retention (GDPR storage limitation): delete used, revoked and expired invitations once they are
-- older than the retention period. Only the platform runs this; scheduling comes later.
-- ---------------------------------------------------------------------------------------------

create function private.purge_invitations(p_retention interval default interval '30 days')
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cutoff timestamptz := now() - p_retention;
  v_count integer;
begin
  if p_retention is null or p_retention < interval '0' then
    raise exception 'Retention must be zero or more' using errcode = '22023';
  end if;

  delete from public.invitations
  where accepted_at < v_cutoff
     or revoked_at < v_cutoff
     or (accepted_at is null and revoked_at is null and expires_at < v_cutoff);

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function private.purge_invitations(interval) from public, anon, authenticated;
grant execute on function private.purge_invitations(interval) to service_role;
