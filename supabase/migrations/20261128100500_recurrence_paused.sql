-- Akari · 0005 · Estado de pausa de las recurrencias
-- Aplicar después de 0004. Idempotente y sin borrado de datos.

alter table public.recurrences
  add column if not exists paused boolean not null default false;
