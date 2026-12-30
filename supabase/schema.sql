-- Rea'maan Training app: database schema and security rules.
-- Paste this whole file into Supabase → SQL Editor → New query → Run.
-- Then run the last line (at the bottom) with YOUR email to make yourself the coach.

create extension if not exists pgcrypto;

-- ───────────────────────── Tables ─────────────────────────

-- Only emails on this list can create an account (invite-only).
create table if not exists public.invites (
  email      text primary key check (email = lower(email)),
  full_name  text not null,
  phone      text,
  role       text not null default 'client' check (role in ('client', 'coach')),
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text not null unique,
  full_name  text not null default '',
  phone      text,
  goal       text,
  role       text not null default 'client' check (role in ('client', 'coach')),
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.workouts (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (length(name) between 1 and 120),
  notes      text,
  archived   boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.workout_exercises (
  id         uuid primary key default gen_random_uuid(),
  workout_id uuid not null references public.workouts (id) on delete cascade,
  position   int  not null default 0,
  name       text not null check (length(name) between 1 and 120),
  sets       int  not null default 3 check (sets between 1 and 20),
  reps       text not null default '10',
  rest_sec   int  not null default 90 check (rest_sec between 0 and 900),
  video_url  text,
  note       text,
  target_rpe numeric check (target_rpe between 1 and 10)
);
create index if not exists workout_exercises_workout_idx on public.workout_exercises (workout_id, position);

create table if not exists public.assignments (
  id           uuid primary key default gen_random_uuid(),
  workout_id   uuid not null references public.workouts (id) on delete cascade,
  client_id    uuid not null references public.profiles (id) on delete cascade,
  scheduled_on date not null,
  completed_at timestamptz,
  client_note  text,
  rating       smallint check (rating between 1 and 10),   -- the client's rating of the workout, out of 10
  created_at   timestamptz not null default now()
);
create index if not exists assignments_client_idx on public.assignments (client_id, scheduled_on);
create index if not exists assignments_date_idx on public.assignments (scheduled_on);

create table if not exists public.set_logs (
  id                  uuid primary key default gen_random_uuid(),
  assignment_id       uuid not null references public.assignments (id) on delete cascade,
  client_id           uuid not null references public.profiles (id) on delete cascade,
  workout_exercise_id uuid references public.workout_exercises (id) on delete set null,
  exercise_name       text not null,
  set_no              int  not null check (set_no between 1 and 20),
  weight              numeric check (weight >= 0 and weight < 1000),
  reps                int check (reps >= 0 and reps < 1000),
  rpe                 numeric check (rpe between 1 and 10),
  done                boolean not null default false,
  updated_at          timestamptz not null default now(),
  unique (assignment_id, workout_exercise_id, set_no)
);
create index if not exists set_logs_client_idx on public.set_logs (client_id, exercise_name, updated_at desc);

-- Upgrades for databases created before RPE was added (safe to run again)
alter table public.workout_exercises add column if not exists target_rpe numeric check (target_rpe between 1 and 10);
alter table public.set_logs          add column if not exists rpe        numeric check (rpe between 1 and 10);

-- ───────────────────────── Helpers ─────────────────────────

create or replace function public.is_coach() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'coach' and active);
$$;

create or replace function public.is_active() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and active);
$$;

-- When someone signs in for the first time: allow it only if their email was invited.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare inv public.invites;
begin
  select * into inv from public.invites where email = lower(new.email);
  if not found then
    raise exception 'not_invited';
  end if;
  insert into public.profiles (id, email, full_name, phone, role)
  values (new.id, lower(new.email), inv.full_name, inv.phone, inv.role);
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Client marks a workout finished (and can leave a note for the coach).
alter table public.assignments add column if not exists rating smallint check (rating between 1 and 10);
drop function if exists public.complete_assignment(uuid, text);
create or replace function public.complete_assignment(p_id uuid, p_note text, p_rating smallint default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_active() then raise exception 'not_allowed'; end if;
  update public.assignments
     set completed_at = coalesce(completed_at, now()),
         client_note  = nullif(left(trim(coalesce(p_note, '')), 1000), ''),
         rating       = p_rating
   where id = p_id and client_id = auth.uid();
  if not found then raise exception 'not_found'; end if;
end $$;

-- Client edits their own name and goal (but never their role).
create or replace function public.update_my_profile(p_name text, p_goal text) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.profiles
     set full_name = left(trim(p_name), 80),
         goal      = nullif(left(trim(coalesce(p_goal, '')), 200), '')
   where id = auth.uid() and active;
end $$;

revoke execute on function public.complete_assignment(uuid, text, smallint) from public, anon;
revoke execute on function public.update_my_profile(text, text) from public, anon;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
grant execute on function public.complete_assignment(uuid, text, smallint) to authenticated;
grant execute on function public.update_my_profile(text, text) to authenticated;

-- ───────────────────────── Security rules (Row Level Security) ─────────────────────────
-- Nobody who is logged out can read anything. Clients only ever see their own data.

alter table public.invites           enable row level security;
alter table public.profiles          enable row level security;
alter table public.workouts          enable row level security;
alter table public.workout_exercises enable row level security;
alter table public.assignments       enable row level security;
alter table public.set_logs          enable row level security;

drop policy if exists "coach manages invites" on public.invites;
create policy "coach manages invites" on public.invites
  for all to authenticated using (public.is_coach()) with check (public.is_coach());

drop policy if exists "see own profile, coach sees all" on public.profiles;
create policy "see own profile, coach sees all" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_coach());

