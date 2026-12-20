-- Optional educational walkthrough state. Apply after 001.
create table public.onboarding_states (
 user_id uuid not null references auth.users(id) on delete cascade,
 audience text not null check(audience in ('participant','admin')),
 status text not null check(status in ('completed','skipped')),
 updated_at timestamptz not null default now(),
 primary key(user_id,audience)
);
alter table public.onboarding_states enable row level security;
create policy onboarding_read on public.onboarding_states for select to authenticated
 using(user_id=(select auth.uid()) and (audience='participant' or (select public.is_admin())));
create policy onboarding_insert on public.onboarding_states for insert to authenticated
 with check(user_id=(select auth.uid()) and (audience='participant' or (select public.is_admin())));
create policy onboarding_update on public.onboarding_states for update to authenticated
 using(user_id=(select auth.uid()) and (audience='participant' or (select public.is_admin())))
 with check(user_id=(select auth.uid()) and (audience='participant' or (select public.is_admin())));
revoke all on public.onboarding_states from anon,authenticated;
grant select,insert,update on public.onboarding_states to authenticated;
create function public.set_onboarding_state(p_audience text,p_status text) returns void
language plpgsql security invoker set search_path='' as $$
begin
 if auth.uid() is null or p_audience not in ('participant','admin') or p_status not in ('completed','skipped')
 then raise exception 'Invalid walkthrough state'; end if;
 insert into public.onboarding_states(user_id,audience,status,updated_at)
 values(auth.uid(),p_audience,p_status,now())
 on conflict(user_id,audience) do update set status=excluded.status,updated_at=excluded.updated_at;
end $$;
revoke all on function public.set_onboarding_state(text,text) from public,anon;
grant execute on function public.set_onboarding_state(text,text) to authenticated;
