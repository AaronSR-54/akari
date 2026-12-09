# Spec Delta

## ADDED Requirements

### Requirement: Planificador mensual de dinero

La aplicación SHALL ofrecer la planificación como una pestaña dentro de Pagos, en la ruta `/pagos/planificacion`, que muestre el plan de un mes seleccionable mediante `?mes=YYYY-MM`, con navegación al mes anterior, al siguiente y al actual. El mes por defecto SHALL ser el actual y el rango navegable SHALL ir desde el primer mes con datos —partidas, movimientos vinculados o creación de una recurrencia— hasta doce meses después del mes actual. La navegación principal MUST mantener cuatro destinos y SHALL marcar «Pagos» como activo en esta vista.

#### Scenario: Mes actual por defecto

- **WHEN** la persona abre `/pagos/planificacion` sin parámetro de mes
- **THEN** ve el mes actual seleccionado y su fecha en el título de la pantalla
- **AND** la URL no necesita cambios para mostrar ese contenido

#### Scenario: Navegación entre meses

- **WHEN** la persona pulsa el mes anterior o el mes siguiente
- **THEN** la URL pasa a `?mes=YYYY-MM` con el mes elegido y la pantalla actualiza sus partidas, totales y dinero disponible
- **AND** desde un mes distinto al actual aparece una acción para volver al mes actual

#### Scenario: Enlace directo a un mes

- **WHEN** se abre `/pagos/planificacion?mes=2026-12`
- **THEN** la aplicación carga directamente ese mes con su plan, su resumen y la pestaña «Planificación» seleccionada

#### Scenario: Mes fuera del rango

- **WHEN** el parámetro de mes no tiene el formato `YYYY-MM` o queda fuera del rango navegable
- **THEN** la pantalla cae al mes actual sin mostrar un error de página
- **AND** el resto de la navegación sigue disponible

#### Scenario: Acceso desde Pagos y el resumen

- **WHEN** la persona consulta `/pagos` o el resumen
- **THEN** encuentra la pestaña o el enlace a la planificación con el mes actual
- **AND** al abrirlo puede volver a la pantalla de origen sin perder el contexto de la cuenta o del pago

#### Scenario: Sin datos

- **WHEN** no hay partidas previstas, recurrencias ni planes activos
- **THEN** el planificador muestra un estado vacío explicativo con una acción para añadir una partida y otra para crear un pago en `/pagos`

#### Scenario: Plan agrupado por día

- **WHEN** el mes tiene apuntes en varios días
- **THEN** el plan se organiza en secciones por día, como los meses de Pagos, con el recuento de apuntes y el neto por divisa en la cabecera
- **AND** la sección del día actual se identifica como «Hoy» y las filas no repiten la fecha

### Requirement: Partidas previstas manuales

La aplicación SHALL permitir crear, editar y eliminar partidas previstas de gasto o ingreso con concepto, importe, fecha, cuenta, categoría y nota opcional. La divisa SHALL ser la de la cuenta y el importe MUST ser positivo. Una partida pagada MUST desmarcarse antes de poder eliminarse.

#### Scenario: Alta de una partida

- **WHEN** la persona pulsa «Añadir partida» y guarda un gasto o ingreso con concepto, importe, fecha y cuenta válidos
- **THEN** la partida aparece en el planificador en su mes y cuenta
- **AND** no se crea ningún movimiento hasta que se marca como cobrada o pagada

#### Scenario: Validación de la partida

- **WHEN** faltan concepto, importe, fecha o cuenta, o el importe no es positivo
- **THEN** se muestra un error en texto y la partida no se guarda

#### Scenario: Edición de una partida pendiente

- **WHEN** la persona edita una partida pendiente y guarda cambios válidos
- **THEN** el plan del mes refleja el nuevo concepto, importe, fecha o cuenta
- **AND** los totales y el dinero disponible se recalculan

#### Scenario: Eliminación de una partida pendiente

