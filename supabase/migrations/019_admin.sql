-- DudeStar admin (v1.0.341, 2026-12-05): a management screen for the
-- registered users (the app's /admin page). Run ONCE in the Supabase SQL
-- Editor, after 001–018. Re-running it is safe.
--
-- WHO IS AN ADMIN: the e-mail addresses in public.app_admins. The account
-- must be signed in to DudeStar with that address and the address must be
-- confirmed (Google, or the e-mail code). Add another admin with:
--   insert into public.app_admins (email) values ('someone@example.com');
--
-- SECURITY: nothing here is reachable by a normal user. Every function is
-- SECURITY DEFINER and starts by checking is_app_admin(); the two admin
-- tables have Row Level Security with no policies (no direct access at
-- all), and anon gets nothing. Every change an admin makes is written to
-- app_admin_log.

-- ---------------------------------------------------------------------------
-- admins, per-user admin fields, the action log
-- ---------------------------------------------------------------------------
create table if not exists public.app_admins (
  email      text        primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);
insert into public.app_admins (email) values ('dudestar365@gmail.com') on conflict do nothing;

create table if not exists public.app_user_admin (
  user_id    uuid        primary key references auth.users (id) on delete cascade,
  plan       text        not null default 'free' check (plan in ('free', 'pro', 'gift', 'team')),
  note       text        check (note is null or char_length(note) <= 2000),
  updated_at timestamptz not null default now(),
  updated_by text
);

create table if not exists public.app_admin_log (
  id      bigint      generated always as identity primary key,
  at      timestamptz not null default now(),
  admin   text        not null,
  action  text        not null,
  target  uuid,
  details jsonb
);

alter table public.app_admins enable row level security;
alter table public.app_user_admin enable row level security;
alter table public.app_admin_log enable row level security;
revoke all on public.app_admins, public.app_user_admin, public.app_admin_log from anon, authenticated, public;

-- ---------------------------------------------------------------------------
-- helpers
-- ---------------------------------------------------------------------------
create or replace function public.is_app_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from auth.users u
    join public.app_admins a on a.email = lower(u.email)
    where u.id = auth.uid() and u.email_confirmed_at is not null
  )
$$;
revoke all on function public.is_app_admin() from public, anon;
grant execute on function public.is_app_admin() to authenticated;

create or replace function public.app_admin_guard() returns text
language plpgsql stable security definer set search_path = '' as $$
declare e text;
begin
  if not public.is_app_admin() then
    raise exception 'not an admin' using errcode = '42501';
  end if;
  select lower(email) into e from auth.users where id = auth.uid();
  return e;
end $$;
revoke all on function public.app_admin_guard() from public, anon, authenticated;

-- a stored value as JSON, or null when it isn't JSON
create or replace function public.app_try_jsonb(t text) returns jsonb
language plpgsql immutable set search_path = '' as $$
begin
  return t::jsonb;
exception when others then
  return null;
end $$;
revoke all on function public.app_try_jsonb(text) from public, anon, authenticated;

-- bytes a user keeps in Storage (charts, takes, GuitarPro files)
create or replace function public.app_user_storage(u uuid) returns bigint
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(nullif(o.metadata ->> 'size', '')::bigint), 0)
  from storage.objects o
  where coalesce(to_jsonb(o) ->> 'owner_id', to_jsonb(o) ->> 'owner') = u::text
