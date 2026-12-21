-- Apply after 001–004. Ambassador access is derived from protected records.
create table public.ambassadors (
 id uuid primary key default gen_random_uuid(),
 user_id uuid unique references auth.users(id) on delete set null,
 full_name text not null, email text not null unique check(email=lower(trim(email))),
 phone text not null, image_url text not null default '',
 community_name text not null, community_type text not null,
 audience_size integer not null check(audience_size>=0),
 ambassador_code text not null unique default ('NET-AMB-'||upper(replace(gen_random_uuid()::text,'-',''))),
 status text not null default 'Invited' check(status in ('Invited','Active','Paused','Completed','Suspended')),
 created_at timestamptz not null default now()
);
create table public.ambassador_campaigns (
 id uuid primary key default gen_random_uuid(),
 ambassador_id uuid not null references public.ambassadors(id),
 campaign_name text not null, objectives text not null default '',
 registration_target integer not null check(registration_target>0),
 activation_target integer not null default 0 check(activation_target>=0),
 start_date date not null, end_date date not null check(end_date>=start_date),
 agreed_fee numeric(14,2) not null check(agreed_fee>=0),
 currency text not null default 'NGN' check(currency='NGN'),
 verification_requirements text not null default 'Confirmed email and completed profile',
 instructions text not null default '', materials text not null default '',
 status text not null default 'Invited' check(status in ('Invited','Active','Paused','Completed','Suspended')),
 created_at timestamptz not null default now(),
 unique(id,ambassador_id)
);
create unique index ambassador_one_active_campaign on public.ambassador_campaigns(ambassador_id) where status='Active';
create table public.ambassador_attributions (
 participant_id uuid primary key references public.profiles(id) on delete cascade,
 ambassador_id uuid not null references public.ambassadors(id),
 campaign_id uuid not null,
 attribution_source text not null default 'campaign_link',
 registration_date timestamptz not null default now(),
 verification_status text not null default 'Verified' check(verification_status in ('Verified')),
 foreign key(campaign_id,ambassador_id) references public.ambassador_campaigns(id,ambassador_id)
);
create index ambassador_attribution_campaign on public.ambassador_attributions(campaign_id,registration_date);
create table public.ambassador_compensation (
 id uuid primary key default gen_random_uuid(),
 ambassador_id uuid not null references public.ambassadors(id),
 campaign_id uuid not null unique,
 agreed_amount numeric(14,2) not null check(agreed_amount>=0),
 deliverables text not null default '', verification_status text not null default 'Pending',
 status text not null default 'Pending' check(status in ('Pending','Under Review','Approved','Paid','Rejected')),
 approved_at timestamptz, paid_at timestamptz, notes text not null default '',
 foreign key(campaign_id,ambassador_id) references public.ambassador_campaigns(id,ambassador_id)
);
create table public.ambassador_activity_logs (
 id uuid primary key default gen_random_uuid(), ambassador_id uuid not null references public.ambassadors(id),
 actor uuid, activity_type text not null, description text not null, created_at timestamptz not null default now()
);
create function public.owns_ambassador(p_id uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.ambassadors where id=p_id and user_id=auth.uid() and status in ('Active','Paused','Completed'))
$$;
revoke all on function public.owns_ambassador(uuid) from public,anon;
grant execute on function public.owns_ambassador(uuid) to authenticated;
alter table public.ambassadors enable row level security;
alter table public.ambassador_campaigns enable row level security;
alter table public.ambassador_attributions enable row level security;
alter table public.ambassador_compensation enable row level security;
alter table public.ambassador_activity_logs enable row level security;
create policy ambassador_read on public.ambassadors for select to authenticated using (public.is_admin() or public.owns_ambassador(id));
create policy campaign_read on public.ambassador_campaigns for select to authenticated using (public.is_admin() or public.owns_ambassador(ambassador_id));
create policy attribution_read on public.ambassador_attributions for select to authenticated using (public.is_admin() or public.owns_ambassador(ambassador_id));
create policy compensation_read on public.ambassador_compensation for select to authenticated using (public.is_admin() or public.owns_ambassador(ambassador_id));
create policy ambassador_log_read on public.ambassador_activity_logs for select to authenticated using (public.is_admin() or public.owns_ambassador(ambassador_id));
revoke all on public.ambassadors,public.ambassador_campaigns,public.ambassador_attributions,public.ambassador_compensation,public.ambassador_activity_logs from anon,authenticated;
grant select on public.ambassadors,public.ambassador_campaigns,public.ambassador_attributions,public.ambassador_compensation,public.ambassador_activity_logs to authenticated;

