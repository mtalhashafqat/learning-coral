-- Core tenancy: institutions (tenants), profiles and role memberships.
--
-- Every row of tenant data is walled off by row-level security. Nothing here is reachable through
-- the API unless this migration grants it explicitly (least privilege). Helper functions live in a
-- `private` schema that the API does not expose.

-- ---------------------------------------------------------------------------------------------
-- Private schema for helpers
-- ---------------------------------------------------------------------------------------------

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

-- Functions are executable by PUBLIC by default. Turn that off for everything created from now on;
-- each function below is granted to exactly the roles that need it.
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
alter default privileges in schema private revoke execute on functions from public, anon, authenticated;

create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------------------------

create type public.institution_kind as enum ('school', 'college', 'university', 'other');
create type public.institution_status as enum ('active', 'suspended');
create type public.member_role as enum ('owner', 'admin', 'teacher', 'parent', 'student');

-- ---------------------------------------------------------------------------------------------
-- Institutions (tenants)
-- ---------------------------------------------------------------------------------------------

create table public.institutions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 200),
  -- Subdomain: 3-63 characters, lowercase letters, digits and inner hyphens (DNS label rules).
  slug text not null unique
    check (slug ~ '^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$')
    check (slug not in (
      'www', 'app', 'api', 'admin', 'auth', 'login', 'signup', 'account', 'accounts', 'billing',
      'dashboard', 'mail', 'email', 'smtp', 'static', 'assets', 'cdn', 'status', 'docs', 'help',
      'support', 'blog', 'dev', 'staging', 'test', 'demo', 'learningcoral', 'learning-coral'
    )),
  kind public.institution_kind not null default 'school',
  -- ISO 3166-1 alpha-2, upper case.
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  -- IANA time zone name; validated by trigger against pg_timezone_names.
  timezone text not null default 'UTC',
  -- BCP 47 language tag, e.g. en, ur, pt-BR, zh-Hant.
  default_locale text not null default 'en'
    check (default_locale ~ '^[a-z]{2,3}(-[A-Z][a-z]{3})?(-([A-Z]{2}|[0-9]{3}))?$'),
  status public.institution_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.institutions is 'A tenant: one school, college or university.';

create function private.validate_institution()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = new.timezone) then
    raise exception 'Unknown time zone: %', new.timezone using errcode = '22023';
  end if;
  return new;
end;
$$;

create trigger validate_institution
  before insert or update of timezone on public.institutions
  for each row execute function private.validate_institution();

create trigger set_updated_at
  before update on public.institutions
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------------------------
-- Profiles (one per signed-in person; the minimum personal data)
-- ---------------------------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 100),
  -- Preferred language; null means "use the institution's default".
  locale text check (locale ~ '^[a-z]{2,3}(-[A-Z][a-z]{3})?(-([A-Z]{2}|[0-9]{3}))?$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is
  'Public-facing details of a signed-in person. Deleted with their auth account (GDPR erasure).';

create trigger set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

-- Create the profile when someone signs up.
create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    left(btrim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), 100)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------------------------------------
-- Memberships (person + institution + role; one row per role)
-- ---------------------------------------------------------------------------------------------

create table public.memberships (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.member_role not null,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  unique (institution_id, user_id, role)
);

comment on table public.memberships is
  'Who belongs to which institution, in which role. A person can hold several roles.';

create index memberships_user_id_idx on public.memberships (user_id);
create index memberships_created_by_idx on public.memberships (created_by);

-- An institution must always keep at least one owner. The check is skipped when the institution
-- or the person is being deleted (cascade), so account erasure is never blocked.
create function private.protect_last_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.role <> 'owner' then
    return old;
  end if;

  -- Serialise owner changes per institution so two owners can't remove each other at once.
  perform 1 from public.institutions where id = old.institution_id for update;
  if not found then
    return old; -- institution is being deleted
  end if;

  if not exists (select 1 from public.profiles where id = old.user_id) then
    return old; -- the person's account is being deleted
  end if;

  if not exists (
    select 1 from public.memberships
    where institution_id = old.institution_id
      and role = 'owner'
      and id <> old.id
  ) then
    raise exception 'An institution must keep at least one owner' using errcode = 'P0001';
  end if;

  return old;
end;
$$;

create trigger protect_last_owner
  before delete on public.memberships
  for each row execute function private.protect_last_owner();

-- ---------------------------------------------------------------------------------------------
-- Access helpers. SECURITY DEFINER so policies can look up memberships without recursing into
-- the memberships policies. They only ever answer about the calling user.
-- ---------------------------------------------------------------------------------------------

create function private.has_role(p_institution_id uuid, p_roles public.member_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.memberships
    where institution_id = p_institution_id
      and user_id = (select auth.uid())
      and role = any (p_roles)
  );
$$;

create function private.is_member(p_institution_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.memberships
    where institution_id = p_institution_id
      and user_id = (select auth.uid())
  );
$$;

-- True when the given person already belongs to the institution (any role). Answers only for
-- callers who are owners or admins there, so it can't be used to probe other institutions.
create function private.belongs_to(p_institution_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.memberships
    where institution_id = p_institution_id
      and user_id = p_user_id
  )
  and (select private.has_role(p_institution_id, array['owner', 'admin']::public.member_role[]));
