-- Akari · 0006 · Histórico de importe y frecuencia de las recurrencias
-- Aplicar después de 0005. Idempotente y sin borrado de datos.

alter table public.recurrences
  add column if not exists rate_history jsonb not null default '[]'::jsonb;