drop policy if exists "coach edits profiles" on public.profiles;
create policy "coach edits profiles" on public.profiles
  for update to authenticated using (public.is_coach()) with check (public.is_coach());

drop policy if exists "coach manages workouts" on public.workouts;
create policy "coach manages workouts" on public.workouts
  for all to authenticated using (public.is_coach()) with check (public.is_coach());

drop policy if exists "client reads assigned workouts" on public.workouts;
create policy "client reads assigned workouts" on public.workouts
  for select to authenticated using (
    public.is_active() and exists (
      select 1 from public.assignments a where a.workout_id = workouts.id and a.client_id = auth.uid()));

drop policy if exists "coach manages exercises" on public.workout_exercises;
create policy "coach manages exercises" on public.workout_exercises
  for all to authenticated using (public.is_coach()) with check (public.is_coach());

drop policy if exists "client reads assigned exercises" on public.workout_exercises;
create policy "client reads assigned exercises" on public.workout_exercises
  for select to authenticated using (
    public.is_active() and exists (
      select 1 from public.assignments a where a.workout_id = workout_exercises.workout_id and a.client_id = auth.uid()));

drop policy if exists "coach manages assignments" on public.assignments;
create policy "coach manages assignments" on public.assignments
  for all to authenticated using (public.is_coach()) with check (public.is_coach());

drop policy if exists "client reads own assignments" on public.assignments;
create policy "client reads own assignments" on public.assignments
  for select to authenticated using (client_id = auth.uid() and public.is_active());

drop policy if exists "coach reads logs" on public.set_logs;
create policy "coach reads logs" on public.set_logs
  for select to authenticated using (public.is_coach());

drop policy if exists "client manages own logs" on public.set_logs;
create policy "client manages own logs" on public.set_logs
  for all to authenticated
  using (client_id = auth.uid() and public.is_active())
  with check (
    client_id = auth.uid() and public.is_active() and exists (
      select 1 from public.assignments a where a.id = set_logs.assignment_id and a.client_id = auth.uid()));

-- ───────────────────────── Make yourself the coach ─────────────────────────
-- Change the email below to the one YOU will log in with, then run just this line:
-- insert into public.invites (email, full_name, role) values ('you@example.com', 'Rea''maan', 'coach');

-- ───────────────────────── Website booking calendar ─────────────────────────
-- Booked consultation times, so a time one client books is hidden from the next.
-- Holds only a date and a time: no names or contact details (those go by email via the form).
create table if not exists public.booked_slots (
  slot_date  date not null,
  slot_time  time not null,
  created_at timestamptz not null default now(),
  primary key (slot_date, slot_time)          -- the same time can never be booked twice
);
alter table public.booked_slots enable row level security;
grant select, insert on public.booked_slots to anon, authenticated;
grant delete on public.booked_slots to authenticated;

drop policy if exists "anyone sees which times are taken" on public.booked_slots;
create policy "anyone sees which times are taken" on public.booked_slots
  for select to anon, authenticated using (true);

-- Only real consultation times can be booked: Sun–Thu 5, 6, 7 pm; Sat 1–5 pm; up to 3 weeks ahead.
-- If you change the hours on the website, change them here too.
drop policy if exists "visitors book an open consultation time" on public.booked_slots;
create policy "visitors book an open consultation time" on public.booked_slots
  for insert to anon, authenticated with check (
    slot_date >= current_date and slot_date <= current_date + 21 and (
      (extract(dow from slot_date) between 0 and 4 and slot_time in (time '17:00', time '18:00', time '19:00'))
      or (extract(dow from slot_date) = 6 and slot_time in (time '13:00', time '14:00', time '15:00', time '16:00', time '17:00'))
    ));

