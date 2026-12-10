-- Invitations: proves only owners and admins invite, only the invited person accepts, tokens are
-- one-time secrets and invitations stay inside their institution.
-- Runs inside one transaction that is rolled back, so it leaves nothing behind.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(52);

-- ---------------------------------------------------------------------------------------------
-- Fixtures
-- ---------------------------------------------------------------------------------------------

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
    when 'owner_a'     then 'a0000000-0000-4000-8000-000000000001'
    when 'admin_a'     then 'a0000000-0000-4000-8000-000000000002'
    when 'teacher_a'   then 'a0000000-0000-4000-8000-000000000003'
    when 'owner_b'     then 'b0000000-0000-4000-8000-000000000001'
    when 'invitee'     then 'c0000000-0000-4000-8000-000000000001'
    when 'outsider'    then 'c0000000-0000-4000-8000-000000000002'
    when 'unconfirmed' then 'c0000000-0000-4000-8000-000000000003'
  end::uuid;
$$;
grant execute on function pg_temp.uid(text) to anon, authenticated;

create function pg_temp.inst(p_name text) returns uuid language sql stable as $$
  select current_setting('tests.inst_' || p_name)::uuid;
$$;
grant execute on function pg_temp.inst(text) to anon, authenticated;

create function pg_temp.tok(p_name text) returns text language sql stable as $$
  select current_setting('tests.tok_' || p_name);
$$;
grant execute on function pg_temp.tok(text) to anon, authenticated;

-- Everyone has a confirmed email except 'unconfirmed'. The invitee signed up with mixed case.
insert into auth.users (id, email, aud, role, email_confirmed_at)
select pg_temp.uid(n),
       case n when 'invitee' then 'Invitee@Example.TEST' else n || '@example.test' end,
       'authenticated', 'authenticated',
       case n when 'unconfirmed' then null else now() end
from unnest(array['owner_a', 'admin_a', 'teacher_a', 'owner_b', 'invitee', 'outsider',
                  'unconfirmed']) as n;

select pg_temp.act_as(pg_temp.uid('owner_a'));
select set_config('tests.inst_a',
  (public.create_institution('Alpha School', 'alpha', 'GB')).id::text, true);
select pg_temp.act_as(pg_temp.uid('owner_b'));
select set_config('tests.inst_b',
  (public.create_institution('Beta School', 'beta', 'PK')).id::text, true);
reset role;

insert into public.memberships (institution_id, user_id, role) values
  (pg_temp.inst('a'), pg_temp.uid('admin_a'),   'admin'),
  (pg_temp.inst('a'), pg_temp.uid('teacher_a'), 'teacher');

-- 1
select ok((select relrowsecurity from pg_class where oid = 'public.invitations'::regclass),
          'RLS on invitations');

-- ---------------------------------------------------------------------------------------------
-- Anonymous visitors get nothing.
-- ---------------------------------------------------------------------------------------------
select pg_temp.act_as(null);
-- 2-5
select throws_ok('select * from public.invitations', '42501', null, 'Anon cannot read invitations');
select throws_ok($$select public.create_invitation(gen_random_uuid(), 'x@example.test', 'teacher')$$,
                 '42501', null, 'Anon cannot create invitations');
select throws_ok($$select public.accept_invitation(repeat('a', 64))$$, '42501', null,
                 'Anon cannot accept invitations');
select throws_ok($$select public.revoke_invitation(gen_random_uuid())$$, '42501', null,
                 'Anon cannot revoke invitations');
reset role;

-- ---------------------------------------------------------------------------------------------
-- Creating invitations
-- ---------------------------------------------------------------------------------------------
select pg_temp.act_as(pg_temp.uid('admin_a'));
select set_config('tests.tok_teacher',
  (select token from public.create_invitation(pg_temp.inst('a'), '  INVITEE@example.test ', 'teacher')),
  true);
select set_config('tests.tok_parent',
  (select token from public.create_invitation(pg_temp.inst('a'), 'invitee@example.test', 'parent')),
  true);
