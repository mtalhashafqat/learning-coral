-- Core tenancy: proves each institution's data is walled off and the role rules hold.
-- Runs inside one transaction that is rolled back, so it leaves nothing behind.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(72);

-- ---------------------------------------------------------------------------------------------
-- Fixtures: two schools, people in every role, a person in both schools and an outsider.
-- ---------------------------------------------------------------------------------------------

-- Act as a signed-in user (or as an anonymous visitor with null).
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
    when 'owner_a'   then 'a0000000-0000-4000-8000-000000000001'
    when 'admin_a'   then 'a0000000-0000-4000-8000-000000000002'
    when 'teacher_a' then 'a0000000-0000-4000-8000-000000000003'
    when 'parent_a'  then 'a0000000-0000-4000-8000-000000000004'
    when 'student_a' then 'a0000000-0000-4000-8000-000000000005'
    when 'owner_b'   then 'b0000000-0000-4000-8000-000000000001'
    when 'teacher_b' then 'b0000000-0000-4000-8000-000000000002'
    when 'student_b' then 'b0000000-0000-4000-8000-000000000003'
    when 'outsider'  then 'c0000000-0000-4000-8000-000000000001'
    when 'multi'     then 'c0000000-0000-4000-8000-000000000002'
  end::uuid;
$$;
grant execute on function pg_temp.uid(text) to anon, authenticated;

create function pg_temp.inst(p_name text) returns uuid language sql stable as $$
  select current_setting('tests.inst_' || p_name)::uuid;
$$;
grant execute on function pg_temp.inst(text) to anon, authenticated;

insert into auth.users (id, email, aud, role, raw_user_meta_data)
select pg_temp.uid(n), n || '@example.test', 'authenticated', 'authenticated',
       jsonb_build_object('display_name', '  ' || n || '  ')
from unnest(array['owner_a', 'admin_a', 'teacher_a', 'parent_a', 'student_a',
                  'owner_b', 'teacher_b', 'student_b', 'outsider', 'multi']) as n;

-- 1-2: profiles are created on sign-up, with a trimmed display name.
select is((select count(*)::int from public.profiles), 10, 'A profile is created for every new user');
select is((select display_name from public.profiles where id = pg_temp.uid('owner_a')), 'owner_a',
          'The display name comes from sign-up metadata, trimmed');

-- 3-5: row-level security is on for every table.
select ok((select relrowsecurity from pg_class where oid = 'public.institutions'::regclass), 'RLS on institutions');
select ok((select relrowsecurity from pg_class where oid = 'public.profiles'::regclass), 'RLS on profiles');
select ok((select relrowsecurity from pg_class where oid = 'public.memberships'::regclass), 'RLS on memberships');

-- Owners create their schools through the RPC.
select pg_temp.act_as(pg_temp.uid('owner_a'));
select set_config('tests.inst_a',
  (public.create_institution('Alpha School', 'alpha', 'gb', 'school', 'Europe/London', 'en')).id::text, true);
-- 6-7
select is((select role::text from public.memberships where user_id = pg_temp.uid('owner_a')), 'owner',
          'The creator becomes the owner');
select is((select country_code from public.institutions where id = pg_temp.inst('a')), 'GB',
          'Country code is stored upper case');

select pg_temp.act_as(pg_temp.uid('owner_b'));
select set_config('tests.inst_b',
  (public.create_institution('Beta College', 'beta', 'PK', 'college', 'Asia/Karachi', 'ur')).id::text, true);
reset role;

insert into public.memberships (institution_id, user_id, role) values
  (pg_temp.inst('a'), pg_temp.uid('admin_a'),   'admin'),
  (pg_temp.inst('a'), pg_temp.uid('teacher_a'), 'teacher'),
  (pg_temp.inst('a'), pg_temp.uid('teacher_a'), 'parent'),   -- one person, two roles
  (pg_temp.inst('a'), pg_temp.uid('parent_a'),  'parent'),
  (pg_temp.inst('a'), pg_temp.uid('student_a'), 'student'),
  (pg_temp.inst('a'), pg_temp.uid('multi'),     'parent'),   -- parent in A ...
  (pg_temp.inst('b'), pg_temp.uid('teacher_b'), 'teacher'),
  (pg_temp.inst('b'), pg_temp.uid('student_b'), 'student'),
  (pg_temp.inst('b'), pg_temp.uid('multi'),     'teacher');  -- ... and teacher in B