-- Bind an invitation to the authenticated, confirmed email. User metadata is never trusted.
create function public.accept_ambassador_invite() returns boolean language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); aid uuid;
begin
 if uid is null then return false; end if;
 update public.ambassadors a set user_id=uid,status='Active'
 from auth.users u where u.id=uid and u.email_confirmed_at is not null
 and lower(u.email)=a.email and a.status='Invited' and (a.user_id is null or a.user_id=uid)
 returning a.id into aid;
 if aid is null then return false; end if;
 update public.ambassador_campaigns set status='Active' where ambassador_id=aid and status='Invited'
 and start_date<=current_date and end_date>=current_date
 and not exists(select 1 from public.ambassador_campaigns c where c.ambassador_id=aid and c.status='Active');
 insert into public.ambassador_activity_logs(ambassador_id,actor,activity_type,description) values(aid,uid,'Invitation','Invitation accepted');
 return true;
end $$;
-- Called after enrolment. A confirmed new account can be attributed once, within the campaign window.
create function public.claim_ambassador(p_code text) returns boolean language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); aid uuid; cid uuid;
begin
 if uid is null or not exists(select 1 from auth.users where id=uid and email_confirmed_at is not null and created_at>now()-interval '7 days')
 or not exists(select 1 from public.profiles where id=uid) then return false; end if;
 select a.id,c.id into aid,cid from public.ambassadors a join public.ambassador_campaigns c on c.ambassador_id=a.id
 where a.ambassador_code=p_code and a.status='Active' and c.status='Active'
 and current_date between c.start_date and c.end_date and a.user_id<>uid;
 if aid is null then return false; end if;
 insert into public.ambassador_attributions(participant_id,ambassador_id,campaign_id) values(uid,aid,cid) on conflict do nothing;
 return found;
