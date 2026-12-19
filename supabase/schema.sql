-- Putz-App: Datenbank-Schema für Supabase
-- Einmal komplett im Supabase SQL Editor ausführen.

create extension if not exists pgcrypto;

-- Haushalte (Gruppen, z. B. "Die Steppers")
create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  invite_code text not null unique default upper(substr(encode(gen_random_bytes(6), 'hex'), 1, 8)),
  vacation_since date,
  created_at timestamptz not null default now()
);

-- Mitglieder (ein Eintrag pro Benutzerkonto)
create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  household_id uuid references public.households(id) on delete set null,
  display_name text not null check (char_length(display_name) between 1 and 40),
  color text not null default '#0F6E66',
  created_at timestamptz not null default now()
);

-- Bereiche (Bad, Küche, ...)
create table public.areas (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  color text not null default '#2563EB',
  created_at timestamptz not null default now()
);

-- Aufgaben, ohne Limit
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  area_id uuid references public.areas(id) on delete set null,
  name text not null check (char_length(name) between 1 and 80),
  assignee uuid references public.profiles(user_id) on delete set null,
  interval_days int not null check (interval_days between 1 and 365),
  next_due date not null,
  created_at timestamptz not null default now()
);

-- Erledigt-Historie (für Kalender und Statistik)
create table public.completions (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete set null,
  task_name text not null,
  area_id uuid references public.areas(id) on delete set null,
  done_by uuid references public.profiles(user_id) on delete set null,
  done_on date not null,
  created_at timestamptz not null default now()
);

create index on public.tasks (household_id, next_due);
create index on public.completions (household_id, done_on);
create index on public.areas (household_id);

-- Haushalt des angemeldeten Benutzers
create or replace function public.my_household() returns uuid
language sql stable security definer set search_path = public as $$
  select household_id from public.profiles where user_id = auth.uid()
$$;

alter table public.households enable row level security;
alter table public.profiles enable row level security;
alter table public.areas enable row level security;
alter table public.tasks enable row level security;
alter table public.completions enable row level security;

create policy "household read" on public.households for select using (id = public.my_household());
create policy "household update" on public.households for update using (id = public.my_household());

create policy "profiles read" on public.profiles for select
  using (user_id = auth.uid() or household_id = public.my_household());
create policy "profiles insert self" on public.profiles for insert with check (user_id = auth.uid());
create policy "profiles update self" on public.profiles for update using (user_id = auth.uid())
  with check (user_id = auth.uid() and (household_id is null or household_id = public.my_household()));

create policy "areas all" on public.areas for all
  using (household_id = public.my_household()) with check (household_id = public.my_household());
create policy "tasks all" on public.tasks for all
  using (household_id = public.my_household()) with check (household_id = public.my_household());
create policy "completions all" on public.completions for all
  using (household_id = public.my_household()) with check (household_id = public.my_household());

-- Haushalt gründen (mit Standard-Bereichen)
create or replace function public.create_household(p_name text, p_display_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare h uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  insert into households(name) values (p_name) returning id into h;
  insert into profiles(user_id, household_id, display_name) values (auth.uid(), h, p_display_name)
    on conflict (user_id) do update set household_id = h, display_name = excluded.display_name;
  insert into areas(household_id, name, color) values
    (h, 'Küche', '#C2410C'), (h, 'Bad', '#2563EB'), (h, 'Wohnzimmer', '#15803D'), (h, 'Schlafzimmer', '#7C3AED');
  return h;
end $$;

-- Haushalt per Einladungscode beitreten
create or replace function public.join_household(p_code text, p_display_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare h uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select id into h from households where invite_code = upper(trim(p_code));
  if h is null then raise exception 'Einladungscode nicht gefunden'; end if;
  insert into profiles(user_id, household_id, display_name) values (auth.uid(), h, p_display_name)
    on conflict (user_id) do update set household_id = h, display_name = excluded.display_name;
  return h;
end $$;

-- Aufgabe erledigen: Historie schreiben und nächsten Termin setzen
create or replace function public.complete_task(p_task uuid, p_today date)
returns uuid language plpgsql security invoker set search_path = public as $$
declare t tasks; c uuid;
begin
  select * into t from tasks where id = p_task and household_id = my_household();
  if t.id is null then raise exception 'task not found'; end if;
  insert into completions(household_id, task_id, task_name, area_id, done_by, done_on)
    values (t.household_id, t.id, t.name, t.area_id, auth.uid(), p_today) returning id into c;
  update tasks set next_due = p_today + t.interval_days where id = t.id;
  return c;
end $$;

-- Erledigung rückgängig machen
create or replace function public.undo_completion(p_completion uuid, p_previous_due date)
returns void language plpgsql security invoker set search_path = public as $$
declare c completions;
begin
  select * into c from completions where id = p_completion and household_id = my_household();
  if c.id is null then return; end if;
  delete from completions where id = c.id;
  if c.task_id is not null then update tasks set next_due = p_previous_due where id = c.task_id; end if;
end $$;

-- Urlaubsmodus: beim Beenden alle Termine um die Urlaubstage verschieben
create or replace function public.set_vacation(p_on boolean, p_today date)
returns void language plpgsql security invoker set search_path = public as $$
declare h households;
begin
  select * into h from households where id = my_household();
  if p_on and h.vacation_since is null then
    update households set vacation_since = p_today where id = h.id;
  elsif not p_on and h.vacation_since is not null then
    update tasks set next_due = next_due + (p_today - h.vacation_since) where household_id = h.id;
    update households set vacation_since = null where id = h.id;
  end if;
end $$;

grant execute on function public.create_household, public.join_household, public.complete_task,
  public.undo_completion, public.set_vacation to authenticated;

-- Live-Sync
alter publication supabase_realtime add table public.households, public.profiles, public.areas, public.tasks, public.completions;
-- Zugriffsrechte für angemeldete Benutzer (die Zeilen-Regeln oben schränken weiter ein)
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.households, public.profiles, public.areas, public.tasks, public.completions to authenticated;
