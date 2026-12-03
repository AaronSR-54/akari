# Tasks

> **Modo de trabajo:** una tarea por entrega, con `typecheck` y `test` al cerrar
> cada una. El código nuevo nace cumpliendo
> `docs/desarrollo/convenciones-componentes.md`.

## 1. Primitivas de `packages/ui`

- [x] 1.1 Añadir `FormActions` a `packages/ui/src/layout.tsx` (contenedor con `padded`), exportarlo en `index.ts` y probar en `test/packages/ui/src/layout.test.tsx` que conserva `flex flex-wrap justify-end gap-2` y añade `pt-2` solo con `padded`.
- [x] 1.2 Añadir la variante `danger` a `Button` con exactamente `bg-status-danger text-text-inverse`, migrar los dos diálogos que la escriben a mano y probar la paridad de clases en `test/packages/ui/src/buttons.test.tsx`.

## 2. Formularios

- [x] 2.1 Migrar `recurrence-form`, `installment-plan-form`, `movement-form`, `account-form` y `group-form` a `FormActions`; `group-form` usa `padded={false}`.
- [x] 2.2 Añadir `accountOptions(accounts)` a `apps/web/src/lib/options.ts` con prueba unitaria y usarla en `recurrence-form` e `installment-plan-form`.

## 3. Lista de próximos pagos

- [x] 3.1 Crear `apps/web/src/lib/upcoming.ts` con `ProgressMode`, `nextProgressMode`, `planProgressLabel`, `buildUpcomingEntries` y `upcomingCountLabel`; pruebas unitarias con planes y recurrencias.
- [x] 3.2 Cablear `upcoming-installments.tsx` para usar el módulo puro, conservando enlaces, `data-*`, ARIA y el botón de progreso.

## 4. Cierre

- [x] 4.1 Corregir en `docs/desarrollo/convenciones-componentes.md` la ruta del guard a `test/architecture-layers.test.mjs`.
- [x] 4.2 Verificar `typecheck`, `lint`, `test` y `build`; revisar que no hay clases renderizadas distintas.
