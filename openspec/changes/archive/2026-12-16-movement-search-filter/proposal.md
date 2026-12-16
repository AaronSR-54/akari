# Proposal

## Why

En el buscador global, pulsar un movimiento lleva a `/movimientos` y abre la lista completa sin filtrar: la persona pierde el resultado que había encontrado y tiene que volver a buscarlo dentro de la pantalla. Cuentas y grupos ya abren su detalle, así que el movimiento es la única categoría de resultado que rompe el patrón.

## What Changes

- El resultado de un movimiento en el buscador global enlaza a `/movimientos/<id>` y abre el detalle de ese movimiento, igual que los resultados de cuenta y de grupo.
- El diálogo de búsqueda se cierra al navegar, como ya ocurre con el resto de resultados.
- Se añade cobertura E2E del recorrido: abrir el buscador, escribir un concepto, pulsar el resultado y comprobar que se abre el detalle correcto.

## Capabilities

### New Capabilities

_Ninguna._

### Modified Capabilities

- `producto/shell-web`: el buscador global abre el detalle del movimiento seleccionado en lugar de la lista sin filtrar.

## Impact

- `apps/web/src/components/shell/search-dialog.tsx`: el enlace de cada resultado de movimiento.
- `e2e/shell.spec.ts` (o el spec de overlays): nuevo recorrido de búsqueda y apertura de detalle.
- Sin cambios en dominio, datos, rutas ni base remota: `/movimientos/[id]` ya existe y la lista ya abre el detalle al seleccionar una fila.
