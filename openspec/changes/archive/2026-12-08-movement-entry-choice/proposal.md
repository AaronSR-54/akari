# Proposal

## Why

Hoy el alta de movimiento siempre abre el formulario individual, mientras que el gasto grupal vive en un formulario incrustado en la página del grupo. Dos flujos que empiezan con «registrar un gasto» quedan separados y la página del grupo mezcla información con un formulario largo. Además, el resumen no muestra el estado de las liquidaciones de los grupos, así que hay que entrar a la pestaña Grupos para saber si te deben o debes algo.

## What Changes

- Al añadir un movimiento desde cualquier acceso (listado, resumen, barra móvil, detalle de cuenta) se abre primero un modal de elección entre «Movimiento individual» y «Gasto grupal».
- «Movimiento individual» mantiene el modal actual y conserva la cuenta preseleccionada cuando el alta viene de una cuenta.
- «Gasto grupal» abre el formulario de gasto compartido en un modal, con selector de grupo: se preselecciona si solo hay uno y, si no hay ninguno, se ofrece ir a crear uno.
- El detalle del grupo deja de mostrar el formulario incrustado: conserva la información y ofrece la acción «Registrar gasto», que abre ese mismo modal con el grupo fijo.
- La edición de un gasto existente desde la fila del grupo sigue abriendo el modal con el gasto precargado.
- El resumen incorpora un widget de grupos con la posición personal de hasta tres grupos pendientes, ordenados por urgencia, y un enlace a la lista completa.
- Sin cambios en el modelo de escritura, la base de datos ni los tokens.

## Capabilities

### New Capabilities

<!-- Ninguna. -->

### Modified Capabilities

- `producto/finanzas-personales`: el alta de movimiento empieza por una elección entre movimiento individual y gasto grupal.
- `producto/gastos-grupales`: el registro de gasto pasa del formulario incrustado a un modal, y la página del grupo conserva solo información y la acción de alta.
- `producto/dashboard-hero`: el resumen añade un widget de grupos con la posición personal y las liquidaciones pendientes.

## Impact

- `apps/web/src/components/movement-composer.tsx`: estado del alta, modal de elección y montaje de cada flujo.
- `apps/web/src/components/group-expense-dialog.tsx`: modal reutilizable para alta y edición, con selector de grupo.
- `apps/web/src/components/pages/group-detail.tsx`: fuera el formulario incrustado; acción «Registrar gasto» y modal.
- `apps/web/src/components/groups-widget.tsx`: widget del resumen con la posición personal de los grupos pendientes.
- `apps/web/src/hooks/data/groups.ts`: `useGroupsOverview` para cargar los resúmenes de todos los grupos en una consulta viva.
- Pruebas unitarias nuevas y actualizadas; E2E de movimientos y grupos adaptados al paso de elección.
- `openspec/specs/producto/finanzas-personales/spec.md`, `openspec/specs/producto/gastos-grupales/spec.md` y `openspec/specs/producto/dashboard-hero/spec.md`; documentación de arquitectura y mapa diseño → código.
- No cambia `packages/data`, `docs/diseno/`, `design/` ni `openspec/specs/diseno/*`.