-- To free a time after a cancellation, delete its row in Table Editor → booked_slots.
drop policy if exists "coach frees booked times" on public.booked_slots;
create policy "coach frees booked times" on public.booked_slots
  for delete to authenticated using (public.is_coach());

-- ───────────────────────── Table permissions ─────────────────────────
-- Newer Supabase projects don't give these roles table access automatically.
-- Logged-in users (coach and clients) may use the app tables; the row-level
-- security policies above still decide exactly which rows each person can see or change.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.invites, public.profiles, public.workouts,
  public.workout_exercises, public.assignments, public.set_logs to authenticated;
grant execute on function public.is_coach() to authenticated;
grant execute on function public.is_active() to authenticated;

-- ───────────────────────── Coach deletes a client ─────────────────────────
-- Lets the coach delete a client from inside the app: removes the client's invite and login.
-- Their profile, assignments and logged sets are deleted with the login. Only the coach can run it.
create or replace function public.delete_client(p_id uuid) returns void
language plpgsql security definer set search_path = public, auth as $$
declare v_email text;
begin
  if not public.is_coach() then raise exception 'not_allowed'; end if;
  select email into v_email from public.profiles where id = p_id and role = 'client';
  if v_email is null then raise exception 'not_found'; end if;
  delete from public.invites where email = v_email;
  delete from auth.users where id = p_id;
  delete from public.profiles where id = p_id;
end $$;
revoke all on function public.delete_client(uuid) from public, anon;
grant execute on function public.delete_client(uuid) to authenticated;

-- ───────────────────────── Profile pictures ─────────────────────────
-- A photo for each person. Stored in the public "avatars" bucket under the person's own folder.
alter table public.profiles add column if not exists avatar_url text;

insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true)
on conflict (id) do update set public = true;

drop policy if exists "people upload their own photo" on storage.objects;
create policy "people upload their own photo" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "people replace their own photo" on storage.objects;
create policy "people replace their own photo" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "people remove their own photo" on storage.objects;
create policy "people remove their own photo" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- Saves the photo address on your own profile (and nothing else).
create or replace function public.set_my_avatar(p_url text) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.profiles set avatar_url = nullif(left(trim(coalesce(p_url, '')), 500), '') where id = auth.uid();
end $$;
revoke all on function public.set_my_avatar(text) from public, anon;
grant execute on function public.set_my_avatar(text) to authenticated;

-- ───────────────────────── Reorder workouts ─────────────────────────
-- The coach can drag workouts into any order. New workouts (no position yet) show at the top.
alter table public.workouts add column if not exists position int;

create or replace function public.reorder_workouts(p_ids uuid[]) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_coach() then raise exception 'not_allowed'; end if;
  update public.workouts w set position = x.i
  from unnest(p_ids) with ordinality as x(id, i)
  where w.id = x.id;
end $$;
revoke all on function public.reorder_workouts(uuid[]) from public, anon;
grant execute on function public.reorder_workouts(uuid[]) to authenticated;

-- ───────────────────────── Client-facing name ─────────────────────────
-- client_name: a short name clients see (the coach keeps the full name). minutes: reserved, not used by the app.
alter table public.workouts add column if not exists client_name text check (client_name is null or length(client_name) <= 120);
alter table public.workouts add column if not exists minutes int check (minutes is null or minutes between 1 and 300);

-- ───────────────────────── Client year plans ─────────────────────────
-- One row per client per year: the annual phase grid, the monthly/weekly grid and notes, stored as JSON.
create table if not exists public.client_plans (
  client_id  uuid not null references public.profiles (id) on delete cascade,
  year       int  not null check (year between 2000 and 2100),
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (client_id, year)
);
alter table public.client_plans enable row level security;
drop policy if exists "coach manages plans" on public.client_plans;
create policy "coach manages plans" on public.client_plans for all to authenticated
  using (public.is_coach()) with check (public.is_coach());
grant select, insert, update, delete on public.client_plans to authenticated;