- **WHEN** la persona elimina una partida pendiente y confirma
- **THEN** la partida desaparece del planificador y de los totales
- **AND** no se borra ningún movimiento porque todavía no existía

#### Scenario: Eliminación de una partida pagada

- **WHEN** la persona intenta eliminar una partida que ya tiene movimiento
- **THEN** la acción se rechaza con un mensaje que pide desmarcarla primero

#### Scenario: Varias partidas con el mismo concepto

- **WHEN** la persona crea dos partidas con el mismo concepto y fechas distintas
- **THEN** ambas se conservan como partidas independientes
- **AND** marcarlas o editarlas afecta solo a la partida elegida

### Requirement: Plan del mes combinado

El planificador SHALL reunir las partidas previstas manuales con las recurrencias activas y las cuotas no completadas que vencen en el mes seleccionado. Cada partida SHALL mostrar su concepto, cuenta, fecha, importe, divisa y estado, y MUST NOT duplicarse cuando una misma entidad tenga partida manual y pago programado.

#### Scenario: Partidas y pagos programados juntos

- **WHEN** la persona abre un mes con una partida manual y una cuota programada
- **THEN** ambas aparecen en el mismo plan ordenadas por fecha
- **AND** cada una conserva su cuenta, importe y estado

#### Scenario: Sin partidas en el mes

- **WHEN** el mes seleccionado no tiene partidas ni pagos programados
- **THEN** el planificador muestra un estado vacío para ese mes sin inventar importes

#### Scenario: Recurrencia pausada

- **WHEN** una recurrencia está pausada
- **THEN** el planificador no muestra ocurrencias suyas en meses pasados ni futuros
- **AND** las partidas manuales y los movimientos que ya tenía registrados siguen visibles

### Requirement: Previsión de gastos e ingresos

Para el mes seleccionado, el planificador SHALL mostrar por divisa el total de gastos previstos, el total de ingresos previstos y su neto, calculados a partir de las partidas manuales, las ocurrencias de recurrencias activas y las cuotas no completadas. MUST NOT convertir entre divisas ni sumar los ingresos con los gastos en una sola cifra.

#### Scenario: Previsión del mes siguiente

- **WHEN** la persona abre el planificador en el mes actual
- **THEN** una tarjeta en la columna izquierda resume los gastos, los ingresos y el neto previstos para el mes siguiente
- **AND** al seleccionar ese mes, la cabecera muestra los mismos importes como previsión del mes elegido

#### Scenario: Ingresos separados de los gastos

- **WHEN** una partida de ingreso o una recurrencia de ingreso vence en el mes seleccionado
- **THEN** su importe aparece en el total de ingresos y no en el de gastos
- **AND** el neto se calcula restando los gastos a los ingresos de esa divisa

#### Scenario: Varias ocurrencias en el mismo mes

- **WHEN** una recurrencia semanal tiene cuatro ocurrencias en el mes
- **THEN** las cuatro cuentan para el total del mes con su importe
- **AND** no se usa el equivalente mensual de la recurrencia

#### Scenario: Varias divisas

- **WHEN** hay partidas o pagos previstos en euros y en otra divisa
- **THEN** cada divisa muestra sus propios gastos, ingresos y neto
- **AND** no se ofrece un total convertido entre divisas

### Requirement: Dinero disponible y faltante

Para el mes actual y los meses futuros, el planificador SHALL mostrar por divisa el saldo disponible de las cuentas incluidas, los cobros pendientes, los pagos pendientes y el resultado de sumar el saldo y los cobros y restar los pagos. Cuando el resultado sea negativo SHALL mostrarlo como «Te falta» con el importe en positivo; cuando sea positivo, como «Te quedan». SHALL indicar además los ingresos ya registrados en el mes, que forman parte del saldo y MUST NOT sumarse dos veces. MUST NOT convertir divisas.

#### Scenario: Dinero suficiente

- **WHEN** el saldo disponible más los cobros pendientes cubre los pagos pendientes del mes
- **THEN** la cabecera muestra «Te quedan» con el importe restante
- **AND** desglosa el saldo, los cobros y los pagos que lo componen

