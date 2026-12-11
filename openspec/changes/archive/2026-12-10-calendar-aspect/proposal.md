# Proposal

## Why

Las celdas del calendario embebido tienen una altura fija mientras su anchura se reparte el 100 % del contenedor. En las columnas de escritorio (Pagos, planner, detalle de movimiento, recurrencia y plan de cuotas) la rejilla se aplana: los días quedan muy anchos y bajos, y en pantallas grandes el calendario no crece de forma proporcionada.

## What Changes

- La rejilla de días ocupa siempre el ancho disponible de su panel y mantiene la proporción de 7 columnas × 6 filas.
- Las celdas de día pasan a ser cuadradas: la anchura de cada celda es igual a su altura, así que el calendario crece con la columna sin aplanarse.
- El calendario no lleva tope de ancho ni márgenes artificiales: en pantallas grandes la rejilla llena su tarjeta y las celdas crecen en proporción.
- Todos los calendarios embebidos (Pagos, planner, detalle de movimiento, recurrencia, plan de cuotas y rango de Movimientos) comparten la misma regla de proporción y densidad.
- Se actualiza la referencia de UI (`docs/desarrollo/ui-design-system.md`) con la regla de proporción del calendario.

## Capabilities

### New Capabilities

<!-- Ninguna. El comportamiento vive en una capacidad existente. -->

### Modified Capabilities

- `producto/componentes`: el requisito «Tamaño único del calendario» pasa de altura fija por celda a celdas cuadradas que llenan el panel y crecen con él sin perder la proporción 7 × 6.

## Impact

- `packages/ui/src/calendar.tsx`: rejilla de días y panel del calendario.
- Páginas que embeben el calendario: `apps/web/src/components/pages/payments.tsx`, `planner.tsx`, `movements.tsx`, `movement-detail.tsx`, `recurrence-detail.tsx`, `installment-detail.tsx` y `apps/web/src/components/payment-calendar.tsx` (solo si necesitan ajustar el contenedor).
- Pruebas: `test/packages/ui/src/calendar.test.tsx` y E2E de Pagos, planner, movimientos y detalle.
- Documentación: `docs/desarrollo/ui-design-system.md`.
