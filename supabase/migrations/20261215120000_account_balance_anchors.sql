alter table public.accounts
  add column if not exists balance_anchors jsonb;
