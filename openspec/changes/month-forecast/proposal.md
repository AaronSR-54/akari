# Proposal

## Why

El planificador actual solo proyecta lo que ya está programado en `/pagos` (recurrentes y cuotas). No permite anotar gastos e ingresos que la persona espera tener, marcarlos cuando se cobran o se pagan, ni responder a la pregunta importante: «¿me llega el dinero para este mes?». La previsión existente es útil, pero no es un plan de caja.

## What Changes

- **Partidas previstas manuales**: nueva entidad `PlannedMovement` para anotar gastos e ingresos esperados con concepto, importe, fecha, cuenta, categoría y nota. Se pueden crear, editar y eliminar desde la planificación.
- **Planificación como pestaña de Pagos**: `/pagos/planificacion` reúne las partidas manuales con las recurrencias y cuotas ya programadas, sin duplicarlas ni mezclar divisas. Comparte cabecera y pestañas con «Programados».
- **Cambio de vista como arrastre**: la cabecera y el selector viven en un marco persistente de Pagos; el selector se centra en la cabecera de escritorio a partir de `xl` y pasa bajo el título en móvil y pantallas menores. Al cambiar de pestaña la píldora se desliza y el contenido entra desde el lado de la vista destino, sin recarga ni loader.
- **Plan agrupado por día**: el plan del mes se organiza en secciones por día con recuento de apuntes y neto por divisa, como los meses de Pagos. La fila no repite la fecha.
- **Calendario de caja**: cada día del mes muestra el saldo al cerrar, los días negativos se tiñen y el punto más bajo se avisa en el cierre. La serie empieza hoy y no reescribe el pasado.
- **Dinero que falta**: para el mes actual y los futuros, la planificación calcula por divisa el saldo disponible de las cuentas incluidas, los cobros pendientes, los pagos pendientes y el resultado. Muestra «Te falta X» o «Te quedan X» y un desglose plegable en caja hundida.
- **Marcar y desmarcar**: al marcar una partida como cobrada o pagada se crea el movimiento real en su cuenta con la fecha del marcado y queda vinculado. Al desmarcarla se elimina ese movimiento y la partida vuelve a pendiente. Las recurrencias y cuotas mantienen la regla de marcar solo su siguiente ocurrencia.
- **Historial**: los meses pasados muestran los pagos ya registrados, las cuotas pagadas y las partidas previstas, con su movimiento cuando existe.
- **Persistencia y nube**: la nueva entidad se guarda en IndexedDB, entra en copia/restauración, se sincroniza con Supabase mediante una tabla nueva y su migración SQL, y se excluye de la demo al vincular una cuenta.
- **Demo y pruebas**: los datos de ejemplo incluyen partidas previstas y el E2E cubre añadir, marcar y desmarcar una partida.

## Capabilities

### New Capabilities

<!-- Ninguna: la planificación sigue dentro de las finanzas personales y la persistencia existente. -->

### Modified Capabilities

- `producto/finanzas-personales`: partidas previstas manuales, plan combinado, cálculo del dinero disponible y faltante, marcado/desmarcado y vínculo con el movimiento.
- `producto/datos-locales`: la nueva entidad forma parte de la persistencia, la copia exportable y el seguimiento de cambios locales.
- `producto/nube-supabase`: las partidas previstas se sincronizan, se borran en la nube y respetan el aislamiento por usuario.
- `producto/shell-web`: la planificación vive en `/pagos/planificacion`, con «Pagos» activo, pestaña propia y deep link al movimiento.

## Impact

- `packages/domain`: entidad `PlannedMovement`, puerto y casos de uso de alta/edición/borrado, marcado y desmarcado, y selector del plan mensual con partidas manuales y resumen de caja, con pruebas.
- `packages/data`: tabla Dexie `plannedMovements` y migración de esquema, repositorio, copia/restauración, seed de demo, mapeo y motor de sincronización.
- `supabase/migrations`: archivo SQL aditivo para `planned_movements`, permisos, RLS y trigger de `updated_at`.
- `apps/web`: pestaña compartida de Pagos, pantalla de planificación con hero, desglose plegable, calendario de caja y panel hundido, hook de partidas, formulario y diálogo de alta/edición, acciones de marcar/desmarcar/editar y pruebas de componente.
- `docs/desarrollo/arquitectura.md` y `e2e/planner.spec.ts`.
- Sin cambios de cifrado ni de backend propio.
