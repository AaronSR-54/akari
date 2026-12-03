# Proposal

## Why

La pantalla `/pagos` mantiene seis suscripciones `useLiveQuery` y una de ellas
lee la tabla completa de movimientos (`movements.list()`) solo para saber qué
ocurrencias de recurrencia ya están pagadas. En una base con miles de
movimientos, la mayor parte de esa lectura se descarta después.

Además, `recurrencePaymentEntries` filtra el array completo de movimientos por
cada recurrencia, de modo que el coste crece con `recurrencias × movimientos`.
Los listados por cuenta y por grupo tampoco aprovechan los índices compuestos
`[accountId+date]` y `[groupId+date]` que ya existen: cargan el subconjunto y lo
ordenan en JavaScript.

## What Changes

- `movements.listRecurrenceLinked()`: lee solo los movimientos con
  `recurrenceId` usando el índice existente, en lugar de la tabla completa.
- `useRecurrenceMovements()` en `components/hooks/movements.ts`;
  `use-payments-screen` lo usa y agrupa los movimientos por recurrencia una sola
  vez con `groupMovementsByRecurrence`.
- `movements.listByAccount` y `groupExpenses.listByGroup` consultan el índice
  compuesto y mantienen el orden descendente por fecha actual.
- Pruebas de orden, filtrado y agrupación.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

Ninguna. El contenido visible no cambia; `.openspec.yaml` declara
`skip_specs: true`.

## Impact

- `packages/data/src/repositories.ts`,
  `apps/web/src/components/hooks/movements.ts`,
  `apps/web/src/components/hooks/use-payments-screen.ts`,
  `apps/web/src/lib/payment-entries.ts`.
- Pruebas en `test/packages/data/src/repositories.test.ts`,
  `test/apps/web/src/lib/payment-entries.test.ts` (nuevo) y
  `test/apps/web/src/components/pages/payments.test.tsx`.
- Sin migración de esquema: los índices ya existen desde la versión 2.
- Fuera de alcance: combinar las seis suscripciones en una sola consulta, que
  requiere un change de arquitectura de datos aparte.