$$;
revoke all on function public.app_user_storage(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- the dashboard
-- ---------------------------------------------------------------------------
create or replace function public.admin_overview() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  r jsonb;
  since30 bigint := (extract(epoch from now() - interval '30 days') * 1000)::bigint;
begin
  perform public.app_admin_guard();

  with
  users as (
    select u.id, u.created_at, u.last_sign_in_at, u.banned_until,
           coalesce(u.raw_app_meta_data ->> 'provider', 'email') as provider,
           greatest(u.last_sign_in_at, (select max(k.updated_at) from public.user_kv k where k.user_id = u.id)) as last_active
    from auth.users u
  ),
  onb as (
    select k.user_id, public.app_try_jsonb(k.value) as v
    from public.user_kv k
    where k.key = 'dudestar-p-onboarding' and not k.deleted
  ),
  perf as (
    select k.user_id, e
    from public.user_kv k,
         lateral jsonb_array_elements(case when jsonb_typeof(public.app_try_jsonb(k.value)) = 'array' then public.app_try_jsonb(k.value) else '[]'::jsonb end) e
    where k.key = 'dudestar-perf-log' and not k.deleted
      and coalesce((e ->> 'at')::bigint, 0) >= since30
  ),
  days as (
    select generate_series((now() at time zone 'Asia/Jerusalem')::date - 89, (now() at time zone 'Asia/Jerusalem')::date, '1 day')::date as d
  ),
  activity as (
    -- a user is active on a day when they signed in or their data changed that day
    select distinct k.user_id, (k.updated_at at time zone 'Asia/Jerusalem')::date as d
    from public.user_kv k where k.updated_at > now() - interval '90 days'
    union
    select u.id, (u.last_sign_in_at at time zone 'Asia/Jerusalem')::date
    from auth.users u where u.last_sign_in_at > now() - interval '90 days'
  )
  select jsonb_build_object(
    'at', now(),
    'users', (select count(*) from users),
    'new7', (select count(*) from users where created_at > now() - interval '7 days'),
    'newPrev7', (select count(*) from users where created_at > now() - interval '14 days' and created_at <= now() - interval '7 days'),
    'new30', (select count(*) from users where created_at > now() - interval '30 days'),
    'active1', (select count(*) from users where last_active > now() - interval '1 day'),
    'active7', (select count(*) from users where last_active > now() - interval '7 days'),
    'active30', (select count(*) from users where last_active > now() - interval '30 days'),
    -- of the users who joined 7–30 days ago, how many were active in the last 7 days
    'retainBase', (select count(*) from users where created_at <= now() - interval '7 days' and created_at > now() - interval '30 days'),
    'retained', (select count(*) from users where created_at <= now() - interval '7 days' and created_at > now() - interval '30 days' and last_active > now() - interval '7 days'),
    'suspended', (select count(*) from users where banned_until > now()),
    'providers', (select coalesce(jsonb_object_agg(provider, n), '{}') from (select provider, count(*) n from users group by provider) x),
    'plans', (select coalesce(jsonb_object_agg(plan, n), '{}') from (select coalesce(a.plan, 'free') plan, count(*) n from users u left join public.app_user_admin a on a.user_id = u.id group by 1) x),
    'signups', (select jsonb_agg(jsonb_build_array(d, (select count(*) from users where (created_at at time zone 'Asia/Jerusalem')::date = days.d)) order by d) from days),
    'activeDays', (select jsonb_agg(jsonb_build_array(d, (select count(distinct a.user_id) from activity a where a.d = days.d)) order by d) from days),
    'onboarded', (select count(*) from onb where (v ->> 'done')::boolean is true and coalesce((v ->> 'skipped')::boolean, false) is false),
    'instruments', (select coalesce(jsonb_object_agg(i, n), '{}') from (
        select i, count(*) n from onb,
          lateral jsonb_array_elements_text(case when jsonb_typeof(v -> 'instruments') = 'array' then v -> 'instruments'
                                                 when v ? 'instrument' then jsonb_build_array(v ->> 'instrument') else '[]'::jsonb end) i
        group by i) x),
    'levels', (select coalesce(jsonb_object_agg(l, n), '{}') from (select v ->> 'level' l, count(*) n from onb where v ? 'level' group by 1) x),
    'goals', (select coalesce(jsonb_object_agg(g, n), '{}') from (
        select g, count(*) n from onb, lateral jsonb_array_elements_text(case when jsonb_typeof(v -> 'goals') = 'array' then v -> 'goals' else '[]'::jsonb end) g group by g) x),
    'styles', (select coalesce(jsonb_object_agg(s, n), '{}') from (
        select s, count(*) n from onb, lateral jsonb_array_elements_text(case when jsonb_typeof(v -> 'styles') = 'array' then v -> 'styles'
                                                                              when v ? 'style' then jsonb_build_array(v ->> 'style') else '[]'::jsonb end) s group by s) x),
    'practice', jsonb_build_object(
        'runs', (select count(*) from perf),
        'users', (select count(distinct user_id) from perf),
        'minutes', (select coalesce(round(sum(coalesce((e ->> 'durationMs')::numeric, 0)) / 60000), 0) from perf),
        'tools', (select coalesce(jsonb_object_agg(tool, n), '{}') from (select e ->> 'tool' tool, count(*) n from perf group by 1) x)),
    'features', jsonb_build_object(
        'bands', (select count(*) from public.bands),
        'bandMembers', (select count(*) from public.band_members),
        'charts', (select count(*) from public.charts where not deleted),
        'setlists', (select count(*) from public.band_setlists where not deleted),
        'takes', (select count(*) from public.song_takes where not deleted),
        'suggestions', (select count(*) from public.band_suggestions where not deleted),
        'gpFiles', (select count(*) from public.gp_imports where not deleted),
        'songwriters', (select count(*) from public.user_kv where key = 'dudestar-p-songwriter' and not deleted and length(value) > 40),
        'teacher', (select count(*) from public.user_kv where key = 'dudestar-p-teacher' and not deleted and value like '%"done":true%'),
        'pianoTeacher', (select count(*) from public.user_kv where key = 'dudestar-p-teacher-piano' and not deleted and value like '%"done":true%')),
    'storage', (select coalesce(jsonb_object_agg(bucket_id, bytes), '{}') from (
        select bucket_id, sum(nullif(metadata ->> 'size', '')::bigint) bytes from storage.objects group by 1) x)
  ) into r;
  return r;
end $$;
revoke all on function public.admin_overview() from public, anon;
grant execute on function public.admin_overview() to authenticated;

-- ---------------------------------------------------------------------------
-- the user list
-- ---------------------------------------------------------------------------
create or replace function public.admin_users() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  r jsonb;
  since30 bigint := (extract(epoch from now() - interval '30 days') * 1000)::bigint;
begin
  perform public.app_admin_guard();
  select coalesce(jsonb_agg(row_to_json(x)::jsonb order by x.created_at desc), '[]') into r from (
    select
      u.id,
      u.email,
      coalesce(
        (select k.value from public.user_kv k where k.user_id = u.id and k.key = 'dudestar-p-profile-name' and not k.deleted),
        u.raw_user_meta_data ->> 'full_name',
        u.raw_user_meta_data ->> 'name') as name,
      coalesce(u.raw_app_meta_data ->> 'provider', 'email') as provider,
      u.created_at,
      u.last_sign_in_at,
      greatest(u.last_sign_in_at, (select max(k.updated_at) from public.user_kv k where k.user_id = u.id)) as last_active,
      u.email_confirmed_at is not null as confirmed,
      coalesce(u.banned_until > now(), false) as suspended,
      coalesce(a.plan, 'free') as plan,
      a.note,
      (select public.app_try_jsonb(k.value) from public.user_kv k where k.user_id = u.id and k.key = 'dudestar-p-onboarding' and not k.deleted) as onboarding,
      (select count(*) from public.user_kv k,
         lateral jsonb_array_elements(case when jsonb_typeof(public.app_try_jsonb(k.value)) = 'array' then public.app_try_jsonb(k.value) else '[]'::jsonb end) e
       where k.user_id = u.id and k.key = 'dudestar-perf-log' and not k.deleted and coalesce((e ->> 'at')::bigint, 0) >= since30) as runs30,
      (select count(*) from public.band_members m where m.user_id = u.id) as bands,
      (select count(*) from public.charts c where c.owner = u.id and not c.deleted) as charts,
      (select count(*) from public.song_takes t where t.by_user = u.id and not t.deleted) as takes,
      public.app_user_storage(u.id) as storage
    from auth.users u
    left join public.app_user_admin a on a.user_id = u.id
  ) x;
  return r;
end $$;
revoke all on function public.admin_users() from public, anon;
grant execute on function public.admin_users() to authenticated;

-- ---------------------------------------------------------------------------
-- one user in detail
-- ---------------------------------------------------------------------------
create or replace function public.admin_user(u uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  r jsonb;
  since30 bigint := (extract(epoch from now() - interval '30 days') * 1000)::bigint;
begin
  perform public.app_admin_guard();
  with perf as (
    select e from public.user_kv k,
      lateral jsonb_array_elements(case when jsonb_typeof(public.app_try_jsonb(k.value)) = 'array' then public.app_try_jsonb(k.value) else '[]'::jsonb end) e
    where k.user_id = u and k.key = 'dudestar-perf-log' and not k.deleted
  )
  select jsonb_build_object(
    'avatar', (select public.app_try_jsonb(k.value) from public.user_kv k where k.user_id = u and k.key = 'dudestar-p-profile-avatar' and not k.deleted),
    'keys', (select count(*) from public.user_kv k where k.user_id = u and not k.deleted),
    'teacher', (select public.app_try_jsonb(k.value) -> 'lessons' from public.user_kv k where k.user_id = u and k.key = 'dudestar-p-teacher' and not k.deleted),
    'pianoTeacher', (select public.app_try_jsonb(k.value) -> 'lessons' from public.user_kv k where k.user_id = u and k.key = 'dudestar-p-teacher-piano' and not k.deleted),
    'practiceAll', (select count(*) from perf),
    'practiceDays30', (select count(distinct e ->> 'day') from perf where coalesce((e ->> 'at')::bigint, 0) >= since30),
    'tools30', (select coalesce(jsonb_object_agg(tool, n), '{}') from (
        select e ->> 'tool' tool, count(*) n from perf where coalesce((e ->> 'at')::bigint, 0) >= since30 group by 1) x),
    'recent', (select coalesce(jsonb_agg(e order by (e ->> 'at')::bigint desc), '[]') from (
        select e from perf order by coalesce((e ->> 'at')::bigint, 0) desc limit 12) y),
    'bandList', (select coalesce(jsonb_agg(jsonb_build_object('name', b.name, 'owner', b.owner = u, 'role', m.role, 'members',
                    (select count(*) from public.band_members mm where mm.band_id = b.id)) order by b.name), '[]')
                 from public.band_members m join public.bands b on b.id = m.band_id where m.user_id = u),
    'log', (select coalesce(jsonb_agg(jsonb_build_object('at', l.at, 'admin', l.admin, 'action', l.action, 'details', l.details) order by l.at desc), '[]')
            from (select * from public.app_admin_log where target = u order by at desc limit 20) l)
  ) into r;
  return r;
end $$;
revoke all on function public.admin_user(uuid) from public, anon;
grant execute on function public.admin_user(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- admin actions (each one logged)
-- ---------------------------------------------------------------------------
create or replace function public.admin_set_user(u uuid, p_plan text, p_note text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me text := public.app_admin_guard();
begin
  if p_plan not in ('free', 'pro', 'gift', 'team') then raise exception 'bad plan' using errcode = '22023'; end if;
  if not exists (select 1 from auth.users where id = u) then raise exception 'no user' using errcode = 'P0002'; end if;
  insert into public.app_user_admin (user_id, plan, note, updated_at, updated_by)
  values (u, p_plan, nullif(left(p_note, 2000), ''), now(), me)
  on conflict (user_id) do update set plan = excluded.plan, note = excluded.note, updated_at = now(), updated_by = me;
  insert into public.app_admin_log (admin, action, target, details) values (me, 'set', u, jsonb_build_object('plan', p_plan));
end $$;
revoke all on function public.admin_set_user(uuid, text, text) from public, anon;
grant execute on function public.admin_set_user(uuid, text, text) to authenticated;

-- suspend = Supabase's own ban: no sign-in and no token refresh until lifted
create or replace function public.admin_suspend(u uuid, on_off boolean) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me text := public.app_admin_guard();
begin
  if u = auth.uid() then raise exception 'not yourself' using errcode = '22023'; end if;
  update auth.users set banned_until = case when on_off then 'infinity'::timestamptz else null end where id = u;
  insert into public.app_admin_log (admin, action, target) values (me, case when on_off then 'suspend' else 'unsuspend' end, u);
end $$;
revoke all on function public.admin_suspend(uuid, boolean) from public, anon;
grant execute on function public.admin_suspend(uuid, boolean) to authenticated;

-- delete: the account and (cascade) all its rows. Files in Storage are not
-- removed by SQL — see the note in the admin screen.
create or replace function public.admin_delete_user(u uuid, confirm_email text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me text := public.app_admin_guard(); e text;
begin
  if u = auth.uid() then raise exception 'not yourself' using errcode = '22023'; end if;
  select lower(email) into e from auth.users where id = u;
  if e is null then raise exception 'no user' using errcode = 'P0002'; end if;
  if e <> lower(trim(confirm_email)) then raise exception 'email does not match' using errcode = '22023'; end if;
  insert into public.app_admin_log (admin, action, target, details) values (me, 'delete', u, jsonb_build_object('email', e));
  delete from auth.users where id = u;
end $$;
revoke all on function public.admin_delete_user(uuid, text) from public, anon;
grant execute on function public.admin_delete_user(uuid, text) to authenticated;

create or replace function public.admin_log() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.app_admin_guard();
  return (select coalesce(jsonb_agg(jsonb_build_object('at', at, 'admin', admin, 'action', action, 'target', target, 'details', details) order by at desc), '[]')
          from (select * from public.app_admin_log order by at desc limit 100) l);
end $$;
revoke all on function public.admin_log() from public, anon;
grant execute on function public.admin_log() to authenticated;

-- the schema version the app checks (Settings › Advanced › Server)
create or replace function public.dudestar_schema() returns integer
language sql stable as $$ select 19 $$;
revoke all on function public.dudestar_schema() from public;
grant execute on function public.dudestar_schema() to authenticated;
