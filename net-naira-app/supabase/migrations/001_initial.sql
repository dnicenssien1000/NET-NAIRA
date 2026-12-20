-- Run in a fresh Supabase project. Auth users are managed by Supabase Auth.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 60),
  created_at timestamptz not null default now()
);
create table public.consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  policy_version text not null,
  accepted_at timestamptz not null default now(),
  unique(user_id, policy_version)
);
create table public.account_tiers (
  id text primary key,
  multiplier integer not null check(multiplier between 1 and 3)
);
insert into public.account_tiers values ('Starter',1),('Standard',2),('Premium',3);
create table public.simulation_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  tier_id text not null default 'Starter' references public.account_tiers(id),
  created_at timestamptz not null default now()
);
create table public.scenarios (
  id integer primary key,
  title text not null,
  topic text not null,
  introduction text not null,
  claim text not null,
  options jsonb not null check(jsonb_typeof(options)='array'),
  correct_choice integer not null,
  feedback text not null,
  active boolean not null default true
);
insert into public.scenarios(id,title,topic,introduction,claim,options,correct_choice,feedback) values
(0,'Attractive claims','Unrealistic returns','A fictional online offer promises unusually high returns over a short period.','The offer says every participant will receive the same large return.','["Accept the claim at face value","Ask how the returns are generated","Share the claim immediately"]',1,'Guaranteed high returns deserve scrutiny. Ask how the activity generates returns and what risks are involved.'),
(1,'Social proof','Suspicious evidence','A group chat shares screenshots that appear to show successful payouts.','Several accounts repeat the same enthusiastic recommendation.','["Treat screenshots as independent proof","Look for independent verification","Forward the screenshots"]',1,'Screenshots and repeated praise can be misleading. Look for independent, verifiable evidence.'),
(2,'Referral pressure','Recruitment incentives','A fictional platform says inviting friends unlocks a higher simulation tier.','The offer emphasises recruitment as the route to more rewards.','["Invite friends immediately","Ask what funds the rewards","Assume the tier proves legitimacy"]',1,'When rewards depend on recruitment, examine where the value comes from and who bears the risk.'),
(3,'Exit conditions','Withdrawal terms','A fictional service adds a new condition before participants can exit.','The terms now require another invitation before access to a reward.','["Accept the new condition","Pause and review the terms","Invite someone to proceed"]',1,'Changing exit conditions can be a warning sign. Review the terms and seek independent guidance.');
create table public.scenario_responses (
  user_id uuid not null references public.profiles(id) on delete cascade,
  scenario_id integer not null references public.scenarios(id),
  choice integer not null,
  created_at timestamptz not null default now(),
  primary key(user_id,scenario_id)
);
create table public.simulation_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  scenario_id integer references public.scenarios(id),
  description text not null,
  category text not null check(category in ('Activity','Learning','System')),
  points integer not null,
  created_at timestamptz not null default now()
);
create index simulation_events_user_date on public.simulation_events(user_id,created_at desc);
create table public.admin_audit (
  id uuid primary key default gen_random_uuid(),
  actor uuid,
  action text not null,
  target text not null,
  created_at timestamptz not null default now()
);
create function public.is_admin() returns boolean language sql stable
  set search_path = '' as $$
  select coalesce((auth.jwt()->'app_metadata'->>'role')='admin',false)
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

alter table public.profiles enable row level security;
alter table public.consents enable row level security;
alter table public.account_tiers enable row level security;
alter table public.simulation_accounts enable row level security;
alter table public.scenarios enable row level security;
alter table public.scenario_responses enable row level security;
alter table public.simulation_events enable row level security;
alter table public.admin_audit enable row level security;
create policy profiles_read on public.profiles for select to authenticated using (id=(select auth.uid()) or (select public.is_admin()));
create policy consents_read on public.consents for select to authenticated using (user_id=(select auth.uid()) or (select public.is_admin()));
create policy tiers_read on public.account_tiers for select to authenticated using (true);
create policy accounts_read on public.simulation_accounts for select to authenticated using (user_id=(select auth.uid()) or (select public.is_admin()));
create policy scenarios_read on public.scenarios for select to authenticated using (active or (select public.is_admin()));
create policy scenarios_admin_update on public.scenarios for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy responses_read on public.scenario_responses for select to authenticated using (user_id=(select auth.uid()) or (select public.is_admin()));
create policy events_read on public.simulation_events for select to authenticated using (user_id=(select auth.uid()) or (select public.is_admin()));
create policy audit_read on public.admin_audit for select to authenticated using ((select public.is_admin()));
-- No direct client writes to balances, responses, consent records or audit logs.
revoke all on public.profiles,public.consents,public.account_tiers,public.simulation_accounts,public.scenarios,public.scenario_responses,public.simulation_events,public.admin_audit from anon,authenticated;
grant select on public.profiles,public.consents,public.account_tiers,public.simulation_accounts,public.scenarios,public.scenario_responses,public.simulation_events,public.admin_audit to authenticated;
grant update(active) on public.scenarios to authenticated;