select set_config('tests.tok_student',
  (select token from public.create_invitation(pg_temp.inst('a'), 'invitee@example.test', 'student', 1)),
  true);
-- 6-8
select matches(pg_temp.tok('teacher'), '^[0-9a-f]{64}$', 'The token is 64 hex characters (256 bits)');
select is((select email from public.invitations where role = 'teacher'), 'invitee@example.test',
          'The email is stored trimmed and lower case');
select is((select count(*)::int from public.invitations where institution_id = pg_temp.inst('a')), 3,
          'Admins see their institution''s invitations, one per role');
-- 9
select throws_ok('select token_hash from public.invitations', '42501', null,
                 'Nobody can read the token hash through the API');
-- 10-12
select throws_ok($$select public.create_invitation(pg_temp.inst('a'), 'boss@example.test', 'owner')$$,
                 '42501', null, 'Admins cannot invite owners');
select throws_ok($$select public.create_invitation(pg_temp.inst('a'), 'not-an-email', 'teacher')$$,
                 '23514', null, 'Invalid email addresses are rejected');
select throws_ok($$select public.create_invitation(pg_temp.inst('a'), 'x@example.test', 'teacher', 0)$$,
                 '22023', null, 'Expiry must be at least a day');
-- 13
select throws_ok($$select public.create_invitation(pg_temp.inst('a'), 'x@example.test', 'teacher', 31)$$,
                 '22023', null, 'Expiry is at most 30 days');
-- 14
select throws_ok($$select public.create_invitation(pg_temp.inst('b'), 'x@example.test', 'teacher')$$,
                 '42501', null, 'Admins cannot invite into another institution');
reset role;

-- 15: only the hash is stored.
select is((select token_hash from public.invitations where role = 'teacher'),
          sha256(convert_to(pg_temp.tok('teacher'), 'UTF8')),
          'Only the SHA-256 of the token is stored');

-- 16-17: owners can invite owners; other roles cannot invite.
select pg_temp.act_as(pg_temp.uid('owner_a'));
select set_config('tests.tok_owner',
  (select token from public.create_invitation(pg_temp.inst('a'), 'outsider@example.test', 'owner')),
  true);
select is((select count(*)::int from public.invitations where role = 'owner'), 1,
          'Owners can invite owners');
select pg_temp.act_as(pg_temp.uid('teacher_a'));
select throws_ok($$select public.create_invitation(pg_temp.inst('a'), 'x@example.test', 'student')$$,
                 '42501', null, 'Teachers cannot invite');

-- 18-19: who can see invitations.
select is((select count(*)::int from public.invitations), 0, 'Teachers cannot see invitations');
select pg_temp.act_as(pg_temp.uid('owner_b'));
select is((select count(*)::int from public.invitations), 0,
          'Owners of another institution cannot see them');

-- 20-22: no direct writes, even for owners.
select pg_temp.act_as(pg_temp.uid('owner_a'));
select throws_ok(
  $$insert into public.invitations (institution_id, email, role, token_hash, expires_at)
    values (pg_temp.inst('a'), 'x@example.test', 'teacher', sha256('x'), now() + interval '1 day')$$,
  '42501', null, 'Invitations cannot be inserted directly');
select throws_ok($$update public.invitations set expires_at = now() + interval '1 year'$$,
                 '42501', null, 'Invitations cannot be updated directly');
select throws_ok($$delete from public.invitations$$, '42501', null,
                 'Invitations cannot be deleted directly');

-- 23-25: inviting the same email and role again refreshes the open invitation.
select set_config('tests.id_teacher', (select id::text from public.invitations where role = 'teacher'), true);
select set_config('tests.tok_teacher_old', pg_temp.tok('teacher'), true);
select set_config('tests.tok_teacher',
  (select token from public.create_invitation(pg_temp.inst('a'), 'invitee@example.test', 'teacher', 14)),
  true);
select is((select count(*)::int from public.invitations where role = 'teacher'), 1,
          'Re-inviting does not create a duplicate');
select is((select id::text from public.invitations where role = 'teacher'),
          current_setting('tests.id_teacher'), 'Re-inviting keeps the same invitation');
