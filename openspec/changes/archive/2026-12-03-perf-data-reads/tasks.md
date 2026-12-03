# Tasks

> **Modo de trabajo:** cada tarea conserva el comportamiento y se cierra con
> `typecheck` y `test`.

## 1. Consultas con índice

- [x] 1.1 Cambiar `movements.listByAccount` a `[accountId+date]` con `Dexie.minKey`/`maxKey` y `reverse()`, manteniendo el orden descendente; añadir prueba con tres fechas desordenadas.
- [x] 1.2 Cambiar `groupExpenses.listByGroup` a `[groupId+date]` con el mismo patrón y probar el orden.
- [x] 1.3 Añadir `movements.listRecurrenceLinked()` con `where('recurrenceId').above('')`, orden descendente por fecha y prueba que excluye movimientos sin recurrencia.

## 2. Pagos

- [x] 2.1 Añadir `useRecurrenceMovements()` a `components/hooks/movements.ts` y usarlo en `use-payments-screen` en lugar de `useMovements()`.
- [x] 2.2 Añadir `groupMovementsByRecurrence` a `lib/payment-entries.ts` con prueba unitaria y usarlo en el hook para no filtrar la lista completa por cada recurrencia.
- [x] 2.3 Actualizar el mock de `@web/components/hooks/movements` en la prueba de `PaymentsScreen`.

## 3. Cierre

- [x] 3.1 Ejecutar `typecheck`, `lint`, `test` y `build`.
- [x] 3.2 Anotar en `docs/desarrollo/rendimiento-base.md` qué consultas cambian y qué queda fuera de alcance.