-- ───────────────────────── Library favorites ─────────────────────────
-- The coach's hearts on ready-made library workouts (shown in "Clients' favorites").
create table if not exists public.library_favorites (
  lib_id     text primary key check (length(lib_id) between 1 and 80),
  fav        boolean not null,
  updated_at timestamptz not null default now()
);
alter table public.library_favorites enable row level security;
drop policy if exists "coach manages library favorites" on public.library_favorites;
create policy "coach manages library favorites" on public.library_favorites for all to authenticated
  using (public.is_coach()) with check (public.is_coach());
grant select, insert, update, delete on public.library_favorites to authenticated;

-- ───────────────────────── Consultation answers from the website ─────────────────────────
-- The website saves each consultation request here (the email still goes out). Visitors can only add;
-- only the coach can read. The app matches a client to her consultation by email or phone number.
create table if not exists public.consultations (
  id             uuid primary key default gen_random_uuid(),
  created_at     timestamptz not null default now(),
  name           text check (length(name) <= 200),
  email          text check (length(email) <= 200),
  whatsapp       text check (length(whatsapp) <= 40),
  phone_digits   text check (length(phone_digits) <= 20),
  age            int  check (age between 0 and 120),
  area           text check (length(area) <= 200),
  goal           text check (length(goal) <= 300),
  experience     text check (length(experience) <= 300),
  why            text check (length(why) <= 100),
  interested_in  text check (length(interested_in) <= 300),
  language       text check (length(language) <= 40),
  preferred_date date,
  preferred_time text check (length(preferred_time) <= 40),
  message        text check (length(message) <= 1000)
);
alter table public.consultations enable row level security;
grant insert on public.consultations to anon, authenticated;
grant select, delete on public.consultations to authenticated;
drop policy if exists "visitors send a consultation request" on public.consultations;
create policy "visitors send a consultation request" on public.consultations for insert to anon, authenticated with check (true);
drop policy if exists "coach reads consultations" on public.consultations;
create policy "coach reads consultations" on public.consultations for select to authenticated using (public.is_coach());
drop policy if exists "coach deletes consultations" on public.consultations;
create policy "coach deletes consultations" on public.consultations for delete to authenticated using (public.is_coach());

-- ───────────────────────── Account deletion requests ─────────────────────────
-- The coach creates and deletes accounts. A client can only ASK, from Profile in the app; the request shows in the
-- coach's bell. One open request per client. Clients see only their own request; only the coach can read all of
-- them and clear them. Deleting the client (delete_client) removes the request with the profile.
create table if not exists public.account_requests (
  id         uuid primary key default gen_random_uuid(),
  client_id  uuid not null unique default auth.uid() references public.profiles(id) on delete cascade,
  kind       text not null default 'delete' check (kind in ('delete')),
  created_at timestamptz not null default now()
);
alter table public.account_requests enable row level security;
grant select, insert, delete on public.account_requests to authenticated;
drop policy if exists "client asks for their own account" on public.account_requests;
create policy "client asks for their own account" on public.account_requests for insert to authenticated
  with check (client_id = auth.uid() and public.is_active());
drop policy if exists "client sees own request, coach sees all" on public.account_requests;
create policy "client sees own request, coach sees all" on public.account_requests for select to authenticated
  using (client_id = auth.uid() or public.is_coach());
drop policy if exists "coach clears requests" on public.account_requests;
create policy "coach clears requests" on public.account_requests for delete to authenticated using (public.is_coach());

