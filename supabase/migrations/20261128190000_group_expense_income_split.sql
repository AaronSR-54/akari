-- Reparto proporcional al ingreso mensual de cada miembro.
-- La restricción original solo admitía equal, percentage y fixed.
alter table public.group_expenses
  drop constraint if exists group_expenses_split_mode_check;

alter table public.group_expenses
  add constraint group_expenses_split_mode_check
  check (split_mode in ('equal', 'percentage', 'income', 'fixed'));