#### Scenario: Dinero insuficiente

- **WHEN** los pagos pendientes superan el saldo disponible más los cobros pendientes
- **THEN** la cabecera muestra «Te falta» con el importe que falta
- **AND** el desglose identifica el saldo, los cobros y los pagos pendientes

#### Scenario: Pagos ya realizados

- **WHEN** una partida o un pago ya está marcado como pagado
- **THEN** no se vuelve a restar del dinero pendiente
- **AND** su importe ya está reflejado en el saldo disponible

#### Scenario: Mes pasado

- **WHEN** la persona selecciona un mes anterior
- **THEN** la cabecera muestra el resultado real del mes —ingresos menos gastos— en lugar de «Te falta» o «Te quedan»

#### Scenario: Varias divisas en la caja

- **WHEN** hay cuentas o partidas en varias divisas
- **THEN** cada divisa muestra su propio saldo, cobros, pagos y resultado
- **AND** no se ofrece un total convertido

### Requirement: Calendario de caja y punto más bajo

Para el mes actual y los meses futuros, la planificación SHALL mostrar un calendario de caja por divisa con el saldo al cerrar cada día, teñir los días con saldo negativo y señalar el punto más bajo del mes. La serie SHALL partir del saldo actual, aplicar los apuntes pendientes por fecha y mover los vencidos a hoy; MUST NOT reescribir el pasado. Con varias divisas SHALL mostrar una a la vez mediante un selector y MUST NOT convertir importes.

#### Scenario: Mes con un hueco antes de un cobro

- **WHEN** los pagos pendientes dejan el saldo negativo antes de un cobro posterior
- **THEN** los días afectados aparecen teñidos como saldo negativo
- **AND** la cabecera avisa del punto más bajo con su fecha e importe
- **AND** el calendario marca el día del mínimo

#### Scenario: Mes sin saldo negativo

- **WHEN** ningún día de la serie queda por debajo de cero
- **THEN** no aparece el aviso de punto más bajo
- **AND** el calendario no tiñe días como negativos

#### Scenario: Vencido del mes

- **WHEN** una partida o pago pendiente tiene fecha anterior a hoy
- **THEN** cuenta en la serie desde hoy, sin modificar los días ya pasados

#### Scenario: Detalle de un día

- **WHEN** la persona selecciona un día con apuntes
- **THEN** el panel muestra sus conceptos, importes y el saldo al cerrar el día

### Requirement: Desglose de caja plegable

La planificación SHALL mostrar el cierre previsto y, si existe, el punto más bajo siempre visibles, y SHALL ofrecer el desglose de saldo, cobros y pagos pendientes en una caja hundida plegable. En meses pasados SHALL mostrar el resultado real y el desglose de ingresos y gastos. MUST NOT convertir divisas.

#### Scenario: Desglose cerrado

- **WHEN** la persona abre la planificación
- **THEN** ve el cierre y el aviso del punto más bajo
- **AND** el desglose está plegado en una fila «Desglose de la caja»

#### Scenario: Desglose abierto

- **WHEN** la persona pulsa «Desglose de la caja»
- **THEN** aparecen el saldo de hoy, los cobros y los pagos pendientes
- **AND** puede volver a plegarlo

#### Scenario: Mes pasado

- **WHEN** la persona selecciona un mes anterior
- **THEN** el cierre se sustituye por el resultado real y el desglose muestra ingresos y gastos
- **AND** no se ofrece añadir partidas a ese mes

### Requirement: Historial de meses anteriores

Al seleccionar un mes anterior al actual, el planificador SHALL mostrar las partidas manuales, los movimientos vinculados a recurrencias o planes cuya ocurrencia caiga en ese mes y las cuotas ya pagadas. La siguiente ocurrencia pendiente de cada recurrencia o plan SHALL aparecer como vencida si su fecha cae en ese mes. MUST NOT inventar ocurrencias no registradas ni pagos de periodos en pausa.

