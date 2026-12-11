-- Onboarding: slug rules, the availability check, and the last active institution.
-- Runs inside one transaction that is rolled back, so it leaves nothing behind.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(24);

create function pg_temp.act_as(p_user uuid) returns void language plpgsql as $$
begin
  if p_user is null then
    perform set_config('request.jwt.claims', '{"role":"anon"}', true);
    execute 'set local role anon';
  else
    perform set_config('request.jwt.claims',
      json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
  end if;
end;
$$;
grant execute on function pg_temp.act_as(uuid) to anon, authenticated;

create function pg_temp.uid(p_name text) returns uuid language sql immutable as $$
  select case p_name
    when 'owner_a'  then 'a0000000-0000-4000-8000-000000000001'
    when 'owner_b'  then 'b0000000-0000-4000-8000-000000000001'
    when 'newcomer' then 'c0000000-0000-4000-8000-000000000001'
  end::uuid;
$$;
grant execute on function pg_temp.uid(text) to anon, authenticated;

create function pg_temp.inst(p_name text) returns uuid language sql stable as $$
  select current_setting('tests.inst_' || p_name)::uuid;
$$;
grant execute on function pg_temp.inst(text) to anon, authenticated;

insert into auth.users (id, email, aud, role, email_confirmed_at)
select pg_temp.uid(n), n || '@example.test', 'authenticated', 'authenticated', now()
from unnest(array['owner_a', 'owner_b', 'newcomer']) as n;

select pg_temp.act_as(pg_temp.uid('owner_a'));
select set_config('tests.inst_a',
  (public.create_institution('Zeta School', 'zeta', 'GB')).id::text, true);
select set_config('tests.inst_a2',
  (public.create_institution('Alpha Academy', 'alpha-academy', 'GB')).id::text, true);
select pg_temp.act_as(pg_temp.uid('owner_b'));
select set_config('tests.inst_b',
  (public.create_institution('Beta School', 'beta', 'PK')).id::text, true);
reset role;

-- ---------------------------------------------------------------------------------------------
-- Slug rules
-- ---------------------------------------------------------------------------------------------
-- 1-6
select ok(private.is_valid_slug('greenfield'), 'plain slug is valid');
select ok(private.is_valid_slug('st-marys-2'), 'inner hyphens and digits are valid');
select ok(not private.is_valid_slug('a--b'), 'double hyphen is invalid');
select ok(not private.is_valid_slug('ab'), 'two characters is too short');
select ok(not private.is_valid_slug('onboarding'), 'onboarding is reserved');
select ok(not private.is_valid_slug('Upper'), 'upper case is invalid');

-- 7
select pg_temp.act_as(pg_temp.uid('newcomer'));
select throws_ok(
  $$ select public.create_institution('Platform', 'admin', 'GB') $$,
  '23514', null, 'a reserved slug cannot be used for an institution');

-- ---------------------------------------------------------------------------------------------
-- Availability
-- ---------------------------------------------------------------------------------------------
-- 8-12
select ok(public.is_slug_available('greenfield'), 'a free slug is available');
select ok(not public.is_slug_available('beta'), 'a taken slug (another tenant) is not available');
select ok(not public.is_slug_available('  BETA '), 'taken check ignores case and spaces');
select ok(not public.is_slug_available('www'), 'a reserved slug is not available');
select ok(not public.is_slug_available('no'), 'an invalid slug is not available');

-- 13-14
select pg_temp.act_as(null);
select throws_ok($$ select public.is_slug_available('greenfield') $$, '42501', null,
  'anonymous visitors cannot check slugs');
select throws_ok($$ select * from public.my_home_institution() $$, '42501', null,
  'anonymous visitors have no home institution');

-- ---------------------------------------------------------------------------------------------
-- Last active institution
-- ---------------------------------------------------------------------------------------------
-- 15
select pg_temp.act_as(pg_temp.uid('newcomer'));
select is_empty($$ select * from public.my_home_institution() $$,
  'someone without institutions has no home (goes to onboarding)');

-- 16
select pg_temp.act_as(pg_temp.uid('owner_a'));
select is((select slug from public.my_home_institution()), 'alpha-academy',
  'without a last institution, the first by name is home');

-- 17-18
select lives_ok($$ select public.set_last_institution(pg_temp.inst('a')) $$,
  'a member can set their last institution');
select is((select slug from public.my_home_institution()), 'zeta',
  'the last institution is home');

-- 19
select throws_ok($$ select public.set_last_institution(pg_temp.inst('b')) $$, '42501', null,
  'cannot set an institution one does not belong to');

-- 20
reset role;
update public.institutions set status = 'suspended' where id = pg_temp.inst('a');
select pg_temp.act_as(pg_temp.uid('owner_a'));
select is((select slug from public.my_home_institution()), 'alpha-academy',
  'a suspended last institution is skipped');

-- 21
select pg_temp.act_as(pg_temp.uid('owner_b'));
select is((select slug from public.my_home_institution()), 'beta',
  'each person only gets their own institutions');

-- 22-23
select throws_ok($$ select * from private.user_state $$, '42501', null,
  'the state table is not readable directly');
select is((select count(*) from public.profiles where id = pg_temp.uid('owner_a')), 0::bigint,
  'other tenants still cannot see each other');

-- 24
reset role;
delete from auth.users where id = pg_temp.uid('owner_a');
select is((select count(*) from private.user_state where user_id = pg_temp.uid('owner_a')),
  0::bigint, 'state is erased with the account (GDPR)');

select * from finish();
rollback;