-- ---------------------------------------------------------------------------------------------
-- Anonymous visitors get nothing.
-- ---------------------------------------------------------------------------------------------
select pg_temp.act_as(null);
-- 8-13
select throws_ok('select * from public.institutions', '42501', null, 'Anon cannot read institutions');
select throws_ok('select * from public.profiles', '42501', null, 'Anon cannot read profiles');
select throws_ok('select * from public.memberships', '42501', null, 'Anon cannot read memberships');
select throws_ok($$select public.create_institution('Anon School', 'anon-school', 'GB')$$, '42501', null,
                 'Anon cannot create an institution');
select throws_ok($$select private.is_member(gen_random_uuid())$$, '42501', null,
                 'Anon cannot call private helpers');
select throws_ok($$insert into public.institutions (name, slug, country_code) values ('X School', 'x-school', 'GB')$$,
                 '42501', null, 'Anon cannot insert institutions');
reset role;

-- ---------------------------------------------------------------------------------------------
-- What each person can see.
-- ---------------------------------------------------------------------------------------------

-- 14-18: teacher in A (also a parent there) sees all of A and nothing of B.
select pg_temp.act_as(pg_temp.uid('teacher_a'));
select is((select count(*)::int from public.institutions), 1, 'Teacher A sees one institution');
select is((select count(*)::int from public.institutions where id = pg_temp.inst('b')), 0, 'Teacher A cannot see B');
select is((select count(*)::int from public.memberships), 7, 'Teacher A sees all 7 memberships of A');
select is((select count(*)::int from public.memberships where institution_id = pg_temp.inst('b')), 0,
          'Teacher A sees no memberships of B');
select is((select count(*)::int from public.profiles), 6, 'Teacher A sees the 6 people in A, not B');
reset role;

-- 19-21: parent in A sees only themselves.
select pg_temp.act_as(pg_temp.uid('parent_a'));
select is((select count(*)::int from public.institutions), 1, 'Parent A sees their institution');
select is((select count(*)::int from public.memberships), 1, 'Parent A sees only their own membership');
select is((select count(*)::int from public.profiles), 1, 'Parent A sees only their own profile');
reset role;

-- 22-24: student in A sees only themselves.
select pg_temp.act_as(pg_temp.uid('student_a'));
select is((select count(*)::int from public.institutions), 1, 'Student A sees their institution');
select is((select count(*)::int from public.memberships), 1, 'Student A sees only their own membership');
select is((select count(*)::int from public.profiles), 1, 'Student A sees only their own profile');
reset role;

-- 25-27: teacher in B sees B only.
select pg_temp.act_as(pg_temp.uid('teacher_b'));
select is((select count(*)::int from public.institutions where id = pg_temp.inst('a')), 0, 'Teacher B cannot see A');
select is((select count(*)::int from public.memberships), 4, 'Teacher B sees the 4 memberships of B');
select is((select count(*)::int from public.profiles), 4, 'Teacher B sees the 4 people in B only');
reset role;

-- 28-31: a person in both schools: staff in B, parent in A. Being staff in B must not reveal A.
select pg_temp.act_as(pg_temp.uid('multi'));
select is((select count(*)::int from public.institutions), 2, 'Multi sees both institutions');
select is((select count(*)::int from public.memberships where institution_id = pg_temp.inst('a')), 1,
          'Multi sees only their own membership in A');
select is((select count(*)::int from public.memberships where institution_id = pg_temp.inst('b')), 4,
          'Multi sees all of B as staff there');
select is((select count(*)::int from public.profiles where id = pg_temp.uid('owner_a')), 0,
          'Multi cannot see people of A');
reset role;

-- Private helpers can't be used to probe another institution.
select pg_temp.act_as(pg_temp.uid('teacher_b'));
select is((select private.belongs_to(pg_temp.inst('a'), pg_temp.uid('owner_a'))), false,
          'Staff of B cannot ask whether someone belongs to A');
reset role;
select pg_temp.act_as(pg_temp.uid('owner_b'));
select is((select private.belongs_to(pg_temp.inst('a'), pg_temp.uid('owner_a'))), false,
          'The owner of B cannot ask whether someone belongs to A');
