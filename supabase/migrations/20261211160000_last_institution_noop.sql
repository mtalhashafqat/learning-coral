-- The school app now records the last active institution on every page view of an
-- institution (after the response is sent). Skip the write when it hasn't changed.
create or replace function public.set_last_institution(p_institution_id uuid)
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
  on conflict (user_id) do update set last_institution_id = excluded.last_institution_id
    where private.user_state.last_institution_id is distinct from excluded.last_institution_id;
end;
$$;
