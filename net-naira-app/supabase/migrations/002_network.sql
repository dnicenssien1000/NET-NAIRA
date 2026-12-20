-- Apply after 001_initial.sql. Recognition has no monetary value.
create table public.network_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  invite_code uuid not null unique default gen_random_uuid(),
  public_ranking boolean not null default false
);
create table public.network_referrals (
  referred_id uuid primary key references public.profiles(id) on delete cascade,
  referrer_id uuid not null references public.profiles(id) on delete cascade,
  verified_at timestamptz not null default now(),
  check(referred_id<>referrer_id)
);
create index network_referrals_referrer on public.network_referrals(referrer_id);
alter table public.network_profiles enable row level security;
alter table public.network_referrals enable row level security;
revoke all on public.network_profiles,public.network_referrals from anon,authenticated;

create function public.claim_network_referral(p_code uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); owner_id uuid;
begin
  if uid is null or not exists(select 1 from auth.users where id=uid and email_confirmed_at is not null)
     or not exists(select 1 from public.profiles where id=uid) then return false; end if;
  select user_id into owner_id from public.network_profiles where invite_code=p_code;
  if owner_id is null or owner_id=uid then return false; end if;
  insert into public.network_referrals(referred_id,referrer_id) values(uid,owner_id) on conflict do nothing;
  return found;
end $$;
create function public.my_network() returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); code uuid; visible boolean; total integer; active_count integer; history jsonb;
begin
  if uid is null or not exists(select 1 from public.profiles where id=uid) then raise exception 'Enrolment required'; end if;
  insert into public.network_profiles(user_id) values(uid) on conflict do nothing;
  select invite_code,public_ranking into code,visible from public.network_profiles where user_id=uid;
  select count(*) into total from public.network_referrals where referrer_id=uid;
  select count(*) into active_count from public.network_referrals r where r.referrer_id=uid
    and exists(select 1 from public.scenario_responses s where s.user_id=r.referred_id and s.created_at>now()-interval '30 days');
  select coalesce(jsonb_agg(t.verified_at order by t.verified_at desc),'[]'::jsonb) into history from
    (select verified_at from public.network_referrals where referrer_id=uid order by verified_at desc limit 20) t;
  return jsonb_build_object('code',code,'visible',visible,'verified',total,'active',active_count,'history',history);
end $$;
create function public.set_network_visibility(p_visible boolean) returns void
language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null or p_visible is null then raise exception 'Authentication required'; end if;
  insert into public.network_profiles(user_id,public_ranking) values(auth.uid(),p_visible)
    on conflict(user_id) do update set public_ranking=excluded.public_ranking;
end $$;
create function public.network_rankings() returns jsonb
language plpgsql security definer set search_path='' as $$
declare performance jsonb; network jsonb;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select coalesce(jsonb_agg(row_to_json(t) order by t.score desc,t.name),'[]'::jsonb) into performance from (
    select p.display_name as name,
      round(30.0*count(r.scenario_id) filter(where r.choice=s.correct_choice)/greatest(count(r.scenario_id),1)
        +25.0*count(r.scenario_id)/greatest((select count(*) from public.scenarios where active),1))::int as score
    from public.network_profiles n join public.profiles p on p.id=n.user_id
    left join public.scenario_responses r on r.user_id=p.id
    left join public.scenarios s on s.id=r.scenario_id
    where n.public_ranking group by p.id,p.display_name
    order by score desc,p.display_name limit 50
  ) t;
  select coalesce(jsonb_agg(row_to_json(t) order by t.verified desc,t.name),'[]'::jsonb) into network from (
    select p.display_name as name,count(r.referred_id)::int as verified
    from public.network_profiles n join public.profiles p on p.id=n.user_id
    left join public.network_referrals r on r.referrer_id=p.id
    where n.public_ranking group by p.id,p.display_name
    order by verified desc,p.display_name limit 50
  ) t;
  return jsonb_build_object('performance',performance,'network',network);
end $$;
revoke all on function public.claim_network_referral(uuid),public.my_network(),public.set_network_visibility(boolean),public.network_rankings() from public,anon;
grant execute on function public.claim_network_referral(uuid),public.my_network(),public.set_network_visibility(boolean),public.network_rankings() to authenticated;
