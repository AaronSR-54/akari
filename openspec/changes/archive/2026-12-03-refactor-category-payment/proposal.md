# Proposal

## Why

El diálogo de categorías mezclaba estado, validación, llamadas al dominio y JSX;
el calendario de pagos calculaba dentro del componente la fecha inicial, la
lista pendiente, los marcadores y la paginación. Ambas lógicas se probaban solo a
través de la interfaz.

## What Changes

- `hooks/use-category-settings.ts` con selección, alta, color, borrado y reasignación.
- `lib/category-settings.ts` con el recuento de uso por categoría.
- `lib/payment-calendar.ts` con marcadores, fecha inicial, pendientes y paginación.
- Los componentes conservan el JSX y reexportan sus tipos públicos.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

Ninguna. `.openspec.yaml` declara `skip_specs: true`.

## Impact

- `components/category-settings-dialog.tsx` (356 → ~260 líneas),
  `components/payment-calendar.tsx` (334 → ~250) y dos utilidades nuevas.
- Sin cambios de textos, clases ni comportamiento.
