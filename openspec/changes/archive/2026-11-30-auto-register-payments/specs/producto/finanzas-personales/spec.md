# Spec Delta

## ADDED Requirements

### Requirement: Registro automático de pagos periódicos

Con el registro automático activo, la aplicación SHALL convertir en movimientos las ocurrencias de recurrencias y las cuotas cuya fecha de vencimiento ya llegó, usando esa fecha real. SHALL ejecutarlo al abrir la app, al volver a la pestaña, tras una sincronización y al cambiar el día, sin exigir abrir la pantalla de pagos.

#### Scenario: Ocurrencia de hoy

- **WHEN** una recurrencia activa tiene como próxima fecha el día de hoy y el registro automático está activo
- **THEN** se crea un movimiento en su cuenta con la fecha de hoy, el importe, el concepto y la categoría de la recurrencia
- **AND** la próxima fecha avanza según su frecuencia

#### Scenario: Cuota de hoy

- **WHEN** un plan activo tiene una cuota con vencimiento hoy y el registro automático está activo
- **THEN** se crea el movimiento de esa cuota con su importe y la etiqueta «cuota x/y»
- **AND** el progreso del plan avanza una cuota

#### Scenario: Ingreso recurrente

- **WHEN** una recurrencia de ingreso llega a su fecha y el registro automático está activo
- **THEN** se registra un movimiento de ingreso con la fecha de vencimiento

#### Scenario: Fecha futura

- **WHEN** la próxima ocurrencia o cuota todavía no ha llegado
- **THEN** no se crea ningún movimiento y la próxima fecha no cambia

#### Scenario: Aviso que deja de estar vencido

- **WHEN** el registro automático convierte en movimiento una ocurrencia o cuota vencida
- **THEN** deja de aparecer como vencida en los avisos y en el panel de pagos
- **AND** el movimiento puede consultarse en la cuenta con su fecha real

### Requirement: Recuperación de atrasos sin duplicados

Si hay varias ocurrencias pendientes, la aplicación SHALL registrarlas todas en orden y con su fecha real. MUST NOT crear movimientos duplicados al repetir la comprobación, reabrir la app o registrar el mismo pago desde un aviso.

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

- **WHEN** una persona registra desde el aviso el mismo pago que iba a registrar el proceso automático
- **THEN** el movimiento resultante es único y la próxima fecha avanza una sola vez

### Requirement: Exclusiones del registro automático

El registro automático MUST NOT crear movimientos para recurrencias pausadas, planes finalizados o completados, ni para pagos cuya cuenta esté archivada o no exista. Al reactivar una entidad, SHALL volver a considerar sus pagos pendientes.

#### Scenario: Recurrencia pausada

- **WHEN** una recurrencia está pausada y su fecha ya pasó
- **THEN** no se crea ningún movimiento mientras siga pausada

#### Scenario: Reanudar una recurrencia

- **WHEN** la persona reanuda una recurrencia pausada
- **THEN** su próxima fecha se sitúa en la próxima ocurrencia futura y no se registran los periodos que estuvo pausada

#### Scenario: Plan finalizado

- **WHEN** un plan está finalizado y tiene cuotas con fecha pasada
- **THEN** no se crea ningún movimiento para esas cuotas
- **AND** al reactivarlo se registran las cuotas que vuelvan a estar vencidas

#### Scenario: Plan completado

- **WHEN** un plan ya tiene registradas todas sus cuotas
- **THEN** el registro automático no crea movimientos adicionales

#### Scenario: Cuenta archivada

- **WHEN** la cuenta de una recurrencia o de un plan está archivada
- **THEN** sus pagos pendientes no se registran
- **AND** al desarchivar la cuenta se recuperan las ocurrencias que hayan vencido

### Requirement: Ajuste de registro automático

La aplicación SHALL ofrecer en Ajustes un interruptor «Registro automático de pagos», activo por defecto y guardado en los ajustes locales. Al desactivarlo MUST dejar de crear movimientos automáticos y SHALL conservar el registro manual desde los avisos. Al activarlo SHALL recuperar las ocurrencias pendientes.

#### Scenario: Activo por defecto

- **WHEN** la persona abre la app por primera vez con el ajuste sin definir
- **THEN** el registro automático está activo y las ocurrencias vencidas se registran solas

#### Scenario: Desactivar el registro automático

- **WHEN** la persona desactiva el interruptor en Ajustes
- **THEN** un pago vencido deja de registrarse solo
- **AND** sigue apareciendo en los avisos con la acción para registrarlo a mano

#### Scenario: Volver a activarlo

- **WHEN** la persona vuelve a activar el interruptor
- **THEN** se registran las ocurrencias que hayan vencido mientras estaba desactivado

#### Scenario: Preferencia persistente

- **WHEN** la persona recarga la app después de cambiar el interruptor
- **THEN** el ajuste conserva el valor elegido

## MODIFIED Requirements

### Requirement: Suscripciones e ingresos periódicos

La aplicación SHALL identificar suscripciones e ingresos recurrentes, mostrar su próxima fecha e importe y avisar de los pagos próximos o vencidos. Con el registro automático activo, SHALL registrar cada ocurrencia en su fecha sin exigir una acción manual.

#### Scenario: Próximo pago