create function public.enrol_simulation(p_name text,p_consent boolean,p_version text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare uid uuid:=auth.uid(); account_id uuid;
begin
  if uid is null or p_consent is distinct from true or p_version is distinct from 'pilot-v1'
     or p_name is null or char_length(trim(p_name)) not between 1 and 60 then
    raise exception 'Valid name and consent required';
  end if;
  insert into public.profiles(id,display_name) values(uid,trim(p_name)) on conflict(id) do nothing;
  insert into public.consents(user_id,policy_version) values(uid,p_version) on conflict do nothing;
  insert into public.simulation_accounts(user_id) values(uid) on conflict(user_id) do nothing;
  select id into account_id from public.simulation_accounts where user_id=uid;
  return account_id;
end $$;
revoke all on function public.enrol_simulation(text,boolean,text) from public,anon;
grant execute on function public.enrol_simulation(text,boolean,text) to authenticated;

create function public.complete_simulation(p_scenario integer,p_choice integer)
returns void language plpgsql security definer set search_path = '' as $$
declare uid uuid:=auth.uid(); sc public.scenarios; mult integer;
begin
  if uid is null then raise exception 'Authentication required'; end if;
  select * into sc from public.scenarios where id=p_scenario and active=true;
  if not found or p_choice is null or p_choice<0 or p_choice>=jsonb_array_length(sc.options) then
    raise exception 'Invalid scenario or choice';
  end if;
  select t.multiplier into mult from public.simulation_accounts a join public.account_tiers t on t.id=a.tier_id where a.user_id=uid;
  if mult is null then raise exception 'Enrolment required'; end if;
  insert into public.scenario_responses(user_id,scenario_id,choice) values(uid,p_scenario,p_choice);
  insert into public.simulation_events(user_id,scenario_id,description,category,points)
    values(uid,p_scenario,sc.title||' completed','Activity',100*mult);
end $$;
revoke all on function public.complete_simulation(integer,integer) from public,anon;
grant execute on function public.complete_simulation(integer,integer) to authenticated;

create function public.audit_scenario_change() returns trigger language plpgsql security definer set search_path='' as $$
begin
  insert into public.admin_audit(actor,action,target) values(auth.uid(),'Changed scenario availability',new.id::text);
  return new;
end $$;
create trigger scenario_audit after update of active on public.scenarios for each row execute function public.audit_scenario_change();
revoke all on function public.audit_scenario_change() from public,anon,authenticated;
create function public.update_display_name(p_name text) returns void language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null or p_name is null or char_length(trim(p_name)) not between 1 and 60 then raise exception 'Invalid name'; end if;
  update public.profiles set display_name=trim(p_name) where id=auth.uid();
end $$;
revoke all on function public.update_display_name(text) from public,anon;
grant execute on function public.update_display_name(text) to authenticated;
-- Participants can remove their own account and its cascading simulation records.
create function public.delete_my_simulation(p_confirmation text) returns void
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();
begin
  if uid is null or p_confirmation is distinct from 'DELETE' then raise exception 'Confirmation required'; end if;
  delete from auth.users where id=uid;
end $$;
revoke all on function public.delete_my_simulation(text) from public,anon;
grant execute on function public.delete_my_simulation(text) to authenticated;
create function public.log_research_export() returns void language plpgsql security definer set search_path='' as $$
begin
  if not public.is_admin() then raise exception 'Administrator access required'; end if;
  insert into public.admin_audit(actor,action,target) values(auth.uid(),'Exported research data','Simulation events');
end $$;
revoke all on function public.log_research_export() from public,anon;
grant execute on function public.log_research_export() to authenticated;