end $$;
-- Admin writes are atomic and audited. Fees are fixed agreements, never calculated from subscriptions.
create function public.admin_save_ambassador(p_data jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare aid uuid; cid uuid; fee numeric;
begin
 if not public.is_admin() then raise exception 'Administrator required'; end if;
 aid:=nullif(p_data->>'id','')::uuid;
 if aid is null then
  insert into public.ambassadors(full_name,email,phone,image_url,community_name,community_type,audience_size)
  values(trim(p_data->>'full_name'),lower(trim(p_data->>'email')),p_data->>'phone',coalesce(p_data->>'image_url',''),p_data->>'community_name',p_data->>'community_type',(p_data->>'audience_size')::integer) returning id into aid;
  fee:=(p_data->>'agreed_fee')::numeric;
  insert into public.ambassador_campaigns(ambassador_id,campaign_name,objectives,registration_target,activation_target,start_date,end_date,agreed_fee,verification_requirements,instructions,materials)
  values(aid,p_data->>'campaign_name',coalesce(p_data->>'objectives',''),(p_data->>'registration_target')::integer,coalesce((p_data->>'activation_target')::integer,0),(p_data->>'start_date')::date,(p_data->>'end_date')::date,fee,coalesce(p_data->>'verification_requirements','Confirmed email and completed profile'),coalesce(p_data->>'instructions',''),coalesce(p_data->>'materials','')) returning id into cid;
  insert into public.ambassador_compensation(ambassador_id,campaign_id,agreed_amount) values(aid,cid,fee);
 else
  update public.ambassadors set status=p_data->>'status' where id=aid;
  if not found then raise exception 'Ambassador not found'; end if;
  cid:=(p_data->>'campaign_id')::uuid;
  update public.ambassador_campaigns set status=p_data->>'status',
   registration_target=(p_data->>'registration_target')::integer, activation_target=coalesce((p_data->>'activation_target')::integer,0),
   start_date=(p_data->>'start_date')::date,end_date=(p_data->>'end_date')::date,
   instructions=coalesce(p_data->>'instructions',''),materials=coalesce(p_data->>'materials',''),
   objectives=coalesce(p_data->>'objectives',''),verification_requirements=coalesce(p_data->>'verification_requirements','Confirmed email and completed profile')
   where id=cid and ambassador_id=aid;
  if not found then raise exception 'Campaign not found'; end if;
 end if;
 insert into public.ambassador_activity_logs(ambassador_id,actor,activity_type,description) values(aid,auth.uid(),'Administration','Campaign record saved');
 return aid;
end $$;
create function public.admin_ambassador_payment(p_campaign uuid,p_status text,p_deliverables text,p_verification text,p_notes text,p_paid date)
returns void language plpgsql security definer set search_path='' as $$
declare aid uuid; old_status text;
begin
 if not public.is_admin() then raise exception 'Administrator required'; end if;
 select ambassador_id,status into aid,old_status from public.ambassador_compensation where campaign_id=p_campaign for update;
 if aid is null then raise exception 'Record not found'; end if;
 if p_status in ('Approved','Paid') and (coalesce(trim(p_deliverables),'')='' or p_verification is distinct from 'Verified') then raise exception 'Verified deliverables required'; end if;
 if p_status='Paid' and (old_status not in ('Approved','Paid') or p_paid is null) then raise exception 'Approval and payment date required'; end if;
 update public.ambassador_compensation set status=p_status,deliverables=coalesce(p_deliverables,''),verification_status=coalesce(p_verification,'Pending'),
 notes=coalesce(p_notes,''),approved_at=case when p_status in ('Approved','Paid') then coalesce(approved_at,now()) else null end,
 paid_at=case when p_status='Paid' then p_paid::timestamptz else null end where campaign_id=p_campaign;
 insert into public.ambassador_activity_logs(ambassador_id,actor,activity_type,description) values(aid,auth.uid(),'Administration','Compensation status: '||p_status);
end $$;
-- Aggregates expose no participant identities. Activation means at least one completed scenario.
create function public.ambassador_report(p_id uuid default null) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 if auth.uid() is null or (not public.is_admin() and (p_id is null or not public.owns_ambassador(p_id))) then raise exception 'Access denied'; end if;
 select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at desc),'[]'::jsonb) into result from (
 select a.*,c.id as campaign_id,c.campaign_name,c.objectives,c.registration_target,c.activation_target,c.start_date,c.end_date,c.agreed_fee,c.currency,
 c.status as campaign_status,c.instructions,c.materials,c.verification_requirements,
 (select count(*) from public.ambassador_attributions r where r.campaign_id=c.id) as verified,
 (select count(*) from public.ambassador_attributions r where r.campaign_id=c.id and exists(select 1 from public.scenario_responses s where s.user_id=r.participant_id)) as activated,
 (select count(*) from public.ambassador_attributions r join public.simulation_accounts s on s.user_id=r.participant_id where r.campaign_id=c.id and s.tier_id='Starter') as starter,
 (select count(*) from public.ambassador_attributions r join public.simulation_accounts s on s.user_id=r.participant_id where r.campaign_id=c.id and s.tier_id='Standard') as standard,
 (select count(*) from public.ambassador_attributions r join public.simulation_accounts s on s.user_id=r.participant_id where r.campaign_id=c.id and s.tier_id='Premium') as premium,
 (select coalesce(jsonb_agg(to_jsonb(d) order by d.day),'[]'::jsonb) from
 (select (registration_date at time zone 'UTC')::date as day,count(*) as count from public.ambassador_attributions where campaign_id=c.id group by 1) d) as daily,
 (select coalesce(jsonb_agg(to_jsonb(w) order by w.week),'[]'::jsonb) from
 (select date_trunc('week',registration_date at time zone 'UTC')::date as week,count(*) as count from public.ambassador_attributions where campaign_id=c.id group by 1) w) as weekly,
 (select case when public.is_admin() then to_jsonb(p) else to_jsonb(p)-'notes' end from public.ambassador_compensation p where p.campaign_id=c.id) as compensation,
 (select coalesce(jsonb_agg(to_jsonb(l) order by l.created_at desc),'[]'::jsonb) from public.ambassador_activity_logs l where l.ambassador_id=a.id) as activity
 from public.ambassadors a join public.ambassador_campaigns c on c.ambassador_id=a.id
 where p_id is null or a.id=p_id
 ) t;
 return result;
end $$;
create function public.my_ambassador_report() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare aid uuid;
begin
 select id into aid from public.ambassadors where user_id=auth.uid() and status in ('Active','Paused','Completed');
 if aid is null then return '[]'::jsonb; end if;
 return public.ambassador_report(aid);