select isnt(pg_temp.tok('teacher'), current_setting('tests.tok_teacher_old'),
            'Re-inviting issues a new token');
reset role;

-- ---------------------------------------------------------------------------------------------
-- Accepting invitations
-- ---------------------------------------------------------------------------------------------

-- 26-29: the token only works for the invited, confirmed email.
select pg_temp.act_as(pg_temp.uid('invitee'));
select throws_ok(format('select public.accept_invitation(%L)', current_setting('tests.tok_teacher_old')),
                 'P0002', null, 'The old token stops working after a refresh');
select throws_ok($$select public.accept_invitation('not-a-token')$$, 'P0002', null,
                 'Malformed tokens are rejected');
select pg_temp.act_as(pg_temp.uid('outsider'));
select throws_ok(format('select public.accept_invitation(%L)', pg_temp.tok('teacher')),
                 '42501', null, 'Someone with a different email cannot accept');
reset role;
update auth.users set email = 'invitee@example.test', email_confirmed_at = null
where id = pg_temp.uid('unconfirmed');
update auth.users set email = 'other-invitee@example.test' where id = pg_temp.uid('invitee');
select pg_temp.act_as(pg_temp.uid('unconfirmed'));
select throws_ok(format('select public.accept_invitation(%L)', pg_temp.tok('teacher')),
                 '42501', null, 'An unconfirmed email address cannot accept');
reset role;
update auth.users set email = 'unconfirmed@example.test' where id = pg_temp.uid('unconfirmed');
update auth.users set email = 'Invitee@Example.TEST' where id = pg_temp.uid('invitee');

-- 30-34: the invited person accepts.
select pg_temp.act_as(pg_temp.uid('invitee'));
select is((public.accept_invitation(pg_temp.tok('teacher'))).role::text, 'teacher',
          'Accepting returns the new membership');
select is((select count(*)::int from public.memberships
           where institution_id = pg_temp.inst('a') and user_id = pg_temp.uid('invitee')), 1,
          'The invitee is now a teacher in A');
select is((select count(*)::int from public.institutions where id = pg_temp.inst('a')), 1,
          'The new member can see the institution');
select throws_ok(format('select public.accept_invitation(%L)', pg_temp.tok('teacher')),
                 'P0001', 'The invitation has already been used', 'A token works only once');
reset role;
select ok(
  (select accepted_at is not null and accepted_by = pg_temp.uid('invitee')
   from public.invitations where role = 'teacher'),
  'The invitation records who accepted it');
-- 35
select is((select created_by from public.memberships
           where user_id = pg_temp.uid('invitee') and role = 'teacher'),
          pg_temp.uid('owner_a'), 'The membership records who sent the latest invitation');

-- ---------------------------------------------------------------------------------------------
-- Revoking
-- ---------------------------------------------------------------------------------------------
select set_config('tests.id_parent', (select id::text from public.invitations where role = 'parent'), true);
select set_config('tests.id_owner', (select id::text from public.invitations where role = 'owner'), true);

-- 36-40
select pg_temp.act_as(pg_temp.uid('teacher_a'));
select throws_ok(format('select public.revoke_invitation(%L)', current_setting('tests.id_parent')),
                 'P0002', null, 'Teachers cannot revoke invitations');
select pg_temp.act_as(pg_temp.uid('owner_b'));
select throws_ok(format('select public.revoke_invitation(%L)', current_setting('tests.id_parent')),
                 'P0002', null, 'Other institutions cannot revoke invitations');
select pg_temp.act_as(pg_temp.uid('admin_a'));
select throws_ok(format('select public.revoke_invitation(%L)', current_setting('tests.id_owner')),
                 '42501', null, 'Admins cannot revoke owner invitations');
select throws_ok(format('select public.revoke_invitation(%L)', current_setting('tests.id_teacher')),
                 'P0001', null, 'Accepted invitations cannot be revoked');
select lives_ok(format('select public.revoke_invitation(%L)', current_setting('tests.id_parent')),
                'Admins can revoke open invitations');
