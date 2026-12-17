-- ABDALLA IBRAHIM SECONDARY SCHOOL - run once on a NEW/EMPTY Supabase project
create extension if not exists pgcrypto;

create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 login_id text unique not null, full_name text not null,
 role text not null check(role in ('admin','teacher','student','finance','student_affairs')),
 active boolean not null default true, created_at timestamptz default now()
);
create table public.classes (id uuid primary key default gen_random_uuid(), name text unique not null check(name in ('F1','F2','F3','F4')));
create table public.subjects (id uuid primary key default gen_random_uuid(), name text unique not null);
create table public.academic_years (
 id uuid primary key default gen_random_uuid(), year_name text unique not null,
 starts_on date not null, ends_on date not null,
 status text not null default 'planned' check(status in ('planned','active','closed')), check(ends_on>starts_on)
);
create unique index one_active_academic_year on public.academic_years(status) where status='active';

create table public.students (
 id uuid primary key default gen_random_uuid(), auth_user_id uuid unique references auth.users(id) on delete set null,
 student_no text unique not null, full_name text not null, guardian_name text, guardian_phone text,
 active boolean not null default true, created_at timestamptz default now()
);
-- Keeps each student's class and records separate for every academic year.
create table public.enrollments (
 id uuid primary key default gen_random_uuid(), student_id uuid not null references public.students(id) on delete cascade,
 academic_year_id uuid not null references public.academic_years(id), class_id uuid not null references public.classes(id),
 status text not null default 'active' check(status in ('active','repeated','promoted','graduated','withdrawn')),
 previous_final_average numeric(5,2), is_free boolean not null default false,
 monthly_fee numeric(12,2) not null default 0 check(monthly_fee>=0),
 created_at timestamptz default now(), unique(student_id,academic_year_id)
);
-- Teacher is assigned independently for each academic year, class and subject.
create table public.teacher_assignments (
 id uuid primary key default gen_random_uuid(), teacher_profile_id uuid not null references public.profiles(id) on delete cascade,
 class_id uuid not null references public.classes(id) on delete cascade,
 subject_id uuid not null references public.subjects(id) on delete cascade,
 academic_year_id uuid not null references public.academic_years(id) on delete cascade,
 unique(teacher_profile_id,class_id,subject_id,academic_year_id)
);
create table public.attendance (
 id uuid primary key default gen_random_uuid(), enrollment_id uuid not null references public.enrollments(id) on delete cascade,
 attendance_date date not null default current_date, status text not null check(status in ('present','absent','late','excused')),
 note text, marked_by uuid not null references public.profiles(id), created_at timestamptz default now(),
 unique(enrollment_id,attendance_date)
);
create table public.fee_payments (
 id uuid primary key default gen_random_uuid(), enrollment_id uuid not null references public.enrollments(id) on delete cascade,
 fee_month date not null, amount numeric(12,2) not null check(amount>0), payment_date date not null default current_date,
 receipt_no text unique, note text, recorded_by uuid not null references public.profiles(id), created_at timestamptz default now()
);
create table public.exam_publications (
 id uuid primary key default gen_random_uuid(), academic_year_id uuid not null references public.academic_years(id) on delete cascade,
 class_id uuid not null references public.classes(id) on delete cascade,
 stage text not null check(stage in ('first_monthly','midterm','second_monthly','final')),
 is_published boolean not null default false, published_at timestamptz, published_by uuid references public.profiles(id),
 unique(academic_year_id,class_id,stage)
);
-- First monthly 0-20; midterm component 0-80; second monthly 0-20; final component 0-80.
create table public.student_subject_results (
 id uuid primary key default gen_random_uuid(), enrollment_id uuid not null references public.enrollments(id) on delete cascade,
 subject_id uuid not null references public.subjects(id),
 first_monthly numeric(5,2) check(first_monthly between 0 and 20),
 midterm_exam numeric(5,2) check(midterm_exam between 0 and 80),
 second_monthly numeric(5,2) check(second_monthly between 0 and 20),
 final_exam numeric(5,2) check(final_exam between 0 and 80),
 entered_by uuid references public.profiles(id), updated_at timestamptz default now(),
 unique(enrollment_id,subject_id)
);
create view public.student_subject_result_totals as
select r.id,r.enrollment_id,r.subject_id,r.first_monthly,r.midterm_exam,
 case when r.first_monthly is not null and r.midterm_exam is not null then r.first_monthly+r.midterm_exam end midterm_total,
 r.second_monthly,r.final_exam,
 case when r.second_monthly is not null and r.final_exam is not null then r.second_monthly+r.final_exam end final_exam_total,
 case when r.first_monthly is not null and r.midterm_exam is not null and r.second_monthly is not null and r.final_exam is not null
 then round((r.first_monthly+r.midterm_exam+r.second_monthly+r.final_exam)/2,2) end final_result,
 case when r.first_monthly is not null and r.midterm_exam is not null and r.second_monthly is not null and r.final_exam is not null
 then case when (r.first_monthly+r.midterm_exam+r.second_monthly+r.final_exam)/2>=50 then 'PASS' else 'FAIL' end end result_status
