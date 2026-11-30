# Design

## Context

`/pagos` concentra la gestión de recurrencias y planes: alta, detalle, pausa, filtros, calendario y una proyección de doce meses. Su lista se construye en la propia pantalla a partir de las entidades y de `recurrencePaymentEntries`/`planPaymentEntries`. Los movimientos ya se vinculan a una recurrencia con `recurrenceId` y a un plan con `installmentPlanId`; los registros automáticos y manuales usan identificadores deterministas (`paymentMovementId`). No existe un historial de ocurrencias no pagadas ni de periodos en pausa: `Recurrence` solo guarda `nextDate`, `createdAt` y el estado actual.

La nueva pantalla necesita leer ese mismo estado desde el dominio, navegar por meses y ejecutar el marcado sin duplicar la lógica de pagos. Ver `proposal.md` para la motivación.

## Goals / Non-Goals

**Goals:**

- Separar planificación (`/planificador`) de gestión (`/pagos`).
- Calcular en dominio, de forma pura y probada, el contenido de un mes y sus totales.
- Reutilizar los casos de uso de pago existentes y los identificadores deterministas.
- Mantener el estado del mes en la URL y ofrecer enlaces estables.
- Explicar el estado de cada ocurrencia y enlazar el movimiento cuando exista.

**Non-Goals:**

- No se añaden ocurrencias históricas sintéticas ni un registro de pausas.
- No se permite marcar una ocurrencia que no sea la siguiente pendiente de cada entidad.
- No se vincula un movimiento manual ya existente que no tenga relación con la entidad.
- No se convierten divisas ni se unifican totales entre divisas.
- No se añade un quinto destino a la navegación principal.

## Decisions

### Pantalla independiente con mes en la URL

Se crea `/planificador` como ruta propia, con el mes seleccionado en `?mes=YYYY-MM`. El valor por defecto es el mes actual; si el parámetro no es válido o queda fuera del rango navegable se cae al mes actual. Así el enlace directo, el botón atrás y la recarga conservan el contexto, y `/pagos` sigue siendo la pantalla de gestión.

*Alternativa descartada:* pestañas dentro de `/pagos`; mezclaría gestión y planificación en una pantalla ya densa y complicaría el estado del calendario y los filtros.

### Selector de dominio para el mes

Un selector puro recibe recurrencias, planes, movimientos, el mes y la fecha de hoy, y devuelve las filas ordenadas y los totales. Cada fila representa una ocurrencia con: entidad de origen, fecha, conceptos, cuenta, importe, divisa, tipo, estado (`paid`, `pending`, `overdue`), `movementId` cuando está pagada y si es la siguiente pendiente accionable.

Se calcula en `packages/domain` para probar los casos límite —semanales, anuales, cuotas con entrada y pago final, planes completados, cuentas archivadas— sin depender de React ni de IndexedDB.

*Alternativa descartada:* duplicar los cálculos en la pantalla, como hace hoy `/pagos`; sería más difícil de probar y de mantener coherente con el resto de la app.

### Vínculo por identificador determinista con respaldo por fecha

Para decidir si una ocurrencia está pagada se busca primero el movimiento con `paymentMovementId('recurrence', id, occurrenceDate)` o `paymentMovementId('installment', id, number)`. Si no aparece, se acepta un movimiento de la misma entidad con la fecha de la ocurrencia (`recurrenceId` + `date`, `installmentPlanId` + `date`). El identificador determinista ya es la convención de `payRecurrence`, `registerInstallment` y `registerDuePayments`, y el respaldo cubre movimientos creados por flujos antiguos o importados.

No se añade un campo nuevo al movimiento ni una tabla de ocurrencias: la relación actual basta y evita migración, sincronización y cambios SQL.

### Solo la siguiente ocurrencia es accionable

`payRecurrence` solo paga `recurrence.nextDate` y `registerInstallment` solo paga la siguiente cuota impaga. El planificador respeta esa semántica: muestra todas las ocurrencias proyectadas, pero solo la más antigua pendiente de cada entidad ofrece «Marcar pagado». Las posteriores son informativas.