reset role;

-- 32-34: someone with no memberships sees only their own profile.
select pg_temp.act_as(pg_temp.uid('outsider'));
select is((select count(*)::int from public.institutions), 0, 'Outsider sees no institutions');
select is((select count(*)::int from public.memberships), 0, 'Outsider sees no memberships');
select is((select count(*)::int from public.profiles), 1, 'Outsider sees only their own profile');
reset role;

-- ---------------------------------------------------------------------------------------------
-- Editing institutions.
-- ---------------------------------------------------------------------------------------------

-- 35-41
select pg_temp.act_as(pg_temp.uid('teacher_a'));
update public.institutions set name = 'Hacked by teacher' where id = pg_temp.inst('a');
reset role;
select is((select name from public.institutions where id = pg_temp.inst('a')), 'Alpha School',
          'A teacher cannot rename the institution');

select pg_temp.act_as(pg_temp.uid('admin_a'));
update public.institutions set name = 'Alpha Academy' where id = pg_temp.inst('a');
update public.institutions set name = 'Hacked by admin A' where id = pg_temp.inst('b');
reset role;
select is((select name from public.institutions where id = pg_temp.inst('a')), 'Alpha Academy',
          'An admin can rename their institution');
select is((select name from public.institutions where id = pg_temp.inst('b')), 'Beta College',
          'An admin cannot rename another institution');

select pg_temp.act_as(pg_temp.uid('owner_a'));
select throws_ok($$update public.institutions set slug = 'alpha2' where id = pg_temp.inst('a')$$, '42501', null,
                 'Owners cannot change the subdomain directly');
select throws_ok($$update public.institutions set status = 'active' where id = pg_temp.inst('a')$$, '42501', null,
                 'Owners cannot change the status');
select throws_ok($$delete from public.institutions where id = pg_temp.inst('a')$$, '42501', null,
                 'Owners cannot delete institutions directly');
select throws_ok($$insert into public.institutions (name, slug, country_code) values ('Direct', 'direct', 'GB')$$,
                 '42501', null, 'Institutions cannot be inserted directly');
reset role;

-- 42-47: input validation when creating an institution.
select pg_temp.act_as(pg_temp.uid('outsider'));
select throws_ok($$select public.create_institution('Bad', 'Bad_Slug!', 'GB')$$, '23514', null,
                 'Invalid subdomains are rejected');
select throws_ok($$select public.create_institution('Reserved', 'www', 'GB')$$, '23514', null,
                 'Reserved subdomains are rejected');
select throws_ok($$select public.create_institution('Copy', 'alpha', 'GB')$$, '23505', null,
                 'Subdomains are unique');
select throws_ok($$select public.create_institution('Nowhere', 'nowhere', 'GB', 'school', 'Mars/Olympus')$$,
                 '22023', null, 'Unknown time zones are rejected');
select throws_ok($$select public.create_institution('Bad country', 'bad-country', 'GBR')$$, '23514', null,
                 'Country must be a 2-letter code');
select throws_ok($$select public.create_institution('Bad locale', 'bad-locale', 'GB', 'school', 'UTC', 'english')$$,
                 '23514', null, 'Locale must be a language tag');
reset role;

-- ---------------------------------------------------------------------------------------------
-- Managing memberships.
-- ---------------------------------------------------------------------------------------------

select pg_temp.act_as(pg_temp.uid('admin_a'));
-- 48-54
select lives_ok($$insert into public.memberships (institution_id, user_id, role)
                  values (pg_temp.inst('a'), pg_temp.uid('parent_a'), 'teacher')$$,
                'An admin can give an existing member another role');
select throws_ok($$insert into public.memberships (institution_id, user_id, role)
                   values (pg_temp.inst('a'), pg_temp.uid('outsider'), 'teacher')$$, '42501', null,
                 'An admin cannot add someone who is not already a member');
select throws_ok($$insert into public.memberships (institution_id, user_id, role)
                   values (pg_temp.inst('a'), pg_temp.uid('admin_a'), 'owner')$$, '42501', null,
                 'An admin cannot grant the owner role');
