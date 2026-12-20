-- Free educational course catalogue. No payment or compensation records.
create table public.course_categories (
 id uuid primary key default gen_random_uuid(), name text not null unique check(char_length(name) between 1 and 80)
);
insert into public.course_categories(name) values
 ('Financial Literacy'),('Trading Fundamentals'),('Technical Analysis'),('Risk Management'),
 ('Forex Education'),('Cryptocurrency Education'),('Investing Fundamentals'),('Scam Awareness'),('Entrepreneurship');
create table public.education_courses (
 id uuid primary key default gen_random_uuid(), title text not null check(char_length(title) between 1 and 150),
 description text not null check(char_length(description) between 1 and 5000),
 category_id uuid not null references public.course_categories(id),
 instructor text not null check(char_length(instructor) between 1 and 120),
 objectives text not null default '', requirements text not null default '',
 cover_path text, status text not null default 'draft' check(status in ('draft','published','archived')),
 updated_at timestamptz not null default now()
);
create table public.education_lessons (
 id uuid primary key default gen_random_uuid(), course_id uuid not null references public.education_courses(id) on delete cascade,
 module_name text not null check(char_length(module_name) between 1 and 120),
 title text not null check(char_length(title) between 1 and 150), body text not null default '',
 resource_path text, position integer not null check(position>=0), active boolean not null default true
);
create index education_lessons_course on public.education_lessons(course_id,position);
create table public.education_enrolments (
 user_id uuid not null references auth.users(id) on delete cascade,
 course_id uuid not null references public.education_courses(id) on delete cascade,
 created_at timestamptz not null default now(), primary key(user_id,course_id)
);
create table public.education_progress (
 user_id uuid not null references auth.users(id) on delete cascade,
 lesson_id uuid not null references public.education_lessons(id) on delete cascade,
 completed_at timestamptz not null default now(), primary key(user_id,lesson_id)
);
alter table public.course_categories enable row level security;
alter table public.education_courses enable row level security;
alter table public.education_lessons enable row level security;
alter table public.education_enrolments enable row level security;
alter table public.education_progress enable row level security;
revoke all on public.course_categories,public.education_courses,public.education_lessons,public.education_enrolments,public.education_progress from anon,authenticated;
grant select on public.course_categories,public.education_courses,public.education_lessons,public.education_enrolments,public.education_progress to authenticated;
create policy category_read on public.course_categories for select to authenticated using(true);
create policy course_read on public.education_courses for select to authenticated using(status='published' or (select public.is_admin()));
create policy lesson_read on public.education_lessons for select to authenticated using(
 (select public.is_admin()) or (active and exists(select 1 from public.education_courses c where c.id=course_id and c.status='published')
 and exists(select 1 from public.education_enrolments e where e.course_id=education_lessons.course_id and e.user_id=(select auth.uid())))
);
create policy enrolment_read on public.education_enrolments for select to authenticated using(user_id=(select auth.uid()) or (select public.is_admin()));
create policy progress_read on public.education_progress for select to authenticated using(user_id=(select auth.uid()) or (select public.is_admin()));

create function public.save_education_course(p_course jsonb,p_lessons jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare cid uuid; item jsonb; lid uuid; n integer:=0; st text:=p_course->>'status';
begin
 if not public.is_admin() then raise exception 'Administrator required'; end if;
 if st not in ('draft','published','archived') or jsonb_typeof(p_lessons)<>'array' or jsonb_array_length(p_lessons)>100 then raise exception 'Invalid course'; end if;
 cid:=coalesce(nullif(p_course->>'id','')::uuid,gen_random_uuid());
 insert into public.education_courses(id,title,description,category_id,instructor,objectives,requirements,cover_path,status)
 values(cid,trim(p_course->>'title'),trim(p_course->>'description'),(p_course->>'category_id')::uuid,
 trim(p_course->>'instructor'),coalesce(p_course->>'objectives',''),coalesce(p_course->>'requirements',''),nullif(p_course->>'cover_path',''),st)
 on conflict(id) do update set title=excluded.title,description=excluded.description,category_id=excluded.category_id,
 instructor=excluded.instructor,objectives=excluded.objectives,requirements=excluded.requirements,
 cover_path=excluded.cover_path,status=excluded.status,updated_at=now();
 update public.education_lessons set active=false where course_id=cid;
 for item in select * from jsonb_array_elements(p_lessons) loop
   lid:=coalesce(nullif(item->>'id','')::uuid,gen_random_uuid());
   if exists(select 1 from public.education_lessons where id=lid and course_id<>cid) then raise exception 'Invalid lesson'; end if;
   insert into public.education_lessons(id,course_id,module_name,title,body,resource_path,position,active)
   values(lid,cid,trim(item->>'module_name'),trim(item->>'title'),coalesce(item->>'body',''),nullif(item->>'resource_path',''),n,true)
   on conflict(id) do update set module_name=excluded.module_name,title=excluded.title,body=excluded.body,
   resource_path=excluded.resource_path,position=excluded.position,active=true;
   n:=n+1;
 end loop;
 if st='published' and n=0 then raise exception 'Published courses need a lesson'; end if;
 insert into public.admin_audit(actor,action,target) values(auth.uid(),'Saved educational course',cid::text);
 return cid;
end $$;
create function public.enrol_education_course(p_course uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from public.education_courses where id=p_course and status='published')
 then raise exception 'Published course required'; end if;
 insert into public.education_enrolments(user_id,course_id) values(auth.uid(),p_course) on conflict do nothing;
end $$;
create function public.complete_education_lesson(p_lesson uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from public.education_lessons l
 join public.education_courses c on c.id=l.course_id and c.status='published'
 join public.education_enrolments e on e.course_id=c.id and e.user_id=auth.uid()
 where l.id=p_lesson and l.active) then raise exception 'Enrolment required'; end if;
 insert into public.education_progress(user_id,lesson_id) values(auth.uid(),p_lesson) on conflict do nothing;
end $$;
revoke all on function public.save_education_course(jsonb,jsonb),public.enrol_education_course(uuid),public.complete_education_lesson(uuid) from public,anon;
grant execute on function public.save_education_course(jsonb,jsonb),public.enrol_education_course(uuid),public.complete_education_lesson(uuid) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('education-assets','education-assets',false,20971520,array['image/jpeg','image/png','image/webp','application/pdf','video/mp4'])
 on conflict(id) do nothing;
create policy education_asset_upload on storage.objects for insert to authenticated
 with check(bucket_id='education-assets' and (select public.is_admin()));
create policy education_asset_read on storage.objects for select to authenticated using(
 bucket_id='education-assets' and ((select public.is_admin())
 or exists(select 1 from public.education_courses c where c.status='published' and c.cover_path=storage.objects.name)
 or exists(select 1 from public.education_lessons l join public.education_enrolments e on e.course_id=l.course_id join public.education_courses c on c.id=l.course_id and c.status='published'
 where l.active and l.resource_path=storage.objects.name and e.user_id=(select auth.uid())))
);

