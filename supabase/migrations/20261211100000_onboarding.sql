-- Onboarding: owners pick a permanent address (slug) for their institution with a live
-- availability check, and the apps remember each person's last active institution so sign-in can
-- open it directly.

-- ---------------------------------------------------------------------------------------------
-- One definition of a valid slug, shared by the table check and the availability check.
-- Keep the reserved list identical to RESERVED_SLUGS in packages/core/src/lib/slug.ts.
-- ---------------------------------------------------------------------------------------------

create function private.is_valid_slug(p_slug text)
returns boolean
language sql
immutable
parallel safe
set search_path = ''
as $$
  select p_slug ~ '^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$'
    and pg_catalog.strpos(p_slug, '--') = 0
    and p_slug <> all (array[
    'about', 'account', 'accounts', 'admin', 'api', 'app', 'apps', 'assets', 'auth',
    'billing', 'blog', 'careers', 'cdn', 'community', 'contact', 'dashboard', 'demo', 'dev', 'docs',
    'email', 'files', 'forum', 'ftp', 'help', 'id', 'images', 'img', 'imap', 'internal',
    'jobs', 'learning-coral', 'learningcoral', 'legal', 'login', 'mail', 'media', 'mx', 'news', 'ns1',
    'ns2', 'onboarding', 'platform', 'pop', 'press', 'preview', 'pricing', 'privacy', 'prod', 'production',
    'root', 'sandbox', 'security', 'signin', 'signup', 'smtp', 'sso', 'stage', 'staging', 'static',
    'status', 'support', 'system', 'terms', 'test', 'webmail', 'www'
  ]);
$$;

revoke all on function private.is_valid_slug(text) from public;
grant execute on function private.is_valid_slug(text) to authenticated, service_role;

alter table public.institutions
  drop constraint institutions_slug_check,
  drop constraint institutions_slug_check1,
  add constraint institutions_slug_valid check (private.is_valid_slug(slug));

-- ---------------------------------------------------------------------------------------------
-- Availability check for the onboarding form. Signed-in people only. It answers yes or no and
-- reveals nothing else: an institution's address is public anyway.
-- ---------------------------------------------------------------------------------------------

create function public.is_slug_available(p_slug text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_slug text := lower(btrim(p_slug));
begin
  if (select auth.uid()) is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if v_slug is null or not private.is_valid_slug(v_slug) then
    return false;
  end if;
  return not exists (select 1 from public.institutions where slug = v_slug);
end;
$$;

revoke all on function public.is_slug_available(text) from public, anon;
grant execute on function public.is_slug_available(text) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- Last active institution. Kept in the private schema, readable only through the functions
-- below, so it never shows up when staff look at someone's profile. Deleted with the account.
-- ---------------------------------------------------------------------------------------------

create table private.user_state (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  last_institution_id uuid references public.institutions (id) on delete set null,
  updated_at timestamptz not null default now()
);

comment on table private.user_state is
  'Per-person app state (last active institution). Private; reached only through functions.';

create trigger set_updated_at
  before update on private.user_state
  for each row execute function private.set_updated_at();

create index user_state_last_institution_idx on private.user_state (last_institution_id);

revoke all on table private.user_state from public, anon, authenticated;
grant all on table private.user_state to service_role;

-- Remember the institution someone is working in. Only an institution they belong to.
create function public.set_last_institution(p_institution_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
begin
  if v_user_id is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if not private.is_member(p_institution_id) then
    raise exception 'Not a member of this institution' using errcode = '42501';
  end if;

  insert into private.user_state (user_id, last_institution_id)
  values (v_user_id, p_institution_id)
  on conflict (user_id) do update set last_institution_id = excluded.last_institution_id;
end;
$$;

revoke all on function public.set_last_institution(uuid) from public, anon;
grant execute on function public.set_last_institution(uuid) to authenticated;

-- Where to send someone after sign-in: their last active institution if they still belong to it
-- and it is active, otherwise their first active institution by name, otherwise nothing
-- (they go to onboarding).
create function public.my_home_institution()
returns table (id uuid, slug text, name text)
language sql
stable
security definer
set search_path = ''
as $$
  select i.id, i.slug, i.name
  from public.institutions i
  where i.status = 'active'
    and exists (
      select 1 from public.memberships m
      where m.institution_id = i.id and m.user_id = (select auth.uid())
    )
  order by
    (i.id is not distinct from (
      select s.last_institution_id from private.user_state s where s.user_id = (select auth.uid())
    )) desc,
    i.name,
    i.id
  limit 1;
$$;

revoke all on function public.my_home_institution() from public, anon;
grant execute on function public.my_home_institution() to authenticated;
