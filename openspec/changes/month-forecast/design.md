# Design

## Context

El planificador actual (`/planificador`) proyecta recurrencias y cuotas a partir de `nextDate`/`paidInstallments`, cuenta totales por divisa y permite marcar la siguiente ocurrencia. No existe una entidad para anotar partidas manuales ni un cálculo de caja. El modelo local ya guarda cuentas, movimientos, recurrentes, planes, grupos y límites en IndexedDB; la sincronización empuja una lista cerrada de tablas a Supabase. Ver `proposal.md` para la motivación.

## Goals / Non-Goals

**Goals:**

- Anotar partidas previstas manuales sin crear movimientos hasta marcarlas.
- Combinarlas con lo ya programado y calcular el dinero disponible/faltante del mes.
- Integrar la planificación como pestaña de Pagos, con calendario de caja y desglose plegable.
- Marcar y desmarcar partidas con un movimiento real vinculado.
- Persistir, exportar, importar y sincronizar la nueva entidad.
- Mantener el calendario de meses y el deep link al movimiento.

**Non-Goals:**

- No se convierten divisas ni se unifican totales.
- No se planifican transferencias entre cuentas ni gastos de grupo.
- No se edita el importe real al marcar: se edita la partida antes o después.
- No se inventan ocurrencias de recurrencias en periodos sin datos.
- No se añade una ruta de listado o un quinto destino de navegación.

## Decisions

### Entidad propia `PlannedMovement`, no un movimiento futuro

Una partida prevista no es un movimiento: no afecta al saldo, no aparece en el historial ni en los avisos. Se guarda en una tabla propia `plannedMovements` con cuenta, tipo, importe, divisa, fecha, concepto, categoría y nota. Al marcarla se crea el movimiento real.

*Alternativas descartadas:* un `Movement` con fecha futura obligaría a excluirlo de todos los cálculos de saldo y sincronización; una recurrencia falsa contaminaría Pagos; guardar la lista en `Settings` la dejaría fuera de la sincronización y de la copia por tabla.

### Vínculo por identificador determinista

El movimiento creado al marcar usa `mov_planned_<plannedId>`. El estado pagado se deriva de la existencia de ese movimiento, sin añadir un campo `plannedMovementId` a `Movement` ni tocar su esquema, sincronización o SQL. Desmarcar borra ese movimiento y la partida vuelve a estar pendiente; si el movimiento se borra desde el listado, la partida se reabre sola.

*Alternativa descartada:* guardar `movementId` o `settledAt` en la partida duplicaría la fuente de verdad y dejaría estados huérfanos.

### Caja por divisa con saldo arrastrado

El resumen de caja parte del saldo de las cuentas incluidas y no archivadas a fecha de hoy (`aggregateBalances`). Para el mes seleccionado aplica los cobros y pagos pendientes de todos los meses desde el actual hasta el elegido, de modo que un mes futuro arrastra lo que aún falta por pagar o cobrar de los anteriores. Devuelve, por divisa: saldo al empezar el mes, cobros pendientes, pagos pendientes, resultado y faltante.

No se convierten divisas; cada una se calcula por separado. Los pagos ya marcados no se restan dos veces porque ya están en el saldo.

*Alternativa descartada:* calcular solo el mes elegido sobre el saldo de hoy sobreestima el dinero disponible en meses futuros.

### Marcar crea el movimiento con la fecha real

Al marcar una partida se crea un movimiento con la fecha del marcado, no con la fecha prevista; la partida conserva su fecha de previsión y su mes. Es la misma semántica que los avisos y los pagos anticipados. Desmarcar elimina el movimiento por su identificador determinista.

Las recurrencias y cuotas mantienen `payRecurrence`/`registerInstallment`: solo la siguiente ocurrencia es accionable.

### Borrado condicionado

Una partida pendiente se puede eliminar. Una partida pagada exige desmarcarla antes, para no borrar un movimiento real de forma implícita. La comprobación vive en el caso de uso, no solo en la interfaz.

### Formulario dedicado

`PlannedMovementDialog` reutiliza los campos de los formularios existentes (tipo, cuenta, importe, concepto, categoría, fecha y nota) y no el alta de movimientos, porque no debe crear un movimiento al guardar. En edición muestra la acción de eliminar solo cuando la partida está pendiente.

### Migración, copia y sincronización