-- 41-42
select pg_temp.act_as(pg_temp.uid('invitee'));
select throws_ok(format('select public.accept_invitation(%L)', pg_temp.tok('parent')),
                 'P0001', 'The invitation has been revoked', 'Revoked invitations cannot be accepted');
select pg_temp.act_as(pg_temp.uid('admin_a'));
select set_config('tests.tok_parent',
  (select token from public.create_invitation(pg_temp.inst('a'), 'invitee@example.test', 'parent')),
  true);
select is((select count(*)::int from public.invitations where role = 'parent'), 2,
          'After revoking, the same person can be invited again');
reset role;

-- ---------------------------------------------------------------------------------------------
-- Expiry, suspension and repeat roles
-- ---------------------------------------------------------------------------------------------

-- 43
update public.invitations set expires_at = now() - interval '1 second' where role = 'student';
select pg_temp.act_as(pg_temp.uid('invitee'));
select throws_ok(format('select public.accept_invitation(%L)', pg_temp.tok('student')),
                 'P0001', 'The invitation has expired', 'Expired invitations cannot be accepted');
reset role;

-- 44-45: suspended institutions can't invite or be joined.
update public.institutions set status = 'suspended' where id = pg_temp.inst('a');
select pg_temp.act_as(pg_temp.uid('invitee'));
select throws_ok(format('select public.accept_invitation(%L)', pg_temp.tok('parent')),
                 'P0001', 'The institution is not active', 'A suspended institution cannot be joined');
select pg_temp.act_as(pg_temp.uid('owner_a'));
select throws_ok($$select public.create_invitation(pg_temp.inst('a'), 'x@example.test', 'teacher')$$,
                 'P0001', null, 'A suspended institution cannot invite');
reset role;
update public.institutions set status = 'active' where id = pg_temp.inst('a');

-- 46: accepting a role the person already has is harmless.
reset role;
insert into public.memberships (institution_id, user_id, role)
values (pg_temp.inst('a'), pg_temp.uid('invitee'), 'parent');
select pg_temp.act_as(pg_temp.uid('invitee'));
select is((public.accept_invitation(pg_temp.tok('parent'))).role::text, 'parent',
          'Accepting a role already held returns the existing membership');
reset role;

-- ---------------------------------------------------------------------------------------------
-- Retention and erasure (GDPR)
-- ---------------------------------------------------------------------------------------------

-- 47
select pg_temp.act_as(pg_temp.uid('owner_a'));
select throws_ok($$select private.purge_invitations()$$, '42501', null,
                 'Clients cannot run the purge');
reset role;

-- 48-49: nothing is old enough yet; then everything closed is older than the cutoff.
select is(private.purge_invitations(), 0, 'Recent invitations are kept');
update public.invitations set
  accepted_at = case when accepted_at is not null then now() - interval '31 days' end,
  revoked_at  = case when revoked_at  is not null then now() - interval '31 days' end,
  expires_at  = case when role = 'student' then now() - interval '31 days' else expires_at end;
-- Closed: teacher (accepted), parent x2 (one revoked, one accepted), student (expired). Open: owner.
select is(private.purge_invitations(), 4, 'Used, revoked and expired invitations are purged');
-- 50
select is((select count(*)::int from public.invitations), 1, 'Open invitations are kept');

-- 51: erasing the inviter's account keeps the invitation but forgets who sent it.
select pg_temp.act_as(pg_temp.uid('admin_a'));
select set_config('tests.tok_x',
  (select token from public.create_invitation(pg_temp.inst('a'), 'later@example.test', 'student')),
  true);
reset role;
delete from auth.users where id = pg_temp.uid('admin_a');
select is((select invited_by from public.invitations where email = 'later@example.test'), null::uuid,
          'Erasing the inviter''s account keeps the invitation without their id');

-- 52: deleting an institution deletes its invitations.
delete from public.institutions where id = pg_temp.inst('a');
select is((select count(*)::int from public.invitations), 0,
          'Invitations are deleted with their institution');

select * from finish();
rollback;
