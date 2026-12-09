-- Akari · partidas previstas del planificador
-- Aplicar después de 20261126100200_cloud_rls.sql.
-- Aditivo e idempotente: no altera ni borra tablas existentes.

create table if not exists public.planned_movements (
  id text not null,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  account_id text not null,
  type text not null check (type in ('expense', 'income')),
  amount_minor bigint not null check (amount_minor > 0),
  currency text not null default 'EUR'
    check (currency ~ '^[A-Z]{3}$'),
  date date not null,
  concept text not null check (char_length(btrim(concept)) > 0),
  category text not null check (char_length(btrim(category)) > 0),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

alter table public.planned_movements enable row level security;

revoke all on public.planned_movements from anon;
grant select, insert, update, delete on public.planned_movements to authenticated;

drop policy if exists planned_movements_select_own on public.planned_movements;
create policy planned_movements_select_own on public.planned_movements
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists planned_movements_insert_own on public.planned_movements;
create policy planned_movements_insert_own on public.planned_movements
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists planned_movements_update_own on public.planned_movements;
create policy planned_movements_update_own on public.planned_movements
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists planned_movements_delete_own on public.planned_movements;
create policy planned_movements_delete_own on public.planned_movements
  for delete to authenticated using (auth.uid() = user_id);

drop trigger if exists set_updated_at on public.planned_movements;
create trigger set_updated_at before update on public.planned_movements
  for each row execute function public.set_updated_at();
