alter table public.installment_plans
  add column if not exists down_payment_minor bigint
    check (down_payment_minor is null or down_payment_minor > 0),
  add column if not exists final_payment_minor bigint
    check (final_payment_minor is null or final_payment_minor > 0),
  add column if not exists principal_minor bigint
    check (principal_minor is null or principal_minor > 0),
  add column if not exists last_due_date date;