*Alternativas descartadas:* permitir marcar cualquier ocurrencia futura (saltarse una cuota o un mes no tiene un significado claro y exigiría un nuevo caso de uso) y crear un caso de uso paralelo (duplicaría la validación de cuentas, miembros y progreso).

### Marcado con fecha real y movimiento vinculado

Al marcar una recurrencia se llama a `payRecurrence` con la fecha de hoy como fecha del movimiento; la ocurrencia conserva su fecha prevista y la próxima fecha avanza según la frecuencia. Al marcar una cuota se llama a `registerInstallment`, que usa la fecha de vencimiento, como ya hacen los avisos. El movimiento resultante queda vinculado por `recurrenceId` o `installmentPlanId`; los identificadores deterministas hacen que repetir el marcado o hacerlo en dos pestañas no duplique nada.

### Historial sin inventar ocurrencias

En meses pasados se muestran los movimientos vinculados cuya fecha cae en el mes. Además, si la siguiente ocurrencia pendiente de una entidad cae en ese mes, se muestra como vencida. No se proyecta hacia atrás desde `nextDate`: al reanudar una recurrencia la fecha salta a la siguiente ocurrencia futura y el modelo no conserva el hueco de la pausa, así que una proyección retrospectiva inventaría pagos. Las cuotas podrían reconstruirse desde `firstDueDate`, pero se aplica la misma regla para que el historial sea siempre verificable.

### Totales por divisa, sin conversión

La previsión separa gastos, ingresos y neto por divisa. No se suman divisas distintas ni se usa el «compromiso mensual» de `/pagos`, que es un equivalente mensual de las entidades activas: la previsión cuenta las ocurrencias reales del mes (una recurrencia semanal puede aparecer varias veces).

### Acceso sin tocar la navegación principal

El planificador se abre desde un enlace destacado en `/pagos` y desde el resumen. No se añade a `navItems`: la barra móvil calcula su geometría para cuatro destinos y un quinto exigiría rediseñarla fuera del alcance de este cambio.

### Deep link al movimiento

`/movimientos` acepta `?movimiento=<id>` además del filtro `?cuenta=`. Al cargar, abre el diálogo de detalle de ese movimiento; si no existe, la lista queda en su estado normal. Se prefiere a enlazar la cuenta porque lo que se quiere comprobar es el movimiento concreto que se acaba de asociar.

## Risks / Trade-offs

- **Huecos de historial con el registro automático desactivado** → el planificador muestra solo la siguiente ocurrencia pendiente de cada entidad; las anteriores ya pagadas aparecen como movimientos y las no pagadas no se inventan. Queda documentado como límite del modelo.
- **Movimientos manuales sin vínculo** → no se asocian automáticamente; el estado de la ocurrencia sigue pendiente hasta marcarla. Vincular movimientos existentes queda fuera de alcance.
- **Fecha del movimiento en pagos anticipados** → el movimiento se registra con la fecha real del marcado, no con el vencimiento; la fila mantiene la fecha prevista. Es coherente con los avisos y se explica en la interfaz.
- **Parámetro de mes manipulado o fuera de rango** → se valida el formato y se acota al rango navegable, cayendo al mes actual.
- **Rendimiento con muchas ocurrencias** → el selector acota la proyección a doce meses y a un máximo de ocurrencias por entidad, y la pantalla memoriza el resultado.
- **Duplicados entre pestañas o dispositivos** → los identificadores deterministas y el `put` por id hacen idempotente el registro; el marcado comprueba el movimiento vinculado antes de crear.
- **Sincronización** → no hay cambios de esquema ni SQL; el movimiento se sincroniza con las mismas reglas que uno creado desde los avisos.

## Migration Plan

- Cambio aditivo: ruta nueva, enlaces nuevos y deep link opcional. No hay migración de datos ni de esquema.
- Rollback: retirar la ruta y los enlaces; los movimientos creados siguen siendo movimientos normales.

## Open Questions

Ninguna que cambie el alcance, el enfoque o el desglose de tareas.
