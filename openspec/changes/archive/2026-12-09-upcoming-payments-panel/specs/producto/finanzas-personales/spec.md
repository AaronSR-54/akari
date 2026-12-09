# Spec Delta

## ADDED Requirements

### Requirement: Panel de próximos pagos del resumen

El panel «Próximos pagos» del resumen SHALL mezclar planes de cuotas y recurrencias de gasto activas en una lista única de filas de agenda: cada fila SHALL empezar por una ficha con el día y el mes del próximo pago y SHALL mostrar el concepto y el importe al lado, con el estado debajo. Todas las filas SHALL medir lo mismo. Los planes SHALL mostrar una barra de progreso corta junto a la etiqueta «x de y»; las recurrencias, una cápsula con su frecuencia.

#### Scenario: Fila de plan con progreso

- **WHEN** el panel muestra un plan de cuotas con cuotas pendientes
- **THEN** la fila empieza por la ficha del día y el mes de la próxima cuota y muestra el concepto y el importe de esa cuota al lado
- **AND** debajo aparecen una barra corta y la etiqueta «x de y»
- **AND** la etiqueta alterna entre fracción, cuotas restantes e importe pagado al pulsarla, igual que hoy
- **AND** la barra usa el acento del tema y el tono de peligro cuando la cuota está atrasada

#### Scenario: Fila de recurrencia con cadencia

- **WHEN** el panel muestra una recurrencia de gasto activa
- **THEN** la fila empieza por la ficha del día y el mes del próximo cargo y muestra el concepto y el importe al lado
- **AND** debajo aparece una cápsula con su frecuencia
- **AND** la fila ocupa el mismo alto que una fila de plan y no muestra barra de progreso

#### Scenario: Fecha completa accesible

- **WHEN** un lector de pantalla recorre la ficha de fecha de una fila
- **THEN** anuncia la fecha completa del próximo pago, no solo el día y el mes visibles

#### Scenario: Lista mezclada y ordenada

- **WHEN** coinciden planes y recurrencias activas
- **THEN** aparecen juntos en la misma lista, con los atrasados primero y después por fecha de próximo pago ascendente
- **AND** cada fila enlaza al detalle de su plan o de su recurrencia

#### Scenario: Pago atrasado

- **WHEN** la próxima fecha de una fila es anterior a hoy
- **THEN** la etiqueta «Atrasado» aparece junto al concepto y la barra del plan vencido usa el tono de peligro

#### Scenario: Cabecera en móvil

- **WHEN** el panel se ve en un ancho de móvil
- **THEN** la cabecera muestra el título y el enlace «Ver todos los pagos» sin partirse en varias líneas
- **AND** el contador de pagos activos queda oculto

### Requirement: Filas de la lista de pagos

La lista de `/pagos` SHALL mostrar cada pago con la fila de agenda del resumen: ficha con día y mes, concepto con etiquetas, tipo de pago, categoría y cuenta, e importe a la derecha. La fila SHALL navegar al detalle del pago y la ficha SHALL anunciar la fecha completa a los lectores de pantalla.

#### Scenario: Fila de pago con ficha de fecha

- **WHEN** la persona abre `/pagos`
- **THEN** cada pago muestra a la izquierda la ficha con el día y el mes de su fecha
- **AND** el concepto con sus etiquetas y, debajo, la barra de la cuota o la cápsula de tipo, la categoría y la cuenta separadas por una regla vertical
- **AND** el importe aparece a la derecha, más grande y centrado en vertical con la fila

#### Scenario: Tipo de pago con las piezas del resumen

- **WHEN** la lista mezcla recurrencias y planes de cuotas
- **THEN** los planes muestran la barra corta con «x de y» y las recurrencias de gasto la cápsula con su frecuencia
- **AND** las recurrencias de ingreso sustituyen esa cápsula por una «Ingreso» en tono positivo
- **AND** el tipo de pago se distingue sin abrir el detalle

#### Scenario: Pago de hoy

- **WHEN** un pago vence el día de hoy
- **THEN** su fila muestra la etiqueta «Hoy» junto al concepto

#### Scenario: Pago atrasado

- **WHEN** un pago tiene una fecha anterior a hoy
- **THEN** su fila muestra la etiqueta «Vencido» junto al concepto

#### Scenario: Navegación al detalle

- **WHEN** la persona pulsa una fila de pago
- **THEN** se abre el detalle de su recurrencia o de su plan de cuotas