-- ───────────────────────── Assessments: body measurements ─────────────────────────
-- Stored in centimetres (the apps convert to inches when the coach picks inches). The coach and the client can
-- both add entries; each entry remembers who added it. Clients see only their own; the coach sees everyone's.
create table if not exists public.body_measurements (
  id          uuid primary key default gen_random_uuid(),
  client_id   uuid not null references public.profiles(id) on delete cascade,
  taken_on    date not null default current_date,
  arm_cm      numeric(5,1) check (arm_cm between 5 and 150),
  chest_cm    numeric(5,1) check (chest_cm between 30 and 250),
  waist_cm    numeric(5,1) check (waist_cm between 30 and 250),
  abdomen_cm  numeric(5,1) check (abdomen_cm between 30 and 250),
  hips_cm     numeric(5,1) check (hips_cm between 30 and 250),
  thigh_cm    numeric(5,1) check (thigh_cm between 10 and 150),
  calves_cm   numeric(5,1) check (calves_cm between 10 and 100),
  photo_front text, photo_side text, photo_back text,     -- paths in the private "progress" photo storage
  entered_by  uuid not null default auth.uid() references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists body_measurements_client on public.body_measurements (client_id, taken_on desc);
alter table public.body_measurements enable row level security;
grant select, insert, update, delete on public.body_measurements to authenticated;
drop policy if exists "see own measurements, coach sees all" on public.body_measurements;
create policy "see own measurements, coach sees all" on public.body_measurements for select to authenticated
  using (client_id = auth.uid() or public.is_coach());
drop policy if exists "add own measurements, coach adds any" on public.body_measurements;
create policy "add own measurements, coach adds any" on public.body_measurements for insert to authenticated
  with check (entered_by = auth.uid() and ((client_id = auth.uid() and public.is_active()) or public.is_coach()));
drop policy if exists "edit own entries, coach edits any" on public.body_measurements;
create policy "edit own entries, coach edits any" on public.body_measurements for update to authenticated
  using ((client_id = auth.uid() and entered_by = auth.uid()) or public.is_coach())
  with check ((client_id = auth.uid() and entered_by = auth.uid()) or public.is_coach());
drop policy if exists "delete own entries, coach deletes any" on public.body_measurements;
create policy "delete own entries, coach deletes any" on public.body_measurements for delete to authenticated
  using ((client_id = auth.uid() and entered_by = auth.uid()) or public.is_coach());

-- App settings the coach chooses for everyone (for now: cm or inches for body measurements)
create table if not exists public.app_settings (
  key        text primary key check (key in ('length_unit')),
  value      jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.app_settings enable row level security;
grant select, insert, update on public.app_settings to authenticated;
drop policy if exists "everyone signed in reads settings" on public.app_settings;
create policy "everyone signed in reads settings" on public.app_settings for select to authenticated using (true);
drop policy if exists "coach changes settings" on public.app_settings;
create policy "coach changes settings" on public.app_settings for insert to authenticated with check (public.is_coach());
drop policy if exists "coach updates settings" on public.app_settings;
create policy "coach updates settings" on public.app_settings for update to authenticated using (public.is_coach()) with check (public.is_coach());
insert into public.app_settings (key, value) values ('length_unit', '"cm"') on conflict (key) do nothing;

-- Private progress photos: one folder per client (the folder name is the client's id). A client reaches only
-- their own folder; the coach reaches every folder. Nobody else, and nothing is public.
insert into storage.buckets (id, name, public) values ('progress', 'progress', false) on conflict (id) do nothing;
drop policy if exists "progress photos: read own, coach all" on storage.objects;
create policy "progress photos: read own, coach all" on storage.objects for select to authenticated
  using (bucket_id = 'progress' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_coach()));
drop policy if exists "progress photos: add own, coach any" on storage.objects;
create policy "progress photos: add own, coach any" on storage.objects for insert to authenticated
  with check (bucket_id = 'progress' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_coach()));
drop policy if exists "progress photos: delete own, coach any" on storage.objects;
create policy "progress photos: delete own, coach any" on storage.objects for delete to authenticated
  using (bucket_id = 'progress' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_coach()));

-- ───────────────────────── Client notes on each exercise ─────────────────────────
-- A client's own note on one exercise of one workout. Only that client can write it; the coach can read it.
-- Safe to run on its own (select from here to the end of the file). Until it is run, the apps hide the note box.
create table if not exists public.exercise_notes (
  id                  uuid primary key default gen_random_uuid(),
  assignment_id       uuid not null references public.assignments (id) on delete cascade,
  client_id           uuid not null references public.profiles (id) on delete cascade,
  workout_exercise_id uuid references public.workout_exercises (id) on delete set null,
  exercise_name       text not null,
  note                text not null check (length(note) between 1 and 500),
  updated_at          timestamptz not null default now(),
  unique (assignment_id, workout_exercise_id)
);
create index if not exists exercise_notes_client_idx on public.exercise_notes (client_id, updated_at desc);
alter table public.exercise_notes enable row level security;
grant select, insert, update, delete on public.exercise_notes to authenticated;
drop policy if exists "coach reads exercise notes" on public.exercise_notes;
create policy "coach reads exercise notes" on public.exercise_notes for select to authenticated using (public.is_coach());
drop policy if exists "client manages own exercise notes" on public.exercise_notes;
create policy "client manages own exercise notes" on public.exercise_notes for all to authenticated
  using (client_id = auth.uid() and public.is_active())
  with check (
    client_id = auth.uid() and public.is_active() and exists (
      select 1 from public.assignments a where a.id = exercise_notes.assignment_id and a.client_id = auth.uid()));
