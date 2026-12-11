-- session_is_active(): an ended session, a banned or deleted user, or a token for someone else
-- reads as inactive. Runs inside one transaction that is rolled back.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(8);

create function pg_temp.act_as(p_user uuid, p_session uuid) returns void language plpgsql as $$
begin
  if p_user is null then
    perform set_config('request.jwt.claims', '{"role":"anon"}', true);
    execute 'set local role anon';
  else
    perform set_config('request.jwt.claims',
      json_build_object('sub', p_user, 'role', 'authenticated', 'session_id', p_session)::text,
      true);
    execute 'set local role authenticated';
  end if;
end;
$$;
grant execute on function pg_temp.act_as(uuid, uuid) to anon, authenticated;

insert into auth.users (id, email, aud, role, email_confirmed_at) values
  ('a0000000-0000-4000-8000-0000000000a1', 'ann@example.test', 'authenticated', 'authenticated', now()),
  ('b0000000-0000-4000-8000-0000000000b1', 'ben@example.test', 'authenticated', 'authenticated', now());
insert into auth.sessions (id, user_id, created_at) values
  ('a0000000-0000-4000-8000-00000000005a', 'a0000000-0000-4000-8000-0000000000a1', now()),
  ('b0000000-0000-4000-8000-00000000005b', 'b0000000-0000-4000-8000-0000000000b1', now());

select pg_temp.act_as('a0000000-0000-4000-8000-0000000000a1', 'a0000000-0000-4000-8000-00000000005a');
select ok(public.session_is_active(), 'a live session is active');

select pg_temp.act_as('a0000000-0000-4000-8000-0000000000a1', 'b0000000-0000-4000-8000-00000000005b');
select ok(not public.session_is_active(), 'someone else''s session id does not count');

select pg_temp.act_as('a0000000-0000-4000-8000-0000000000a1', null);
select ok(not public.session_is_active(), 'a token without a session id is not active');

select pg_temp.act_as(null, null);
select throws_ok('select public.session_is_active()', '42501', null, 'anonymous callers are refused');

reset role;
update auth.sessions set not_after = now() - interval '1 minute'
  where id = 'a0000000-0000-4000-8000-00000000005a';
select pg_temp.act_as('a0000000-0000-4000-8000-0000000000a1', 'a0000000-0000-4000-8000-00000000005a');
select ok(not public.session_is_active(), 'a session past its time limit is not active');

reset role;
update auth.sessions set not_after = null where id = 'a0000000-0000-4000-8000-00000000005a';
update auth.users set banned_until = now() + interval '1 day'
  where id = 'a0000000-0000-4000-8000-0000000000a1';
select pg_temp.act_as('a0000000-0000-4000-8000-0000000000a1', 'a0000000-0000-4000-8000-00000000005a');
select ok(not public.session_is_active(), 'a banned user''s session is not active');

reset role;
update auth.users set banned_until = null where id = 'a0000000-0000-4000-8000-0000000000a1';
delete from auth.sessions where id = 'a0000000-0000-4000-8000-00000000005a';
select pg_temp.act_as('a0000000-0000-4000-8000-0000000000a1', 'a0000000-0000-4000-8000-00000000005a');
select ok(not public.session_is_active(), 'a signed-out (deleted) session is not active');

select pg_temp.act_as('b0000000-0000-4000-8000-0000000000b1', 'b0000000-0000-4000-8000-00000000005b');
select ok(public.session_is_active(), 'other people''s sessions are unaffected');

select * from finish();
rollback;
