# Proposal

## Why

Hoy el alta de movimiento siempre abre el formulario individual, mientras que el gasto grupal vive en un formulario incrustado en la página del grupo. Dos flujos que empiezan con «registrar un gasto» quedan separados y la página del grupo mezcla información con un formulario largo.

## What Changes

- Al añadir un movimiento desde cualquier acceso (listado, resumen, barra móvil, detalle de cuenta) se abre primero un modal de elección entre «Movimiento individual» y «Gasto grupal».
- «Movimiento individual» mantiene el modal actual y conserva la cuenta preseleccionada cuando el alta viene de una cuenta.
- «Gasto grupal» abre el formulario de gasto compartido en un modal, con selector de grupo: se preselecciona si solo hay uno y, si no hay ninguno, se ofrece ir a crear uno.
- El detalle del grupo deja de mostrar el formulario incrustado: conserva la información y ofrece la acción «Registrar gasto», que abre ese mismo modal con el grupo fijo.
- La edición de un gasto existente desde la fila del grupo sigue abriendo el modal con el gasto precargado.
- Sin cambios en el modelo, los casos de uso, la base de datos ni los tokens.

## Capabilities

### New Capabilities

<!-- Ninguna. -->

### Modified Capabilities

- `producto/finanzas-personales`: el alta de movimiento empieza por una elección entre movimiento individual y gasto grupal.
- `producto/gastos-grupales`: el registro de gasto pasa del formulario incrustado a un modal, y la página del grupo conserva solo información y la acción de alta.

## Impact

- `apps/web/src/components/movement-composer.tsx`: estado del alta, modal de elección y montaje de cada flujo.
- `apps/web/src/components/group-expense-dialog.tsx`: modal reutilizable para alta y edición, con selector de grupo.
- `apps/web/src/components/pages/group-detail.tsx`: fuera el formulario incrustado; acción «Registrar gasto» y modal.
- Pruebas unitarias nuevas y actualizadas; E2E de movimientos y grupos adaptados al paso de elección.
- `openspec/specs/producto/finanzas-personales/spec.md` y `openspec/specs/producto/gastos-grupales/spec.md`; documentación de arquitectura y mapa diseño → código.
- No cambia `packages/domain`, `packages/data`, `docs/diseno/`, `design/` ni `openspec/specs/diseno/*`.
