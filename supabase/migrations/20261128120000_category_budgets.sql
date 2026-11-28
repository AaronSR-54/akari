-- Akari · límites de gasto por categoría
-- Aplicar después de 20261126100200_cloud_rls.sql.
-- Aditivo e idempotente: no altera ni borra tablas existentes.

create table if not exists public.category_budgets (
  id text not null,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  category text not null check (char_length(btrim(category)) > 0),
  amount_minor bigint not null check (amount_minor > 0),
  currency text not null default 'EUR'
    check (currency ~ '^[A-Z]{3}$'),
  period text not null check (period in ('monthly', 'weekly', 'yearly')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id),
  unique (user_id, category, currency)
);

alter table public.category_budgets enable row level security;

revoke all on public.category_budgets from anon;
grant select, insert, update, delete on public.category_budgets to authenticated;

drop policy if exists category_budgets_select_own on public.category_budgets;
create policy category_budgets_select_own on public.category_budgets
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists category_budgets_insert_own on public.category_budgets;
create policy category_budgets_insert_own on public.category_budgets
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists category_budgets_update_own on public.category_budgets;
create policy category_budgets_update_own on public.category_budgets
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists category_budgets_delete_own on public.category_budgets;
create policy category_budgets_delete_own on public.category_budgets
  for delete to authenticated using (auth.uid() = user_id);

drop trigger if exists set_updated_at on public.category_budgets;
create trigger set_updated_at before update on public.category_budgets
  for each row execute function public.set_updated_at();