from public.student_subject_results r;

-- Average of 11 subject final results; class and school rankings only after FINAL publication.
create view public.class_student_rankings as
with av as (
 select e.id enrollment_id,e.student_id,e.academic_year_id,e.class_id,s.student_no,s.full_name,
 round(avg(t.final_result),2) overall_average,count(t.final_result) completed_subjects
 from public.enrollments e join public.students s on s.id=e.student_id
 join public.student_subject_result_totals t on t.enrollment_id=e.id
 join public.exam_publications p on p.academic_year_id=e.academic_year_id and p.class_id=e.class_id
 and p.stage='final' and p.is_published
 where e.status not in ('withdrawn','graduated')
 group by e.id,e.student_id,e.academic_year_id,e.class_id,s.student_no,s.full_name
)
select av.*,rank() over(partition by academic_year_id,class_id order by overall_average desc) class_rank,
 case when completed_subjects=11 then case when overall_average>=50 then 'PASS' else 'FAIL' end else 'INCOMPLETE' end overall_status
from av;
create view public.school_student_rankings as
select c.*,rank() over(partition by academic_year_id order by overall_average desc) school_rank
from public.class_student_rankings c;

create or replace function public.current_role()
returns text language sql stable security definer set search_path=public
as $$ select role from public.profiles where id=auth.uid() and active limit 1 $$;
create or replace function public.is_school_admin()
returns boolean language sql stable security definer set search_path=public
as $$ select coalesce(public.current_role()='admin',false) $$;