end $$;
revoke all on function public.accept_ambassador_invite(),public.claim_ambassador(text),public.admin_save_ambassador(jsonb),public.admin_ambassador_payment(uuid,text,text,text,text,date),public.ambassador_report(uuid),public.my_ambassador_report() from public,anon;
grant execute on function public.accept_ambassador_invite(),public.claim_ambassador(text),public.admin_save_ambassador(jsonb),public.admin_ambassador_payment(uuid,text,text,text,text,date),public.ambassador_report(uuid),public.my_ambassador_report() to authenticated;

-- Add further campaigns to an existing ambassador. Agreements are fixed at creation.
create function public.admin_create_ambassador_campaign(p_data jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare aid uuid:=(p_data->>'id')::uuid; cid uuid; fee numeric:=(p_data->>'agreed_fee')::numeric;
begin
 if not public.is_admin() then raise exception 'Administrator required'; end if;
 if not exists(select 1 from public.ambassadors where id=aid) then raise exception 'Ambassador not found'; end if;
 insert into public.ambassador_campaigns(ambassador_id,campaign_name,objectives,registration_target,activation_target,start_date,end_date,agreed_fee,verification_requirements,instructions,materials)
 values(aid,p_data->>'campaign_name',coalesce(p_data->>'objectives',''),(p_data->>'registration_target')::integer,coalesce((p_data->>'activation_target')::integer,0),(p_data->>'start_date')::date,(p_data->>'end_date')::date,fee,coalesce(p_data->>'verification_requirements','Confirmed email and completed profile'),coalesce(p_data->>'instructions',''),coalesce(p_data->>'materials','')) returning id into cid;
 insert into public.ambassador_compensation(ambassador_id,campaign_id,agreed_amount) values(aid,cid,fee);
 insert into public.ambassador_activity_logs(ambassador_id,actor,activity_type,description) values(aid,auth.uid(),'Administration','Campaign created');
 return cid;
end $$;
revoke all on function public.admin_create_ambassador_campaign(jsonb) from public,anon;
grant execute on function public.admin_create_ambassador_campaign(jsonb) to authenticated;

-- Keep administrative notes out of the ambassador-facing report.
create or replace function public.my_ambassador_report() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare aid uuid; result jsonb;
begin
 select id into aid from public.ambassadors where user_id=auth.uid() and status in ('Active','Paused','Completed');
 if aid is null then return '[]'::jsonb; end if;
 select coalesce(jsonb_agg(case when x->'compensation' is null or x->'compensation'='null'::jsonb then x
 else jsonb_set(x,'{compensation}',(x->'compensation')-'notes') end),'[]'::jsonb)
 into result from jsonb_array_elements(public.ambassador_report(aid)) x;
 return result;
end $$;


-- Serialize claims across both referral systems and reject conflicting attribution.
create or replace function public.claim_ambassador(p_code text) returns boolean language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); aid uuid; cid uuid;
begin
 if uid is null then return false; end if;
 perform pg_advisory_xact_lock(hashtextextended(uid::text,0));
 if not exists(select 1 from auth.users where id=uid and email_confirmed_at is not null and created_at>now()-interval '7 days')
 or not exists(select 1 from public.profiles where id=uid)
 or exists(select 1 from public.network_referrals where referred_id=uid) then return false; end if;
 select a.id,c.id into aid,cid from public.ambassadors a join public.ambassador_campaigns c on c.ambassador_id=a.id
 where a.ambassador_code=p_code and a.status='Active' and c.status='Active'
 and current_date between c.start_date and c.end_date and a.user_id<>uid;
 if aid is null then return false; end if;
 insert into public.ambassador_attributions(participant_id,ambassador_id,campaign_id) values(uid,aid,cid) on conflict do nothing;
 return found;
end $$;
create or replace function public.claim_network_referral(p_code uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); owner_id uuid;
begin
 if uid is null then return false; end if;
 perform pg_advisory_xact_lock(hashtextextended(uid::text,0));
 if not exists(select 1 from auth.users where id=uid and email_confirmed_at is not null)
 or not exists(select 1 from public.profiles where id=uid)
 or exists(select 1 from public.ambassador_attributions where participant_id=uid) then return false; end if;
 select user_id into owner_id from public.network_profiles where invite_code=p_code;
 if owner_id is null or owner_id=uid then return false; end if;
 insert into public.network_referrals(referred_id,referrer_id) values(uid,owner_id) on conflict do nothing;
 return found;
end $$;
-- Compensation notes are available only through the administrator report.
revoke select on public.ambassador_compensation from authenticated;