#### Scenario: Mes pasado con pagos registrados

- **WHEN** la persona selecciona un mes anterior
- **THEN** ve las partidas y pagos ya registrados de ese mes con su concepto, cuenta, importe y divisa
- **AND** cada pago indica que está pagado; los que tienen movimiento vinculado permiten abrirlo y el resto abre el detalle de su recurrencia o plan

#### Scenario: Partida prevista pasada

- **WHEN** una partida manual de un mes anterior no se marcó
- **THEN** aparece como vencida y permite marcarla como cobrada o pagada
- **AND** al marcarla conserva su mes de previsión y enlaza al movimiento registrado

#### Scenario: Pago pendiente antiguo

- **WHEN** la siguiente ocurrencia pendiente de una recurrencia o de una cuota tiene fecha en el mes seleccionado y ya pasó
- **THEN** aparece con el estado «Vencido»
- **AND** ofrece la acción de marcarla como pagada

#### Scenario: Recurrencia pausada en el historial

- **WHEN** una recurrencia está pausada
- **THEN** sus movimientos ya registrados siguen visibles en su mes
- **AND** no se proyectan ocurrencias en periodos en pausa

### Requirement: Marcado y desmarcado de partidas

La aplicación SHALL permitir marcar una partida prevista como cobrada o pagada, creando un movimiento real en su cuenta con la fecha del marcado y vinculándolo a la partida. SHALL permitir desmarcarla, eliminando ese movimiento y devolviéndola a pendiente. El marcado MUST ser idempotente y MUST NOT crear movimientos duplicados.

#### Scenario: Marcar una partida de gasto

- **WHEN** la persona marca como pagada una partida de gasto
- **THEN** se registra un movimiento de gasto con el concepto, importe, categoría y cuenta de la partida, fechado el día del marcado
- **AND** la partida sigue visible en su mes como pagada y enlaza al movimiento

#### Scenario: Marcar una partida de ingreso

- **WHEN** la persona marca como cobrada una partida de ingreso
- **THEN** se registra un movimiento de ingreso con la fecha real del marcado
- **AND** la partida deja de contar como cobro pendiente en el dinero disponible

#### Scenario: Desmarcar una partida

- **WHEN** la persona desmarca una partida previamente marcada
- **THEN** se elimina el movimiento vinculado y la partida vuelve a pendiente
- **AND** los totales y el dinero disponible se recalculan

#### Scenario: Marcado repetido

- **WHEN** la persona marca dos veces la misma partida o la registra desde otra pestaña
- **THEN** el movimiento resultante es único
- **AND** la pantalla confirma el pago sin mostrar un error de duplicado

#### Scenario: Recurrencias y cuotas

- **WHEN** la persona marca la siguiente ocurrencia de una recurrencia o la siguiente cuota de un plan
- **THEN** se crea el movimiento vinculado y avanza la próxima fecha o cuota
- **AND** las ocurrencias posteriores no ofrecen la acción

### Requirement: Vínculo con el movimiento registrado

Cada partida pagada en el planificador SHALL indicar su estado pagado y SHALL enlazar al movimiento que la registró mediante `/movimientos?movimiento=<id>`. El listado de movimientos SHALL abrir el detalle de ese movimiento al recibir el parámetro y SHALL mantener su estado normal si el identificador no existe.

#### Scenario: Abrir el movimiento vinculado

- **WHEN** la persona pulsa una partida marcada como pagada
- **THEN** se abre `/movimientos?movimiento=<id>` con el detalle de ese movimiento
- **AND** al cerrarlo vuelve al listado de movimientos con sus filtros

#### Scenario: Movimiento inexistente

- **WHEN** se abre `/movimientos?movimiento=<id>` con un identificador que no existe
- **THEN** el listado de movimientos se muestra con normalidad y sin un diálogo vacío

#### Scenario: Movimiento con filtro de cuenta

- **WHEN** el enlace del planificador se combina con un filtro de cuenta
- **THEN** el listado conserva el filtro y abre el detalle del movimiento indicado
