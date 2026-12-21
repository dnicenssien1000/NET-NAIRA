-- Apply after 006. Count confirmed registrations across every membership.
create or replace function public.claim_network_referral(p_code uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); owner_id uuid;
begin
 if uid is null then return false; end if;
 perform pg_advisory_xact_lock(hashtextextended(uid::text,0));
 if not exists(select 1 from auth.users where id=uid and email_confirmed_at is not null)
 or not exists(select 1 from public.profiles where id=uid and created_at>now()-interval '24 hours')
 or exists(select 1 from public.ambassador_attributions where participant_id=uid) then return false; end if;
 select user_id into owner_id from public.network_profiles where invite_code=p_code;
 if owner_id is null or owner_id=uid then return false; end if;
 insert into public.network_referrals(referred_id,referrer_id) values(uid,owner_id) on conflict do nothing;
 return found;
end $$;
create or replace function public.claim_ambassador(p_code text) returns boolean
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); aid uuid; cid uuid;
begin
 if uid is null then return false; end if;
 perform pg_advisory_xact_lock(hashtextextended(uid::text,0));
 if not exists(select 1 from auth.users where id=uid and email_confirmed_at is not null)
 or not exists(select 1 from public.profiles where id=uid and created_at>now()-interval '24 hours')
 or exists(select 1 from public.network_referrals where referred_id=uid) then return false; end if;
 select a.id,c.id into aid,cid from public.ambassadors a join public.ambassador_campaigns c on c.ambassador_id=a.id
 where a.ambassador_code=p_code and a.status='Active' and c.status='Active'
 and current_date between c.start_date and c.end_date and a.user_id<>uid;
 if aid is null then return false; end if;
 insert into public.ambassador_attributions(participant_id,ambassador_id,campaign_id) values(uid,aid,cid) on conflict do nothing;
 return found;
end $$;
create or replace function public.my_network() returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); code uuid; visible boolean; total integer; active_count integer; history jsonb; tiers jsonb;
begin
 if uid is null or not exists(select 1 from public.profiles where id=uid) then raise exception 'Enrolment required'; end if;
 insert into public.network_profiles(user_id) values(uid) on conflict do nothing;
 select invite_code,public_ranking into code,visible from public.network_profiles where user_id=uid;
 select count(*) into total from public.network_referrals where referrer_id=uid;
 select count(*) into active_count from public.network_referrals r where r.referrer_id=uid
 and exists(select 1 from public.scenario_responses s where s.user_id=r.referred_id and s.created_at>now()-interval '30 days');
 select coalesce(jsonb_agg(t.verified_at order by t.verified_at desc),'[]'::jsonb) into history from
 (select verified_at from public.network_referrals where referrer_id=uid order by verified_at desc limit 20) t;
 select jsonb_build_object('Starter',count(*) filter(where a.tier_id='Starter'),
 'Standard',count(*) filter(where a.tier_id='Standard'),'Premium',count(*) filter(where a.tier_id='Premium'))
 into tiers from public.network_referrals r left join public.simulation_accounts a on a.user_id=r.referred_id where r.referrer_id=uid;
 return jsonb_build_object('code',code,'visible',visible,'verified',total,'active',active_count,'history',history,'tiers',tiers);
end $$;
