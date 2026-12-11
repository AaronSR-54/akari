# Proposal

## Why

En móvil, el hero de Movimientos dedica una fila completa a dos botones secundarios —«Importar» y «Exportar»— con icono y texto visible, que reparten el ancho y empujan el saldo y la lista hacia abajo. En una pantalla estrecha esas dos acciones son de uso ocasional y no necesitan ocupar una fila: el usuario pierde espacio vertical en la vista que más consulta.

## What Changes

- En móvil, «Importar» y «Exportar» pasan a ser dos botones compactos solo-icono (`IconButton`, 40 × 40 px, con `aria-label` «Importar movimientos» y «Exportar CSV») alineados a la derecha del título «Movimientos», en la misma fila del hero.
- Se elimina la fila inferior a ancho completo con icono y texto visible.
- El resto de acciones se mantiene: el alta sigue en el botón flotante y en escritorio/tablet la fila de acciones no cambia.
- Se actualizan las pruebas E2E que comprobaban el texto visible de los botones y se añade cobertura del nuevo tamaño y de los nombres accesibles.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `producto/finanzas-personales`: el requisito «Resumen coherente con el periodo» y sus escenarios de acciones en móvil dejan de exigir botones con icono y texto visible en una fila propia y pasan a exigir dos botones compactos solo-icono junto al título, con nombre accesible y objetivo táctil de 44 px.

## Impact

- `apps/web/src/components/pages/movements.tsx`: hero móvil del listado.
- `e2e/accounts-movements.spec.ts`: comprobaciones de texto visible de «Importar» y «Exportar».
- `docs/desarrollo/ui-design-system.md`: composición móvil de Movimientos y decisión asociada.
- `docs/desarrollo/desviaciones.md`: sin cambios; no se introducen literales fuera de tokens.
