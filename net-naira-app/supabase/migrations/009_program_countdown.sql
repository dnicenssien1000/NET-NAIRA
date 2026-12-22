create table if not exists public.program_countdown (
 id integer primary key check(id=1),
 duration_days integer not null default 30 check(duration_days between 1 and 3650),
 ends_at timestamptz,
 updated_at timestamptz not null default now()
);
insert into public.program_countdown(id) values(1) on conflict do nothing;
alter table public.program_countdown enable row level security;
create policy countdown_public_read on public.program_countdown for select using(true);
grant select on public.program_countdown to anon,authenticated;
create or replace function public.manage_program_countdown(p_action text,p_days integer)
returns void language plpgsql security definer set search_path='' as $$
begin
 if coalesce(auth.jwt()->'app_metadata'->>'role','') <> 'admin' then raise exception 'Admin required'; end if;
 if p_days is null or p_days not between 1 and 3650 then raise exception 'Invalid duration'; end if;
 if p_action='start' then
  update public.program_countdown set duration_days=p_days,ends_at=now()+make_interval(days=>p_days),updated_at=now() where id=1;
 elsif p_action='reset' then
  update public.program_countdown set duration_days=p_days,ends_at=null,updated_at=now() where id=1;
 else raise exception 'Invalid action'; end if;
end $$;
revoke all on function public.manage_program_countdown(text,integer) from public,anon;
grant execute on function public.manage_program_countdown(text,integer) to authenticated;
