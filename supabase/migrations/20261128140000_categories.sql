-- Akari · catálogo de categorías
-- Aplicar después de 20261128120000_category_budgets.sql.
-- Aditivo e idempotente: no altera ni borra tablas existentes.

create table if not exists public.categories (
  id text not null,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) > 0 and char_length(name) <= 40),
  color text not null default 'amber'
    check (color in ('amber', 'clay', 'olive', 'sky', 'plum', 'rose', 'sand')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

alter table public.categories enable row level security;

revoke all on public.categories from anon;
grant select, insert, update, delete on public.categories to authenticated;

drop policy if exists categories_select_own on public.categories;
create policy categories_select_own on public.categories
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists categories_insert_own on public.categories;
create policy categories_insert_own on public.categories
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists categories_update_own on public.categories;
create policy categories_update_own on public.categories
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists categories_delete_own on public.categories;
create policy categories_delete_own on public.categories
  for delete to authenticated using (auth.uid() = user_id);

drop trigger if exists set_updated_at on public.categories;
create trigger set_updated_at before update on public.categories
  for each row execute function public.set_updated_at();
