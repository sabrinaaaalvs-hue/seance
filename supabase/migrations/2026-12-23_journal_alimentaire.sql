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