- **WHEN** una suscripción o ingreso periódico tiene una fecha próxima o ya vencida
- **THEN** aparece en el resumen y en los avisos con importe, cuenta y acción para revisarlo

#### Scenario: Pago registrado

- **WHEN** llega la fecha de una suscripción o ingreso recurrente y el registro automático está activo
- **THEN** el movimiento se añade a la cuenta con la fecha de vencimiento y la próxima fecha avanza según su frecuencia
- **AND** el aviso de ese pago desaparece

#### Scenario: Pago anticipado desde el aviso

- **WHEN** la persona pulsa el aviso de un pago próximo antes de su fecha
- **THEN** el movimiento se registra con la fecha del día y la próxima fecha avanza según su frecuencia

### Requirement: Pagos a plazos

La aplicación SHALL representar pagos a plazos con número de cuotas, importe pagado, importe pendiente y estado de cada cuota, y SHALL mostrar los planes activos en una tarjeta informativa «Próximas cuotas» bajo Cuentas, en filas verticales, con barra de progreso, cuotas restantes y fecha de próximo pago.

#### Scenario: Cuota vencida

- **WHEN** una cuota sigue vencida porque el registro automático está desactivado
- **THEN** se muestra como atrasada con texto y color en la tarjeta «Próximas cuotas»
- **AND** no aparece una segunda tarjeta ni un banner duplicado con la misma cuota en el resumen
- **AND** el registro de la cuota se realiza desde los avisos de pago

#### Scenario: Próximo pago sin vencer

- **WHEN** existe un próximo pago no vencido y ninguna cuota vencida
- **THEN** la tarjeta muestra su importe, etiqueta y fecha
- **AND** no se renderiza un aviso adicional del mismo plan en otra sección del resumen
- **AND** la cuota se registra automáticamente al llegar su fecha o, con el registro automático desactivado, desde los avisos

#### Scenario: Progreso del plazo

- **WHEN** se consulta un pago a plazos
- **THEN** se ve el progreso en formato «x de y» sobre una barra
- **AND** se indica cuántas cuotas quedan y qué importe falta por pagar

#### Scenario: Varios planes activos

- **WHEN** hay más de un plan con cuotas pendientes
- **THEN** todos aparecen en la misma tarjeta, cada uno en su fila
- **AND** las cuotas vencidas se ordenan antes que las futuras
- **AND** el resto se ordena por fecha de próximo pago ascendente

#### Scenario: Plan completado

- **WHEN** se registra la última cuota de un plan
- **THEN** el plan deja de aparecer entre las próximas cuotas
- **AND** su historial de movimientos se conserva en la cuenta

#### Scenario: Detalle de cuenta

- **WHEN** se consulta el detalle de una cuenta con planes de plazos
- **THEN** se mantiene el progreso de cada plan y su próxima cuota, sin acciones de registro manual
- **AND** el resumen y el detalle usan los mismos cálculos de progreso y estado

### Requirement: Detalle de un pago a plazos

La aplicación SHALL ofrecer una página de detalle para cada plan en `/cuotas/<id>` con estado, progreso, importes pagado y pendiente, próxima cuota, calendario de pagos con vistas de calendario y lista paginada, la acción de cambiar la fecha base y un botón «Editar» que abre la modal del plan, donde viven los cambios, la finalización y el borrado con confirmación escrita. SHALL enlazar con la cuenta del plan y mostrar un estado informativo si el plan no existe o ya está completado.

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

- **WHEN** la persona consulta el detalle de un plan
- **THEN** no se ofrece registrar cuotas manualmente desde ahí
- **AND** con el registro automático activo las cuotas se registran solas al llegar su fecha
- **AND** con el registro automático desactivado el registro se gestiona desde los avisos de pago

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

### Requirement: Finalización de un pago a plazos

La aplicación SHALL permitir marcar un plan de cuotas como finalizado sin borrarlo. Un plan finalizado MUST dejar de aparecer en próximos pagos, proyecciones y avisos, pero SHALL conservar sus cuotas, su progreso y los movimientos ya registrados para poder consultarlos en el futuro. La aplicación SHALL permitir reactivarlo.

#### Scenario: Marcar como finalizado

- **WHEN** la persona abre «Editar» en el detalle y elige «Finalizar plan»
- **THEN** el plan deja de contar en próximos pagos y avisos
- **AND** sigue apareciendo en `/pagos` dentro de «Finalizados» y conserva su detalle y sus cuotas
- **AND** el detalle muestra el estado Finalizado y la fecha en que se finalizó

#### Scenario: Reactivar un plan finalizado

- **WHEN** la persona reactiva un plan finalizado
- **THEN** vuelve a contar en próximos pagos y avisos con su próxima cuota pendiente
- **AND** conserva el progreso y los movimientos que ya tenía

#### Scenario: Registro desde el detalle

- **WHEN** la persona consulta el detalle de un plan
- **THEN** no se ofrece registrar cuotas manualmente desde ahí
- **AND** con el registro automático activo las cuotas se registran solas al llegar su fecha
- **AND** con el registro automático desactivado el registro se gestiona desde los avisos de pago

#### Scenario: Plan finalizado no registra cuotas

- **WHEN** un plan está finalizado
- **THEN** no se ofrece ni se ejecuta el registro automático de sus cuotas
- **AND** sus datos siguen disponibles solo para consulta
