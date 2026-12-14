alter table public.installment_plans
  add column if not exists category text;
