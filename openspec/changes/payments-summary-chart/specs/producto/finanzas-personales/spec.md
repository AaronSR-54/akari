# Spec Delta

## MODIFIED Requirements

### Requirement: Detalle de un pago a plazos

La aplicación SHALL ofrecer una página de detalle para cada plan en `/cuotas/<id>` con estado, progreso, importes pagado y pendiente, próxima cuota, calendario de pagos con vistas de calendario y lista paginada, la acción de cambiar la fecha base, la acción de registrar la siguiente cuota mientras quede pendiente —con confirmación previa de importe y fecha— y un botón «Editar» que abre la modal del plan, donde viven los cambios, la finalización y el borrado con confirmación escrita. SHALL enlazar con la cuenta del plan y mostrar un estado informativo si el plan no existe o ya está completado.

#### Scenario: Progreso y próxima cuota

- **WHEN** se abre el detalle de un plan activo
- **THEN** se ve su estado, la barra de progreso «x de y», el importe pagado y el pendiente
- **AND** la tarjeta de progreso no repite el nombre del plan, que ya es el título de la página
- **AND** el número de cuotas aparece en la barra y no se repite en cada bloque
- **AND** se muestra el importe y la fecha de la próxima cuota sin volver a numerarla

#### Scenario: Calendario de cuotas

- **WHEN** el plan tiene cuotas programadas
- **THEN** el detalle lista cada cuota con su número, fecha e importe
- **AND** cada cuota se marca como Pagada, Vencida o Pendiente según su estado

#### Scenario: Calendario de pagos

- **WHEN** el plan tiene cuotas programadas
- **THEN** el detalle permite alternar entre el calendario y una lista paginada que empieza por las pendientes
- **AND** las cuotas pagadas se marcan con fondo verde en el calendario y las vencidas con el tono de aviso
- **AND** cada día con cuota muestra su importe dentro del día

#### Scenario: Cambiar la fecha base

- **WHEN** la persona cambia la primera cuota desde el calendario de pagos
- **THEN** se recalcula el calendario completo con la nueva fecha
- **AND** el progreso, las cuotas pagadas y su importe se mantienen

#### Scenario: Cabecera con una sola acción

- **WHEN** la persona abre el detalle de un plan activo
- **THEN** la cabecera ofrece «Editar» y no muestra botones sueltos de finalizar o eliminar
- **AND** «Finalizar plan» y «Eliminar plan» se encuentran dentro de la modal de edición
- **AND** un plan finalizado añade «Reactivar» en la cabecera

#### Scenario: Registro desde el detalle

- **WHEN** la persona consulta el detalle de un plan con cuotas pendientes
- **THEN** el bloque de la próxima cuota ofrece «Registrar cuota»
- **AND** al pulsarlo se abre una confirmación con el importe y la fecha de esa cuota antes de registrar nada
- **AND** la confirmación permite fechar el movimiento hoy (por defecto) o en la fecha de vencimiento de la cuota
- **AND** al confirmar se registra la siguiente cuota con la fecha elegida, avanza el progreso y se actualizan el calendario y la próxima cuota
- **AND** el registro automático sigue creando los movimientos de las fechas vencidas sin duplicar los ya registrados

#### Scenario: Plan finalizado

- **WHEN** el plan está marcado como finalizado
- **THEN** el detalle muestra un aviso de plan finalizado y el estado Finalizado
- **AND** no ofrece registrar cuotas ni muestra una próxima cuota
- **AND** conserva el progreso, las cuotas pagadas y su historial en el calendario para consultarlos

#### Scenario: Enlace a la cuenta

- **WHEN** el plan pertenece a una cuenta existente
- **THEN** el detalle muestra un enlace a `/cuentas/<id>` con el nombre de la cuenta

#### Scenario: Plan inexistente

- **WHEN** se abre un detalle con un identificador que no existe
- **THEN** se muestra un estado informativo con la acción de volver al resumen
- **AND** no se inventan importes ni cuotas

### Requirement: Detalle de una recurrencia

La aplicación SHALL ofrecer una página `/recurrentes/<id>` con el concepto, tipo, importe, cuenta, categoría, frecuencia, próxima fecha, fecha de fin y estado de la recurrencia, compuesta con la misma estructura que el detalle de un plan de cuotas, y SHALL concentrar allí las acciones de registrar el siguiente pago —con confirmación previa de importe y fecha—, editar, pausar o reanudar y finalizar, además del calendario de pagos.

#### Scenario: Ver el detalle

- **WHEN** la persona abre una recurrencia existente
- **THEN** ve sus datos, su estado (activa o pausada), su próximo pago y un enlace a su cuenta
- **AND** las acciones de registrar el pago, editar, pausar o reanudar y finalizar están disponibles en la página
- **AND** el calendario de pagos muestra los pagos realizados y los próximos

#### Scenario: Registrar el pago desde el detalle

- **WHEN** la persona pulsa «Registrar pago» en una recurrencia activa
- **THEN** se abre una confirmación con el importe y la fecha de la siguiente ocurrencia antes de registrar nada
- **AND** la confirmación permite fechar el movimiento hoy (por defecto) o en la fecha prevista de la ocurrencia
- **AND** al confirmar se registra la ocurrencia con la fecha elegida, importe, concepto y categoría
- **AND** la próxima fecha avanza según la frecuencia y se actualizan el calendario y los totales
- **AND** una recurrencia pausada no ofrece registrar el pago

#### Scenario: Editar desde el detalle

- **WHEN** la persona pulsa «Editar» en el detalle y guarda
- **THEN** la modal se cierra y el detalle muestra los valores nuevos
- **AND** `/pagos`, el resumen y los próximos pagos usan el importe y la fecha actualizados

#### Scenario: Recurrencia inexistente

- **WHEN** se abre un detalle con un identificador que no existe
- **THEN** se muestra un estado informativo con la acción de volver a `/pagos`
- **AND** no se inventan importes ni fechas

### Requirement: Recuperación de atrasos sin duplicados

Si hay varias ocurrencias pendientes, la aplicación SHALL registrarlas todas en orden y con su fecha real. MUST NOT crear movimientos duplicados al repetir la comprobación, reabrir la app o registrar el mismo pago desde el detalle.

#### Scenario: Varios periodos sin abrir la app

- **WHEN** una recurrencia mensual lleva tres meses sin registrarse y la persona vuelve a abrir la app
- **THEN** se crean tres movimientos, uno por cada fecha de vencimiento, y la próxima fecha queda en el futuro

#### Scenario: Varias cuotas atrasadas

- **WHEN** un plan tiene dos cuotas vencidas sin registrar
- **THEN** se crean los dos movimientos con su número e importe correspondientes
- **AND** el progreso avanza dos cuotas

#### Scenario: Repetición sin cambios

- **WHEN** la comprobación automática se ejecuta otra vez sin que haya nuevas fechas vencidas
- **THEN** no se crea ningún movimiento adicional

#### Scenario: Pago manual y automático

- **WHEN** una persona registra desde el detalle el mismo pago que iba a registrar el proceso automático
- **THEN** el movimiento resultante es único y la próxima fecha avanza una sola vez
