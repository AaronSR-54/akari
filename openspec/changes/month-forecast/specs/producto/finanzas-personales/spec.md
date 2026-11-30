# Spec Delta

## ADDED Requirements

### Requirement: Planificador mensual de pagos

La aplicación SHALL ofrecer una ruta `/planificador` independiente de `/pagos` que muestre los pagos de un mes seleccionable mediante `?mes=YYYY-MM`, con navegación al mes anterior, al siguiente y al actual. El mes por defecto SHALL ser el actual y el rango navegable SHALL ir desde el primer mes con datos hasta doce meses después del mes actual.

#### Scenario: Mes actual por defecto

- **WHEN** la persona abre `/planificador` sin parámetro de mes
- **THEN** ve el mes actual seleccionado y su fecha en el título de la pantalla
- **AND** la URL no necesita cambios para mostrar ese contenido

#### Scenario: Navegación entre meses

- **WHEN** la persona pulsa el mes anterior o el mes siguiente
- **THEN** la URL pasa a `?mes=YYYY-MM` con el mes elegido y la pantalla actualiza sus pagos y totales
- **AND** desde un mes distinto al actual aparece una acción para volver al mes actual

#### Scenario: Enlace directo a un mes

- **WHEN** se abre `/planificador?mes=2026-12`
- **THEN** la aplicación carga directamente ese mes con su previsión, su listado y el título de página del planificador

#### Scenario: Mes fuera del rango

- **WHEN** el parámetro de mes no tiene el formato `YYYY-MM` o queda fuera del rango navegable
- **THEN** la pantalla cae al mes actual sin mostrar un error de página
- **AND** el resto de la navegación sigue disponible

#### Scenario: Acceso desde Pagos y el resumen

- **WHEN** la persona consulta `/pagos` o el resumen
- **THEN** encuentra un enlace al planificador con el mes actual
- **AND** al abrirlo puede volver a la pantalla de origen sin perder el contexto de la cuenta o del pago

#### Scenario: Sin pagos

- **WHEN** no hay recurrencias ni planes activos
- **THEN** el planificador muestra un estado vacío explicativo con una acción para crear un pago en `/pagos`

### Requirement: Previsión de gastos e ingresos

Para el mes seleccionado, el planificador SHALL mostrar por divisa el total de gastos previstos, el total de ingresos previstos y su neto, calculados a partir de las ocurrencias de recurrencias activas y de las cuotas no completadas. MUST NOT convertir entre divisas ni sumar los ingresos con los gastos en una sola cifra.

#### Scenario: Previsión del mes siguiente

- **WHEN** la persona abre el planificador en el mes actual
- **THEN** una tarjeta destacada resume los gastos, los ingresos y el neto previstos para el mes siguiente
- **AND** al seleccionar ese mes, la cabecera muestra los mismos importes como previsión del mes elegido

#### Scenario: Ingresos separados de los gastos

- **WHEN** una recurrencia de ingreso vence en el mes seleccionado
- **THEN** su importe aparece en el total de ingresos y no en el de gastos
- **AND** el neto se calcula restando los gastos a los ingresos de esa divisa

#### Scenario: Varias ocurrencias en el mismo mes

- **WHEN** una recurrencia semanal tiene cuatro ocurrencias en el mes
- **THEN** las cuatro cuentan para el total del mes con su importe
- **AND** no se usa el equivalente mensual de la recurrencia

#### Scenario: Varias divisas

- **WHEN** hay pagos previstos en euros y en otra divisa
- **THEN** cada divisa muestra sus propios gastos, ingresos y neto
- **AND** no se ofrece un total convertido entre divisas

### Requirement: Historial de meses anteriores

Al seleccionar un mes anterior al actual, el planificador SHALL mostrar los movimientos vinculados a recurrencias o a planes cuya fecha de ocurrencia caiga en ese mes, y SHALL mostrar como vencida la siguiente ocurrencia pendiente de cada entidad si su fecha cae en ese mes. MUST NOT inventar ocurrencias no registradas ni pagos de periodos en pausa.

#### Scenario: Mes pasado con pagos registrados

