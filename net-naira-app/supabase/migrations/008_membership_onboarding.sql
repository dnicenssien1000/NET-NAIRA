-- Apply after 007. A membership choice is required before participant workspace access.
alter table public.profiles add column if not exists onboarding_plan text
 check(onboarding_plan in ('Starter','Standard','Premium'));
alter table public.profiles add column if not exists onboarding_completed_at timestamptz;
-- Existing paid accounts retain their access.
update public.profiles p set onboarding_plan=a.tier_id,onboarding_completed_at=now()
 from public.simulation_accounts a where a.user_id=p.id and a.tier_id in ('Standard','Premium')
 and p.onboarding_completed_at is null;
create or replace function public.select_membership(p_plan text) returns void
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();
begin
 if uid is null or p_plan is null or p_plan not in ('Starter','Standard','Premium') then raise exception 'Invalid membership'; end if;
 if not exists(select 1 from public.profiles where id=uid) then raise exception 'Profile required'; end if;
 update public.profiles set onboarding_plan=p_plan,
 onboarding_completed_at=case when p_plan='Starter' then now() else null end
 where id=uid and onboarding_completed_at is null;
end $$;
revoke all on function public.select_membership(text) from public,anon;
grant execute on function public.select_membership(text) to authenticated;
-- Only verified payment results can finish a paid onboarding.
create function public.complete_paid_onboarding() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if new.status='successful' and old.status is distinct from new.status and new.user_id is not null then
  update public.profiles set onboarding_plan=new.plan_id,onboarding_completed_at=now()
  where id=new.user_id and onboarding_completed_at is null;
 end if;
 return new;
end $$;
revoke all on function public.complete_paid_onboarding() from public,anon,authenticated;
create trigger payment_completes_onboarding after update of status on public.payments
 for each row execute function public.complete_paid_onboarding();
-- Prevent direct scenario completion before onboarding is finished.
create function public.require_membership_on_activity() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if not public.is_admin() and not exists(select 1 from public.ambassadors where user_id=new.user_id and status in ('Active','Paused','Completed'))
 and not exists(select 1 from public.profiles where id=new.user_id and onboarding_completed_at is not null) then
  raise exception 'Membership selection required';
 end if;
 return new;
end $$;
revoke all on function public.require_membership_on_activity() from public,anon,authenticated;
create trigger membership_before_response before insert on public.scenario_responses
 for each row execute function public.require_membership_on_activity();