-- Admin runs this once after final results are complete and published.
-- PASS: F1->F2->F3->F4; FAIL repeats; F4 PASS graduates. Old-year records stay intact.
create or replace function public.promote_students_to_new_year(p_previous_year_id uuid,p_new_year_id uuid)
returns table(student_id uuid,student_name text,old_class text,new_class text,outcome text,final_average numeric)
language plpgsql security definer set search_path=public
as $$
declare r record; v_next text; v_avg numeric(5,2); v_n integer; v_class_id uuid; v_outcome text;
begin
 if not public.is_school_admin() then raise exception 'Only administrator can promote students'; end if;
 if p_previous_year_id=p_new_year_id then raise exception 'Choose two different academic years'; end if;
 if not exists(select 1 from public.academic_years where id=p_new_year_id) then raise exception 'New academic year not found'; end if;
 for r in select e.id old_enrollment_id,e.student_id,s.full_name,c.name class_name
  from public.enrollments e join public.students s on s.id=e.student_id join public.classes c on c.id=e.class_id
  where e.academic_year_id=p_previous_year_id and e.status not in ('withdrawn','graduated') and s.active
 loop
  if not exists(select 1 from public.exam_publications p join public.enrollments e on e.class_id=p.class_id and e.academic_year_id=p.academic_year_id
   where e.id=r.old_enrollment_id and p.stage='final' and p.is_published) then
   raise exception 'Publish FINAL results for every class before promotion';
  end if;
  select round(avg(final_result),2),count(final_result) into v_avg,v_n
   from public.student_subject_result_totals where enrollment_id=r.old_enrollment_id;
  if v_n<>11 or v_avg is null then raise exception 'Student % is missing subject results',r.full_name; end if;
  v_next:=r.class_name;
  if v_avg>=50 then
   if v_next='F1' then v_next:='F2'; elsif v_next='F2' then v_next:='F3'; elsif v_next='F3' then v_next:='F4'; end if;
  end if;
  if r.class_name='F4' and v_avg>=50 then
   v_outcome:='graduated'; v_next:='Graduated';
   update public.enrollments set status='graduated',previous_final_average=v_avg where id=r.old_enrollment_id;
  else
   v_outcome:=case when v_avg>=50 then 'promoted' else 'repeated' end;
   update public.enrollments set status=v_outcome,previous_final_average=v_avg where id=r.old_enrollment_id;
   select id into v_class_id from public.classes where name=v_next;
   insert into public.enrollments(student_id,academic_year_id,class_id,status,previous_final_average)
   values(r.student_id,p_new_year_id,v_class_id,'active',v_avg) on conflict(student_id,academic_year_id) do nothing;
  end if;
  student_id:=r.student_id; student_name:=r.full_name; old_class:=r.class_name;
  new_class:=v_next; outcome:=v_outcome; final_average:=v_avg; return next;
 end loop;
end $$;

alter table public.profiles enable row level security;
alter table public.classes enable row level security;
alter table public.subjects enable row level security;
alter table public.academic_years enable row level security;
alter table public.students enable row level security;
alter table public.enrollments enable row level security;
alter table public.teacher_assignments enable row level security;
alter table public.attendance enable row level security;
alter table public.fee_payments enable row level security;
alter table public.exam_publications enable row level security;
alter table public.student_subject_results enable row level security;

create policy "profiles self/admin read" on public.profiles for select to authenticated using(id=auth.uid() or public.is_school_admin());
create policy "admin profiles manage" on public.profiles for all to authenticated using(public.is_school_admin()) with check(public.is_school_admin());
create policy "classes read" on public.classes for select to authenticated using(true);
create policy "admin classes manage" on public.classes for all to authenticated using(public.is_school_admin()) with check(public.is_school_admin());
create policy "subjects read" on public.subjects for select to authenticated using(true);
create policy "admin subjects manage" on public.subjects for all to authenticated using(public.is_school_admin()) with check(public.is_school_admin());
create policy "years read" on public.academic_years for select to authenticated using(true);
create policy "admin years manage" on public.academic_years for all to authenticated using(public.is_school_admin()) with check(public.is_school_admin());

create policy "students read allowed" on public.students for select to authenticated using(
 public.current_role() in ('admin','finance','student_affairs') or auth_user_id=auth.uid()
 or exists(select 1 from public.enrollments e join public.teacher_assignments ta on ta.class_id=e.class_id and ta.academic_year_id=e.academic_year_id where e.student_id=students.id and ta.teacher_profile_id=auth.uid()));
create policy "admin affairs manage students" on public.students for all to authenticated using(public.current_role() in ('admin','student_affairs')) with check(public.current_role() in ('admin','student_affairs'));
create policy "enrollments read allowed" on public.enrollments for select to authenticated using(
 public.current_role() in ('admin','finance','student_affairs')
 or exists(select 1 from public.students s where s.id=enrollments.student_id and s.auth_user_id=auth.uid())
 or exists(select 1 from public.teacher_assignments ta where ta.teacher_profile_id=auth.uid() and ta.class_id=enrollments.class_id and ta.academic_year_id=enrollments.academic_year_id));
create policy "admin manage enrollments" on public.enrollments for all to authenticated using(public.is_school_admin()) with check(public.is_school_admin());
create policy "assignment read" on public.teacher_assignments for select to authenticated using(teacher_profile_id=auth.uid() or public.is_school_admin());
create policy "admin manage assignments" on public.teacher_assignments for all to authenticated using(public.is_school_admin()) with check(public.is_school_admin());