- **WHEN** la persona selecciona un mes anterior
- **THEN** ve los pagos ya registrados de ese mes con su concepto, cuenta, importe y divisa
- **AND** cada pago indica que está pagado; los que tienen movimiento vinculado permiten abrirlo y el resto abre el detalle de su recurrencia o plan

#### Scenario: Pago pendiente antiguo

- **WHEN** la siguiente ocurrencia pendiente de una recurrencia o de una cuota tiene fecha en el mes seleccionado y ya pasó
- **THEN** aparece con el estado «Vencido»
- **AND** ofrece la acción de marcarla como pagada

#### Scenario: Mes anterior sin registros

- **WHEN** el mes seleccionado no tiene movimientos vinculados ni ocurrencias pendientes
- **THEN** el planificador muestra un estado vacío para ese mes sin inventar importes

#### Scenario: Recurrencia pausada

- **WHEN** una recurrencia está pausada
- **THEN** el planificador no muestra ocurrencias suyas en meses pasados ni futuros
- **AND** los movimientos que ya tenía registrados siguen visibles en su mes

### Requirement: Marcado de pagos previstos

La ocurrencia pendiente más antigua de cada recurrencia o plan SHALL poder marcarse como pagada desde el planificador. Al marcarla, la aplicación SHALL registrar un movimiento en su cuenta y avanzar la próxima fecha o cuota. Las ocurrencias posteriores MUST NOT ofrecer la acción y MUST NOT marcarse recurrencias pausadas, planes finalizados o completados ni pagos de cuentas archivadas.

#### Scenario: Marcar una recurrencia

- **WHEN** la persona marca como pagada la siguiente ocurrencia de una recurrencia de gasto
- **THEN** se registra un movimiento de gasto con el importe, concepto, categoría y cuenta de la recurrencia, fechado el día del marcado
- **AND** la próxima fecha de la recurrencia avanza según su frecuencia

#### Scenario: Pago anticipado

- **WHEN** la persona marca como pagada desde el planificador una ocurrencia de un mes futuro
- **THEN** la ocurrencia sigue visible en su mes de previsión como pagada
- **AND** enlaza al movimiento registrado con la fecha real del marcado

#### Scenario: Marcar una cuota

- **WHEN** la persona marca como pagada la siguiente cuota de un plan
- **THEN** se registra el movimiento de esa cuota con su importe e identificador de cuota
- **AND** el progreso del plan avanza una cuota

#### Scenario: Ocurrencias posteriores

- **WHEN** una entidad tiene varias ocurrencias previstas en el mes o en meses siguientes
- **THEN** solo la más antigua pendiente muestra la acción de marcar como pagada
- **AND** las posteriores se muestran como pendientes sin acción

#### Scenario: Entidades excluidas

- **WHEN** una recurrencia está pausada, un plan está finalizado o completado, o la cuenta está archivada
- **THEN** sus ocurrencias no ofrecen la acción de marcar como pagada

#### Scenario: Marcado repetido

- **WHEN** la persona marca dos veces la misma ocurrencia o la registra desde otra pestaña
- **THEN** el movimiento resultante es único y la próxima fecha avanza una sola vez
- **AND** la pantalla confirma el pago sin mostrar un error de duplicado

### Requirement: Vínculo con el movimiento registrado

Cada ocurrencia pagada en el planificador SHALL indicar su estado pagado y, cuando exista un movimiento vinculado, SHALL enlazar a él mediante `/movimientos?movimiento=<id>`. El listado de movimientos SHALL abrir el detalle de ese movimiento al recibir el parámetro y SHALL mantener su estado normal si el identificador no existe.

#### Scenario: Abrir el movimiento vinculado

- **WHEN** la persona pulsa un pago marcado como pagado en el planificador
- **THEN** se abre `/movimientos?movimiento=<id>` con el detalle de ese movimiento
- **AND** al cerrarlo vuelve al listado de movimientos con sus filtros

#### Scenario: Movimiento inexistente

- **WHEN** se abre `/movimientos?movimiento=<id>` con un identificador que no existe
- **THEN** el listado de movimientos se muestra con normalidad y sin un diálogo vacío

#### Scenario: Movimiento con filtro de cuenta

- **WHEN** el enlace del planificador se combina con un filtro de cuenta
- **THEN** el listado conserva el filtro y abre el detalle del movimiento indicado
