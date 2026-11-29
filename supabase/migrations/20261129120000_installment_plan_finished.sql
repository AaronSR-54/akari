alter table public.installment_plans
  add column if not exists finished_at date;