La tabla entra en Dexie v9, en la copia exportable, en `SYNC_TABLES` y en una migración SQL aditiva con su política RLS. Los backups antiguos se importan sin partidas. La demo crea partidas de ejemplo y se refresca con una nueva versión de seed.

### Caja solo en mes actual y futuro

En meses pasados la cabecera muestra el resultado real (ingresos menos gastos) y no «Te falta/Te quedan». El resumen de caja se reserva para planificar, no para reescribir el historial.

### Planificación como pestaña de Pagos

La planificación deja de ser una ruta independiente y pasa a ser una pestaña de `/pagos` en `/pagos/planificacion`. Comparte la cabecera y el `SlidingTabs` con «Programados», mantiene el destino «Pagos» activo y no añade un quinto destino de navegación. El listado de pagos y el plan se separan por vista, no por shell.

### Marco persistente y cambio de vista como arrastre

La cabecera y el selector de Pagos viven en `app/(app)/pagos/layout.tsx`, fuera de las dos páginas. Al cambiar de pestaña no se remontan: la píldora de `SlidingTabs` se desliza y el contenido entra desde el lado de la vista destino, sin recarga ni loader. El selector se centra en la cabecera de escritorio a partir de `xl` y pasa bajo el título en móvil y en pantallas menores, para leerse como un cambio de vista y no como una acción global. Ambas rutas se precargan. Con movimiento reducido la transición desaparece y el estado seleccionado se conserva.

### Lista del plan agrupada por día

El plan de cada mes se agrupa en secciones por día, con la misma gramática que las secciones de mes de Pagos: cabecera con «Hoy · 9 dic» o «10 dic», recuento de apuntes y neto por divisa, y tarjeta de filas debajo. La fila deja de repetir la fecha porque ya la da la sección. Los apuntes vencidos conservan su fecha original y su estado; el cálculo de caja sigue moviéndolos a hoy.

### Calendario de caja con punto más bajo

El panel incluye un calendario por divisa con el saldo al cerrar cada día. La serie parte del saldo actual y aplica los pendientes por fecha; en el mes actual empieza hoy y mueve los vencidos a hoy para no reescribir el pasado. Los días negativos se tiñen y el mínimo se avisa en el cierre y se marca en el calendario. Con varias divisas se muestra una cada vez con un selector; nunca se convierten importes. Se reutiliza `Calendar` con `dayBadges` y se le añade el mes controlado.

### Desglose plegable en caja hundida

El cierre y el punto más bajo quedan siempre visibles; saldo, cobros y pagos viven en una caja hundida plegable. Cerrada ocupa una fila y el panel no se alarga. En meses pasados el cierre se sustituye por el resultado real y el desglose muestra ingresos y gastos, sin alta de partidas.

## Risks / Trade-offs

- **Saldo de cuentas no incluidas** → el cálculo usa solo cuentas activas con `includeInTotal`; se explica en la interfaz que las cuentas excluidas no suman. Es coherente con el resumen.
- **Partidas de meses futuros** → el saldo arrastra los pendientes de los meses intermedios; si se añade una partida a un mes anterior al seleccionado, el resultado cambia en cuanto se recalcula.
- **Importe real distinto** → la partida se marca con el importe previsto; si el recibo real difiere, se edita la partida antes de marcar o el movimiento después. Queda documentado.
- **Duplicados** → el identificador determinista y `put` por id hacen idempotente el marcado entre pestañas o dispositivos.
- **Borrado del movimiento** → si se elimina el movimiento vinculado, la partida se reabre; es el comportamiento esperado y evita estados pagados sin movimiento.
- **Sincronización** → la nueva tabla requiere aplicar la migración SQL; sin ella, la sincronización falla de forma visible como cualquier tabla pendiente.
- **Rendimiento** → el cálculo de caja recorre como máximo los meses entre el actual y el seleccionado (doce futuros); el selector memoiza el resultado.

## Migration Plan

- Dexie v9 crea `plannedMovements` sin tocar los datos anteriores.
- Supabase: aplicar `20261130130000_planned_movements.sql` antes de desplegar la app que sincroniza la tabla.
- Rollback: la tabla local y la remota son aditivas; se puede dejar de leer la entidad sin borrar datos. Los movimientos creados al marcar siguen siendo movimientos normales.

## Open Questions

Ninguna que cambie el alcance, el enfoque o el desglose de tareas.
