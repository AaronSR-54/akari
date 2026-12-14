# Spec Delta

## MODIFIED Requirements

### Requirement: Detalle de movimiento

La aplicación SHALL abrir el detalle de un movimiento en `/movimientos/<id>` con el importe con signo como única cifra de cabecera, sin subtítulo. En escritorio, la columna izquierda SHALL permanecer fija con el calendario del mes y la acción Editar en su cabecera; la columna derecha SHALL hacer scroll propio. La tarjeta derecha SHALL empezar con el ancla de saldo antes → movimiento → saldo después en `accent/soft`, seguida de un selector con Resumen, Historial y Ese día (esta última solo si hay otros movimientos de la cuenta ese día).

Resumen SHALL contener la identidad en bloques (cuenta, fecha y categoría, sin tipo ni título), las métricas de la categoría en el mes, el presupuesto cuando exista y el reparto del mes por categorías. Historial SHALL mostrar los pagos de la recurrencia o las cuotas del plan con enlace al elemento cuando el movimiento esté vinculado; si no, SHALL mostrar los últimos movimientos de su categoría. Eliminar SHALL vivir en la modal de edición y, al confirmar, SHALL volver al listado ofreciendo deshacer.

#### Scenario: Acceso desde una lista

- **WHEN** se selecciona un movimiento en un listado
- **THEN** se navega a `/movimientos/<id>` y el listado conserva su estado al volver

#### Scenario: Cabecera e identidad

- **WHEN** se consulta el detalle
- **THEN** la cabecera muestra solo el importe con signo
- **AND** la identidad aparece dentro de Resumen con cuenta, fecha y categoría en bloques hundidos, sin el bloque Tipo
- **AND** la cuenta lleva el icono de su banco y enlaza a ella

#### Scenario: Resumen del mes

- **WHEN** el movimiento es un gasto
- **THEN** Resumen muestra el gasto de su categoría en el mes, su porcentaje sobre el gasto total y el presupuesto de la categoría cuando exista
- **AND** muestra el reparto del mes por categorías con importe, porcentaje y color, sin listar una sola categoría
- **AND** si no hay presupuesto no se inventan cifras

#### Scenario: Historial vinculado

- **WHEN** el movimiento viene de una recurrencia o de un plan
- **THEN** Historial muestra sus pagos o cuotas con fecha completa, importe y el enlace «Ver recurrencia» o «Ver plan»
- **AND** no duplica el movimiento actual ni inventa ocurrencias

#### Scenario: Historial de la categoría

- **WHEN** el movimiento es suelto y su categoría tiene otros movimientos
- **THEN** Historial muestra los últimos movimientos de esa categoría
- **AND** sin otros movimientos muestra un estado informativo

#### Scenario: Ese día

- **WHEN** la cuenta tiene más movimientos en la misma fecha
- **THEN** la pestaña Ese día lista los demás con su importe y muestra el neto del día
- **AND** la pestaña no aparece cuando el movimiento es el único de esa fecha

#### Scenario: Calendario fijo y edición

- **WHEN** se consulta el detalle en escritorio
- **THEN** el importe y el calendario permanecen visibles mientras solo la columna derecha hace scroll
- **AND** Editar aparece en la cabecera del calendario y abre la modal del movimiento

#### Scenario: Eliminar desde Editar

- **WHEN** se pulsa Eliminar dentro de la modal de edición
- **THEN** el movimiento desaparece, se vuelve al listado y se ofrece deshacer
- **AND** el calendario y los totales se recalculan

#### Scenario: Datos completos

- **WHEN** se consulta Resumen
- **THEN** la nota del movimiento aparece cuando exista
- **AND** la identidad muestra cuenta, fecha y categoría sin el bloque Tipo

#### Scenario: Calendario del movimiento

- **WHEN** se consulta el detalle en escritorio
- **THEN** la columna izquierda mantiene el calendario con el día del movimiento seleccionado
- **AND** solo los movimientos vinculados a una recurrencia o a un plan marcan además los días con movimientos de la cuenta

#### Scenario: Saldo tras el movimiento

- **WHEN** se consulta un movimiento de una cuenta con otros movimientos del mismo día
- **THEN** el ancla calcula el saldo antes y después incluyendo los movimientos anteriores por fecha y, a igual fecha, por orden de creación
- **AND** el importe del propio movimiento queda entre ambos saldos

#### Scenario: Contexto del día

- **WHEN** la cuenta tiene más movimientos en la misma fecha
- **THEN** Ese día los lista con su importe y muestra el neto del día
- **AND** la pestaña no aparece cuando el movimiento es el único de esa fecha

#### Scenario: Contexto del mes

