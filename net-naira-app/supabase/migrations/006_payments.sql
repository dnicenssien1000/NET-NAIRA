-- Flutterwave payments for paid learning access (Standard / Premium).
-- Apply after migrations 001-004. Tier activation happens ONLY inside
-- record_payment_result(), which only the service role can execute, after the
-- application has verified the transaction with Flutterwave's API.

create table public.payment_plans (
 plan_id text primary key references public.account_tiers(id),
 amount numeric(12,2) not null check(amount>0),
 currency text not null default 'NGN' check(currency='NGN')
);
insert into public.payment_plans(plan_id,amount) values('Standard',2500),('Premium',5000);

create table public.payments (
 id uuid primary key default gen_random_uuid(),
 -- Kept (set null) when an account is deleted so financial records survive.
 user_id uuid references auth.users(id) on delete set null,
 plan_id text not null references public.payment_plans(plan_id),
 tx_ref text not null unique check(char_length(tx_ref) between 10 and 100),
 amount numeric(12,2) not null check(amount>0),
 currency text not null default 'NGN' check(currency='NGN'),
 status text not null default 'pending' check(status in ('pending','successful','failed','cancelled')),
 provider text not null default 'flutterwave',
 provider_transaction_id bigint unique,
 provider_reference text,
 payment_method text,
 failure_reason text,
 verified_at timestamptz,
 activated_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index payments_user on public.payments(user_id,created_at desc);
create index payments_pending on public.payments(created_at) where status='pending';

-- Raw callback / webhook / verification log. Service role only (no policies, no grants).
create table public.payment_events (
 id bigint generated always as identity primary key,
 tx_ref text,
 source text not null check(source in ('webhook','callback','poll','checkout')),
 event_type text,
 outcome text,
 payload jsonb,
 created_at timestamptz not null default now()
);
create index payment_events_ref on public.payment_events(tx_ref,created_at desc);

alter table public.payment_plans enable row level security;
alter table public.payments enable row level security;
alter table public.payment_events enable row level security;
revoke all on public.payment_plans,public.payments,public.payment_events from anon,authenticated;
grant select on public.payment_plans to authenticated;
grant select(id,plan_id,tx_ref,amount,currency,status,failure_reason,created_at,verified_at,activated_at)
 on public.payments to authenticated;
create policy plans_read on public.payment_plans for select to authenticated using(true);
create policy payments_read on public.payments for select to authenticated
 using(user_id=(select auth.uid()) or (select public.is_admin()));

-- Creates a pending payment. Amount always comes from payment_plans, never from the client.
create function public.create_payment(p_user uuid,p_plan text,p_tx_ref text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare plan public.payment_plans; cur integer; want integer; pending integer;
begin
 select * into plan from public.payment_plans where plan_id=p_plan;
 if not found then raise exception 'Unknown plan'; end if;
 select t.multiplier into cur from public.simulation_accounts a join public.account_tiers t on t.id=a.tier_id where a.user_id=p_user;
 if cur is null then raise exception 'Enrolment required'; end if;
 select multiplier into want from public.account_tiers where id=p_plan;
 if want<=cur then raise exception 'Plan already included'; end if;
 select count(*) into pending from public.payments where user_id=p_user and status='pending' and created_at>now()-interval '1 hour';
 if pending>=5 then raise exception 'Too many pending payments'; end if;
 insert into public.payments(user_id,plan_id,tx_ref,amount,currency) values(p_user,p_plan,p_tx_ref,plan.amount,plan.currency);
 return jsonb_build_object('tx_ref',p_tx_ref,'amount',plan.amount,'currency',plan.currency);
end $$;

-- Applies the outcome of a payment that the server has ALREADY verified with Flutterwave.
-- Idempotent: safe to call from the callback, the webhook and polling, in any order or repeatedly.
create function public.record_payment_result(p_tx_ref text,p_status text,p_provider_id bigint,p_provider_ref text,
 p_amount numeric,p_currency text,p_method text,p_reason text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare pay public.payments; acct uuid;
begin
 if p_status not in ('successful','failed','cancelled') then raise exception 'Invalid status'; end if;
 select * into pay from public.payments where tx_ref=p_tx_ref for update;
 if not found then return jsonb_build_object('result','unknown'); end if;

 if pay.status<>'successful' then
  if p_status='successful' then
   if p_currency is distinct from pay.currency or p_amount is null or p_amount<pay.amount then
    update public.payments set status='failed',failure_reason='Amount or currency mismatch - manual review',
     provider_transaction_id=coalesce(provider_transaction_id,p_provider_id),provider_reference=p_provider_ref,updated_at=now()
     where id=pay.id;
    return jsonb_build_object('result','mismatch','status','failed','plan',pay.plan_id);
   end if;
   begin
    update public.payments set status='successful',failure_reason=null,provider_transaction_id=p_provider_id,
     provider_reference=p_provider_ref,payment_method=p_method,verified_at=now(),updated_at=now() where id=pay.id;
   exception when unique_violation then
    -- The same Flutterwave transaction is already attached to another reference: never activate twice.
    update public.payments set status='failed',failure_reason='Duplicate provider transaction - manual review',updated_at=now() where id=pay.id;
    return jsonb_build_object('result','duplicate_transaction','status','failed','plan',pay.plan_id);
   end;
   pay.status:='successful';
  elsif pay.status='pending' then
   update public.payments set status=p_status,failure_reason=p_reason,provider_transaction_id=coalesce(provider_transaction_id,p_provider_id),
    provider_reference=coalesce(p_provider_ref,provider_reference),payment_method=p_method,updated_at=now() where id=pay.id;
   return jsonb_build_object('result','recorded','status',p_status,'plan',pay.plan_id);
  else
   return jsonb_build_object('result','ignored','status',pay.status,'plan',pay.plan_id);
  end if;
 end if;

 -- Successful: activate (or retry activation if an earlier attempt could not find the account).
 select id into acct from public.simulation_accounts where user_id=pay.user_id;
 if acct is not null then
  update public.simulation_accounts a set tier_id=pay.plan_id
   where a.id=acct and (select multiplier from public.account_tiers where id=a.tier_id)
     <(select multiplier from public.account_tiers where id=pay.plan_id);
  update public.payments set activated_at=coalesce(activated_at,now()),updated_at=now() where id=pay.id;
  return jsonb_build_object('result','activated','status','successful','plan',pay.plan_id);
 end if;
 return jsonb_build_object('result','awaiting_account','status','successful','plan',pay.plan_id);
end $$;

create function public.log_payment_event(p_tx_ref text,p_source text,p_type text,p_outcome text,p_payload jsonb) returns void
language sql security definer set search_path='' as $$
 insert into public.payment_events(tx_ref,source,event_type,outcome,payload) values(p_tx_ref,p_source,p_type,p_outcome,p_payload);
$$;

revoke all on function public.create_payment(uuid,text,text),
 public.record_payment_result(text,text,bigint,text,numeric,text,text,text),
 public.log_payment_event(text,text,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.create_payment(uuid,text,text),
 public.record_payment_result(text,text,bigint,text,numeric,text,text,text),
 public.log_payment_event(text,text,text,text,jsonb) to service_role;