$$;

-- True when the caller is staff (owner, admin or teacher) in an institution the target belongs to.
create function private.is_staff_of(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.memberships me
    join public.memberships them on them.institution_id = me.institution_id
    where me.user_id = (select auth.uid())
      and me.role in ('owner', 'admin', 'teacher')
      and them.user_id = p_user_id
  );
$$;

revoke all on function private.has_role(uuid, public.member_role[]) from public;
revoke all on function private.is_member(uuid) from public;
revoke all on function private.is_staff_of(uuid) from public;
revoke all on function private.belongs_to(uuid, uuid) from public;
grant execute on function private.belongs_to(uuid, uuid) to authenticated, service_role;
grant execute on function private.has_role(uuid, public.member_role[]) to authenticated, service_role;
grant execute on function private.is_member(uuid) to authenticated, service_role;
grant execute on function private.is_staff_of(uuid) to authenticated, service_role;

revoke all on function private.set_updated_at() from public;
revoke all on function private.validate_institution() from public;
revoke all on function private.handle_new_user() from public;
revoke all on function private.protect_last_owner() from public;

-- ---------------------------------------------------------------------------------------------
-- Creating an institution: the only way in for clients. The caller becomes its owner.
-- ---------------------------------------------------------------------------------------------

create function public.create_institution(
  p_name text,
  p_slug text,
  p_country_code text,
  p_kind public.institution_kind default 'school',
  p_timezone text default 'UTC',
  p_default_locale text default 'en'
)
returns public.institutions
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_institution public.institutions;
begin
  if v_user_id is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;

  insert into public.institutions (name, slug, kind, country_code, timezone, default_locale)
  values (btrim(p_name), lower(btrim(p_slug)), p_kind, upper(btrim(p_country_code)), p_timezone,
          p_default_locale)
  returning * into v_institution;

  insert into public.memberships (institution_id, user_id, role, created_by)
  values (v_institution.id, v_user_id, 'owner', v_user_id);

  return v_institution;
end;
$$;

revoke all on function public.create_institution(text, text, text, public.institution_kind, text, text)
  from public, anon;
grant execute on function public.create_institution(text, text, text, public.institution_kind, text, text)
  to authenticated;

-- ---------------------------------------------------------------------------------------------
-- Row-level security and grants
-- ---------------------------------------------------------------------------------------------

alter table public.institutions enable row level security;
alter table public.profiles enable row level security;
alter table public.memberships enable row level security;

-- Start from nothing, then grant exactly what each role needs.
revoke all on table public.institutions, public.profiles, public.memberships from public, anon, authenticated;
grant all on table public.institutions, public.profiles, public.memberships to service_role;

-- Institutions: members read; owners and admins edit details. Slug and status are platform-managed.
grant select on table public.institutions to authenticated;
grant update (name, kind, country_code, timezone, default_locale) on table public.institutions
  to authenticated;

create policy "Members can view their institutions"
  on public.institutions for select to authenticated
  using ((select private.is_member(id)));

create policy "Owners and admins can update their institution"
  on public.institutions for update to authenticated
  using ((select private.has_role(id, array['owner', 'admin']::public.member_role[])))
  with check ((select private.has_role(id, array['owner', 'admin']::public.member_role[])));

-- Profiles: everyone sees and edits their own; staff see people in their institutions.
grant select on table public.profiles to authenticated;
grant update (display_name, locale) on table public.profiles to authenticated;

create policy "People can view their own profile"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

create policy "Staff can view profiles in their institutions"
  on public.profiles for select to authenticated
  using ((select private.is_staff_of(id)));

create policy "People can update their own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Memberships: people see their own; staff see their institution's. Owners and admins can give
-- extra roles to people who already belong to the institution (new people join through
-- invitations, which come later); only owners can grant or remove the owner role. Anyone can
-- leave. No updates: change a role by adding the new one and removing the old one.
grant select on table public.memberships to authenticated;
grant insert (institution_id, user_id, role) on table public.memberships to authenticated;
grant delete on table public.memberships to authenticated;

create policy "People can view their own memberships"
  on public.memberships for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Staff can view memberships in their institution"
  on public.memberships for select to authenticated
  using ((select private.has_role(institution_id, array['owner', 'admin', 'teacher']::public.member_role[])));

create policy "Owners and admins can add roles to existing members"
  on public.memberships for insert to authenticated
  with check (
    (select private.has_role(institution_id, array['owner', 'admin']::public.member_role[]))
    and (role <> 'owner' or (select private.has_role(institution_id, array['owner']::public.member_role[])))
    and (select private.belongs_to(institution_id, user_id))
    and created_by = (select auth.uid())
  );

create policy "Owners and admins can remove memberships"
  on public.memberships for delete to authenticated
  using (
    (select private.has_role(institution_id, array['owner', 'admin']::public.member_role[]))
    and (role <> 'owner' or (select private.has_role(institution_id, array['owner']::public.member_role[])))
  );

create policy "People can leave an institution"
  on public.memberships for delete to authenticated
  using (user_id = (select auth.uid()));
