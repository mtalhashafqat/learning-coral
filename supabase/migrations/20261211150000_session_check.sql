-- "Is the session behind this request still alive?"
--
-- Each app keeps its own session cookie and checks the access token's signature locally (fast,
-- no network). A signature can't tell that the session was ended: signing out (on any app,
-- or "everywhere"), a password change that ends other sessions, or a ban. Every app's proxy
-- calls this once per request, so an ended session stops working on the next click instead
-- of when the access token expires (up to an hour later).

create function public.session_is_active()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from auth.sessions s
    join auth.users u on u.id = s.user_id
    where s.id = nullif((select auth.jwt()) ->> 'session_id', '')::uuid
      and s.user_id = (select auth.uid())
      and (s.not_after is null or s.not_after > now())
      and (u.banned_until is null or u.banned_until <= now())
      and u.deleted_at is null
  );
$$;

comment on function public.session_is_active() is
  'True while the session in the caller''s access token still exists and its user may sign in.';

revoke all on function public.session_is_active() from public, anon;
grant execute on function public.session_is_active() to authenticated;