create policy "attendance read allowed" on public.attendance for select to authenticated using(public.current_role() in ('admin','student_affairs')
 or exists(select 1 from public.enrollments e join public.students s on s.id=e.student_id where e.id=attendance.enrollment_id and s.auth_user_id=auth.uid()));
create policy "office manage attendance" on public.attendance for all to authenticated using(public.current_role() in ('admin','student_affairs')) with check(public.current_role() in ('admin','student_affairs'));
create policy "fees read allowed" on public.fee_payments for select to authenticated using(public.current_role() in ('admin','finance')
 or exists(select 1 from public.enrollments e join public.students s on s.id=e.student_id where e.id=fee_payments.enrollment_id and s.auth_user_id=auth.uid()));
create policy "finance manage fees" on public.fee_payments for all to authenticated using(public.current_role() in ('admin','finance')) with check(public.current_role() in ('admin','finance'));
create policy "publications read" on public.exam_publications for select to authenticated using(public.current_role()<>'student' or is_published);
create policy "admin manage publications" on public.exam_publications for all to authenticated using(public.is_school_admin()) with check(public.is_school_admin());

create policy "results read allowed" on public.student_subject_results for select to authenticated using(
 public.current_role() in ('admin','finance')
 or exists(select 1 from public.enrollments e join public.students s on s.id=e.student_id join public.exam_publications p
 on p.academic_year_id=e.academic_year_id and p.class_id=e.class_id where e.id=student_subject_results.enrollment_id
 and s.auth_user_id=auth.uid() and p.stage='final' and p.is_published)
 or exists(select 1 from public.enrollments e join public.teacher_assignments ta on ta.class_id=e.class_id and ta.academic_year_id=e.academic_year_id
 where e.id=student_subject_results.enrollment_id and ta.teacher_profile_id=auth.uid() and ta.subject_id=student_subject_results.subject_id));
create policy "teachers insert assigned results" on public.student_subject_results for insert to authenticated with check(public.is_school_admin()
 or (public.current_role()='teacher' and entered_by=auth.uid() and exists(select 1 from public.enrollments e join public.teacher_assignments ta
 on ta.class_id=e.class_id and ta.academic_year_id=e.academic_year_id where e.id=student_subject_results.enrollment_id
 and ta.teacher_profile_id=auth.uid() and ta.subject_id=student_subject_results.subject_id)));
create policy "teachers update assigned results" on public.student_subject_results for update to authenticated
using(public.is_school_admin() or exists(select 1 from public.enrollments e join public.teacher_assignments ta
 on ta.class_id=e.class_id and ta.academic_year_id=e.academic_year_id where e.id=student_subject_results.enrollment_id
 and ta.teacher_profile_id=auth.uid() and ta.subject_id=student_subject_results.subject_id))
with check(public.is_school_admin() or (entered_by=auth.uid() and exists(select 1 from public.enrollments e join public.teacher_assignments ta
 on ta.class_id=e.class_id and ta.academic_year_id=e.academic_year_id where e.id=student_subject_results.enrollment_id
 and ta.teacher_profile_id=auth.uid() and ta.subject_id=student_subject_results.subject_id)));

grant usage on schema public to authenticated;
grant select,insert,update,delete on all tables in schema public to authenticated;
grant select on public.student_subject_result_totals,public.class_student_rankings,public.school_student_rankings to authenticated;
grant execute on function public.current_role() to authenticated;
grant execute on function public.is_school_admin() to authenticated;
grant execute on function public.promote_students_to_new_year(uuid,uuid) to authenticated;

insert into public.classes(name) values('F1'),('F2'),('F3'),('F4') on conflict(name) do nothing;
insert into public.subjects(name) values('Islamic'),('Carabi'),('Somali'),('English'),('Geography'),('History'),('ICT'),('Math'),('Physics'),('Chemistry'),('Biology') on conflict(name) do nothing;