select throws_ok($$insert into public.memberships (institution_id, user_id, role)
                   values (pg_temp.inst('b'), pg_temp.uid('student_b'), 'admin')$$, '42501', null,
                 'An admin cannot add roles in another institution');
delete from public.memberships where user_id = pg_temp.uid('owner_a');
delete from public.memberships where institution_id = pg_temp.inst('b');
select throws_ok($$update public.memberships set role = 'owner' where user_id = pg_temp.uid('admin_a')$$,
                 '42501', null, 'Memberships cannot be updated');
reset role;
select is((select count(*)::int from public.memberships where user_id = pg_temp.uid('owner_a')), 1,
          'An admin cannot remove an owner');
select is((select count(*)::int from public.memberships where institution_id = pg_temp.inst('b')), 4,
          'An admin cannot remove memberships in another institution');

-- 55-57: teachers, parents and students cannot manage memberships.
select pg_temp.act_as(pg_temp.uid('teacher_a'));
select throws_ok($$insert into public.memberships (institution_id, user_id, role)
                   values (pg_temp.inst('a'), pg_temp.uid('student_a'), 'admin')$$, '42501', null,
                 'A teacher cannot grant roles');
select throws_ok($$insert into public.memberships (institution_id, user_id, role)
                   values (pg_temp.inst('a'), pg_temp.uid('teacher_a'), 'admin')$$, '42501', null,
                 'A teacher cannot make themselves admin');
delete from public.memberships where user_id = pg_temp.uid('student_a');
reset role;
select is((select count(*)::int from public.memberships where user_id = pg_temp.uid('student_a')), 1,
          'A teacher cannot remove other people');

-- 58-61: owners manage owners; the last owner stays.
select pg_temp.act_as(pg_temp.uid('owner_a'));
select throws_ok($$delete from public.memberships where user_id = pg_temp.uid('owner_a')$$, 'P0001', null,
                 'The last owner cannot leave');
select lives_ok($$insert into public.memberships (institution_id, user_id, role)
                  values (pg_temp.inst('a'), pg_temp.uid('admin_a'), 'owner')$$,
                'An owner can make someone an owner');
select lives_ok($$delete from public.memberships where user_id = pg_temp.uid('owner_a')$$,
                'An owner can leave once another owner exists');
reset role;
select is((select count(*)::int from public.memberships
           where institution_id = pg_temp.inst('a') and role = 'owner'), 1, 'A still has exactly one owner');

-- 62-63: anyone can leave.
select pg_temp.act_as(pg_temp.uid('student_a'));
select lives_ok($$delete from public.memberships where user_id = pg_temp.uid('student_a')$$,
                'A student can leave');
select is((select count(*)::int from public.institutions), 0, 'After leaving, the institution is no longer visible');
reset role;

-- ---------------------------------------------------------------------------------------------
-- Profiles.
-- ---------------------------------------------------------------------------------------------

select pg_temp.act_as(pg_temp.uid('parent_a'));
-- 64-67
select lives_ok($$update public.profiles set display_name = 'Parent A', locale = 'en-GB'
                  where id = pg_temp.uid('parent_a')$$, 'People can edit their own profile');
update public.profiles set display_name = 'Hacked' where id = pg_temp.uid('teacher_a');
select throws_ok($$update public.profiles set id = gen_random_uuid() where id = pg_temp.uid('parent_a')$$,
                 '42501', null, 'Profile ids cannot be changed');
select throws_ok($$delete from public.profiles where id = pg_temp.uid('parent_a')$$, '42501', null,
                 'Profiles cannot be deleted directly');
reset role;
select is((select display_name from public.profiles where id = pg_temp.uid('teacher_a')), 'teacher_a',
          'People cannot edit someone else''s profile');

-- ---------------------------------------------------------------------------------------------
-- GDPR erasure: deleting an account removes the person's data, even if they were the last owner.
-- ---------------------------------------------------------------------------------------------

-- 68-70
select lives_ok($$delete from auth.users where id = pg_temp.uid('owner_b')$$,
                'Deleting the last owner''s account is never blocked');
select is((select count(*)::int from public.profiles where id = pg_temp.uid('owner_b')), 0,
          'Their profile is gone');
select is((select count(*)::int from public.memberships where user_id = pg_temp.uid('owner_b')), 0,
          'Their memberships are gone');

select * from finish();
rollback;