- **WHEN** el movimiento es un gasto
- **THEN** Resumen muestra el gasto de su categoría, su porcentaje sobre el gasto total del mes y el reparto por categorías
- **AND** si existe presupuesto de la categoría y es el mes en curso, muestra su medidor y lo que queda

#### Scenario: Vínculos del movimiento

- **WHEN** el movimiento está enlazado a una recurrencia o a un plan
- **THEN** Historial muestra sus pagos o cuotas y enlaza con «Ver recurrencia» o «Ver plan»

#### Scenario: Edición desde el detalle

- **WHEN** se pulsa Editar en la cabecera del calendario
- **THEN** se abre la modal de edición del movimiento sobre la página y, al guardar, el detalle muestra los datos actualizados y recalcula el saldo

#### Scenario: Cerrar la edición sin guardar

- **WHEN** se cierra la modal de edición con la ✕, con `Escape` o con un toque fuera
- **THEN** el movimiento conserva sus datos anteriores y la página sigue en el detalle

#### Scenario: Eliminación desde el detalle

- **WHEN** se pulsa Eliminar dentro de la modal de edición y se confirma
- **THEN** el movimiento desaparece de las listas, el saldo se recalcula, se ofrece deshacer y se vuelve al listado

#### Scenario: Movimiento desaparecido

- **WHEN** el movimiento deja de existir mientras su detalle está abierto
- **THEN** la página muestra un estado de movimiento no encontrado con enlace al listado

### Requirement: Detalle de una recurrencia

La aplicación SHALL ofrecer `/recurrentes/<id>` con el importe como única cifra de cabecera, sin subtítulo, y la misma estructura de columnas que el detalle de movimiento: calendario fijo a la izquierda con Editar en su cabecera y contenido con scroll a la derecha. El calendario SHALL ofrecer las vistas Calendario y Lista, con los próximos pagos y la fecha editable desde la modal de edición.

La tarjeta derecha SHALL abrir con el ancla del próximo pago —o del estado en pausa— y su acción Registrar pago/cobro, seguida de un selector con Resumen, Historial y Ese día (solo si hay otros pagos esa fecha). Resumen SHALL incluir la identidad en bloques (cuenta con icono, categoría y frecuencia), las métricas de la categoría en el mes, el presupuesto cuando exista y «En cifras» con coste anual, pagos registrados, pagado este año y media por pago. Historial SHALL mostrar los pagos registrados, su total y el acceso a la lista completa. Pausar/Reanudar y Finalizar SHALL vivir en la modal de edición; una recurrencia pausada no SHALL ofrecer registrar el pago.

#### Scenario: Ver el detalle

- **WHEN** la persona abre una recurrencia
- **THEN** ve su importe, el calendario de pagos y el ancla del próximo pago con su acción
- **AND** el calendario lista los próximos pagos y marca pagados, pendientes y vencidos

#### Scenario: Resumen

- **WHEN** la recurrencia está activa
- **THEN** Resumen muestra cuenta, categoría y frecuencia en bloques, las métricas del mes y «En cifras»
- **AND** si hay presupuesto muestra su medidor y si no, no inventa cifras

#### Scenario: Recurrencia pausada

- **WHEN** la recurrencia está pausada
- **THEN** el ancla muestra «En pausa» y no ofrece registrar
- **AND** el estado se muestra como «Pausada»

#### Scenario: Historial

- **WHEN** la recurrencia tiene pagos registrados
- **THEN** Historial muestra el total, el número de pagos y los últimos con su fecha e importe
- **AND** si no hay pagos muestra un estado informativo

#### Scenario: Ese día

- **WHEN** la próxima fecha coincide con otros pagos de la misma cuenta y divisa
- **THEN** Ese día los lista con concepto e importe y muestra el total
- **AND** el pago actual no se duplica y la pestaña no aparece si no hay otros

#### Scenario: Pausar, reanudar y finalizar desde Editar

- **WHEN** la persona abre Editar en una recurrencia
- **THEN** puede pausarla o reanudarla y finalizarla desde el pie de la modal
- **AND** finalizar pide confirmación, la retira de próximos pagos y conserva los movimientos registrados

#### Scenario: Cambiar la fecha

- **WHEN** la persona edita la recurrencia
- **THEN** puede cambiar la próxima fecha en la modal
- **AND** el calendario y los próximos pagos se recalculan sin mover los pagos ya realizados

#### Scenario: Registrar el pago desde el detalle

- **WHEN** la persona pulsa «Registrar pago» en una recurrencia activa
- **THEN** se abre una confirmación con el importe y la fecha de la siguiente ocurrencia
- **AND** permite fechar el movimiento hoy o en la fecha prevista
- **AND** al confirmar se registra la ocurrencia y avanza la próxima fecha según la frecuencia

