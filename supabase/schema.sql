-- =========================================================
-- Séance — schéma Supabase
-- Chaque table porte user_id et est protégée par RLS :
-- une personne ne voit et ne modifie que ses propres lignes.
-- =========================================================

-- ---------- Profil (1 ligne par compte) ----------
create table if not exists public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  display_name  text,
  height_cm     numeric(5,1) check (height_cm between 50 and 260),
  rest_seconds  smallint not null default 90 check (rest_seconds between 10 and 900),
  last_export   timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ---------- Exercices (catalogue copié à l'inscription + exercices perso) ----------
create table if not exists public.exercises (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 80),
  muscle      text not null,
  photo_path  text,                                   -- chemin dans le bucket exercise-photos
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, name)
);
create index if not exists exercises_user_idx on public.exercises (user_id);

-- ---------- Programme de la semaine ----------
create table if not exists public.program_days (
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  weekday     smallint not null check (weekday between 0 and 6),   -- 0 = lundi
  name        text not null default '',
  updated_at  timestamptz not null default now(),
  primary key (user_id, weekday)
);

create table if not exists public.program_items (
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  weekday      smallint not null check (weekday between 0 and 6),
  position     smallint not null check (position >= 0),
  exercise_id  uuid not null references public.exercises (id) on delete cascade,
  target_sets  smallint check (target_sets between 1 and 20),
  target_reps  text,                                                -- ex. "8-12", "45s"
  primary key (user_id, weekday, position),
  foreign key (user_id, weekday) references public.program_days (user_id, weekday) on delete cascade
);
create index if not exists program_items_exercise_idx on public.program_items (exercise_id);

-- ---------- Séances & séries ----------
create table if not exists public.workout_sessions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  performed_on  date not null,
  title         text not null default 'Séance',
  started_at    timestamptz,
  duration_min  smallint check (duration_min >= 0),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists workout_sessions_user_date_idx on public.workout_sessions (user_id, performed_on desc);

create table if not exists public.workout_sets (
  session_id     uuid not null references public.workout_sessions (id) on delete cascade,
  exercise_order smallint not null check (exercise_order >= 0),
  set_order      smallint not null check (set_order >= 0),
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  exercise_id    uuid not null references public.exercises (id) on delete cascade,
  weight         numeric(6,2),        -- kg (ou minutes pour le cardio)
  reps           numeric(6,2),        -- répétitions (ou km pour le cardio)
  primary key (session_id, exercise_order, set_order)
);
-- Historique / progression d'un exercice
create index if not exists workout_sets_user_exercise_idx on public.workout_sets (user_id, exercise_id);

-- ---------- Mesures corporelles ----------
create table if not exists public.body_measurements (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  measured_on  date not null,
  weight_kg    numeric(5,2),
  waist_cm     numeric(5,1),
  hips_cm      numeric(5,1),
  chest_cm     numeric(5,1),
  arm_cm       numeric(5,1),
  thigh_cm     numeric(5,1),
  note         text,
  updated_at   timestamptz not null default now()
);
create index if not exists body_measurements_user_date_idx on public.body_measurements (user_id, measured_on);

-- ---------- Recettes perso ----------
create table if not exists public.recipes (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title        text not null check (char_length(title) between 1 and 120),
  tags         text[] not null default '{}',
  time_min     smallint,
  kcal         smallint,
  protein_g    smallint,
  ingredients  text[] not null default '{}',
  steps        text[] not null default '{}',
  notes        text,
  is_favorite  boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists recipes_user_idx on public.recipes (user_id);

-- ---------- updated_at automatique ----------
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

do $$
declare t text;
begin
  foreach t in array array['profiles','exercises','program_days','workout_sessions','body_measurements','recipes'] loop
    execute format('drop trigger if exists touch_%1$s on public.%1$s', t);
    execute format('create trigger touch_%1$s before update on public.%1$s for each row execute function public.touch_updated_at()', t);
  end loop;
end $$;

-- ---------- Profil créé automatiquement à l'inscription ----------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Sécurité : Row Level Security ----------
do $$
declare t text;
begin
  foreach t in array array['exercises','program_days','program_items','workout_sessions','workout_sets','body_measurements','recipes'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format('create policy "own rows" on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
  end loop;
end $$;

alter table public.profiles enable row level security;
drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for all to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- ---------- Stockage des photos de machines (privé) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('exercise-photos', 'exercise-photos', false, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists "own photos" on storage.objects;
create policy "own photos" on storage.objects for all to authenticated
  using (bucket_id = 'exercise-photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'exercise-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ---------- Accès API pour les comptes connectés (les règles RLS ci-dessus filtrent les lignes) ----------
grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.profiles, public.exercises, public.program_days, public.program_items,
  public.workout_sessions, public.workout_sets, public.body_measurements, public.recipes
to authenticated;
revoke all on
  public.profiles, public.exercises, public.program_days, public.program_items,
  public.workout_sessions, public.workout_sets, public.body_measurements, public.recipes
from anon;

-- Journal alimentaire (compteur de calories). N'ajoute que du nouveau, relançable sans risque.
alter table public.profiles
  add column if not exists kcal_goal    smallint check (kcal_goal between 500 and 10000),
  add column if not exists protein_goal smallint check (protein_goal between 10 and 500);

create table if not exists public.food_entries (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  eaten_on    date not null,
  meal        text not null check (meal in ('matin', 'midi', 'soir', 'snack')),
  name        text not null check (char_length(name) between 1 and 120),
  grams       numeric(7,1),            -- null pour une saisie libre ou une recette
  kcal        numeric(7,1) not null check (kcal >= 0),
  protein_g   numeric(6,1),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists food_entries_user_date_idx on public.food_entries (user_id, eaten_on);

drop trigger if exists touch_food_entries on public.food_entries;
create trigger touch_food_entries before update on public.food_entries
  for each row execute function public.touch_updated_at();

alter table public.food_entries enable row level security;
drop policy if exists "own rows" on public.food_entries;
create policy "own rows" on public.food_entries for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.food_entries to authenticated;
revoke all on public.food_entries from anon;