#### Scenario: Editar desde el detalle

- **WHEN** la persona pulsa Editar, guarda y cierra la modal
- **THEN** el detalle muestra los valores nuevos y `/pagos`, el resumen y los próximos pagos usan el importe y la fecha actualizados

#### Scenario: Recurrencia inexistente

- **WHEN** se abre un detalle con un identificador que no existe
- **THEN** se muestra un estado informativo con la acción de volver a `/pagos`
- **AND** no se inventan importes ni fechas

## MODIFIED Requirements

### Requirement: Detalle de un pago a plazos

La aplicación SHALL ofrecer `/cuotas/<id>` con el importe total como cifra de cabecera y la misma estructura que los otros detalles: calendario fijo con Editar y contenido con scroll. La tarjeta SHALL abrir con el ancla de la próxima cuota, o el total pagado si está finalizado, seguida del progreso y un selector Resumen/Historial. Resumen SHALL mostrar la identidad en bloques; Historial, las cuotas pagadas con su importe. Editar SHALL abrir la modal del plan para ajustar la fecha, finalizarlo, reactivarlo o eliminarlo.

#### Scenario: Plan activo

- **WHEN** la persona abre un plan con cuotas pendientes
- **THEN** ve el importe total, el calendario y el ancla de la próxima cuota con Registrar cuota
- **AND** el progreso con barra, pagado y pendiente aparece justo debajo del ancla

#### Scenario: Resumen e identidad

- **WHEN** se consulta Resumen
- **THEN** cuenta, frecuencia, primera cuota y última cuota aparecen en bloques, con la cuenta enlazada y su icono
- **AND** no se repite un bloque de detalle económico

#### Scenario: Historial de cuotas

- **WHEN** hay cuotas pagadas
- **THEN** Historial las lista de la más reciente a la más antigua con fecha completa, cápsula «Cuota N» fija a la izquierda e importe
- **AND** muestra el total de cuotas pagadas y su importe

#### Scenario: Plan finalizado o completado

- **WHEN** el plan está finalizado o no le quedan cuotas
- **THEN** el ancla muestra el total pagado y la fecha de finalización o el estado completado
- **AND** el calendario conserva el historial y no ofrece registrar

#### Scenario: Editar y cambiar la fecha

- **WHEN** la persona pulsa Editar en la cabecera del calendario
- **THEN** se abre la modal del plan con su primera cuota editable
- **AND** el calendario y las cuotas se recalculan al guardar

#### Scenario: Reactivar

- **WHEN** un plan finalizado se reactiva
- **THEN** vuelve a aparecer en próximos pagos y se ofrece registrar la siguiente cuota

#### Scenario: Progreso y próxima cuota

- **WHEN** el plan tiene cuotas pendientes
- **THEN** el ancla muestra la próxima cuota con su importe, fecha y estado
- **AND** el progreso con la barra, lo pagado y lo pendiente aparece justo debajo del ancla

#### Scenario: Calendario de cuotas

- **WHEN** se consulta el detalle en escritorio
- **THEN** la columna izquierda mantiene visible el calendario con la cuota seleccionada
- **AND** los días pagados, pendientes y vencidos se distinguen por su marcador

#### Scenario: Calendario de pagos

- **WHEN** la persona alterna entre Calendario y Lista
- **THEN** la lista muestra los próximos pagos paginados y el calendario conserva los pagos realizados

#### Scenario: Cambiar la fecha base

- **WHEN** la persona cambia la primera cuota desde la modal del plan
- **THEN** el calendario y las cuotas se recalculan desde esa fecha
- **AND** el progreso y los pagos ya realizados se conservan

#### Scenario: Cabecera con una sola acción

- **WHEN** se consulta un plan activo
- **THEN** la cabecera muestra solo el importe total
- **AND** Editar vive en la cabecera del calendario y Registrar cuota en el ancla

#### Scenario: Registro desde el detalle

- **WHEN** la persona pulsa Registrar cuota
- **THEN** se abre una confirmación con el importe y la fecha de la cuota
- **AND** al confirmar se crea el movimiento y avanza el plan

#### Scenario: Plan finalizado

- **WHEN** el plan se finaliza desde Editar y se confirma
- **THEN** deja de aparecer en próximos pagos y avisos
- **AND** sus cuotas y movimientos se conservan y se ofrece Reactivar

#### Scenario: Enlace a la cuenta

- **WHEN** se consulta el detalle
- **THEN** la cuenta de la identidad lleva su icono y enlaza a `/cuentas/<id>`

#### Scenario: Plan inexistente

- **WHEN** se abre un plan con un identificador que no existe
- **THEN** se muestra un estado informativo con la acción de volver a `/pagos`
