# Spec Delta

## MODIFIED Requirements

### Requirement: Tarjeta de próximas cuotas en el resumen

El dashboard SHALL mostrar bajo el panel de Cuentas una tarjeta «Próximas cuotas» con los cuatro planes de plazos activos más próximos, en filas enlazadas a su detalle, ordenadas por cuotas vencidas y fecha de próximo vencimiento, con progreso, cuotas e importe pendientes e importe y fecha de la próxima cuota, y un enlace a `/pagos` para ver el resto. La tarjeta MUST NOT renderizarse sin planes activos.

#### Scenario: Planes activos bajo Cuentas

- **WHEN** el dashboard tiene al menos un plan de plazos con cuotas pendientes
- **THEN** aparece una tarjeta «Próximas cuotas» directamente debajo del panel de Cuentas
- **AND** cada plan ocupa una fila de la misma tarjeta, una debajo de otra, separadas solo por espacio y sin líneas ni cajas independientes
- **AND** cada fila muestra su concepto, el progreso «x de y», las cuotas pendientes, el importe pendiente y el importe y la fecha de la próxima cuota
- **AND** la tarjeta ocupa el mismo ancho que el panel de Cuentas

#### Scenario: Límite de cuatro planes

- **WHEN** hay más de cuatro planes activos
- **THEN** la tarjeta lista los cuatro con la próxima cuota más cercana
- **AND** el encabezado ofrece «Ver todos los pagos», que abre `/pagos`
- **AND** el resto de planes sigue completo en `/pagos` y en su detalle

#### Scenario: Progreso del plan

- **WHEN** un plan tiene cuotas pagadas sobre el total
- **THEN** la tarjeta muestra una barra de progreso con el tramo completado
- **AND** el texto indica cuántas cuotas quedan y qué importe falta por pagar

#### Scenario: Orden de los planes

- **WHEN** hay varios planes activos
- **THEN** los que tienen una cuota vencida aparecen primero
- **AND** el resto se ordena por fecha de próximo vencimiento ascendente

#### Scenario: Cuota vencida

- **WHEN** la próxima cuota de un plan tiene fecha anterior a hoy
- **THEN** el plan se marca como atrasado con texto y color de aviso
- **AND** la barra de progreso usa el color de peligro

#### Scenario: Fila con hover y enlace al detalle

- **WHEN** la persona pasa el puntero sobre una fila de plan
- **THEN** la fila muestra un fondo de hover coherente con el resto del dashboard
- **AND** la fila es un enlace accesible que abre `/cuotas/<id>`
- **AND** el foco por teclado muestra el mismo estado visual y conserva el anillo de foco

#### Scenario: Sin acción de registro en el resumen

- **WHEN** se revisa la tarjeta «Próximas cuotas»
- **THEN** las filas son informativas y no incluyen un botón para registrar la cuota
- **AND** el registro de cuotas sigue disponible en el detalle de la cuenta, junto al plan
- **AND** el resumen no crea movimientos por sí solo

#### Scenario: Sin planes activos

- **WHEN** no hay ningún plan con cuotas pendientes
- **THEN** la tarjeta «Próximas cuotas» no se renderiza
- **AND** no se muestra una barra de progreso vacía ni cifras inventadas

#### Scenario: Varias divisas

- **WHEN** los planes activos usan divisas distintas
- **THEN** cada importe se muestra en la divisa de su plan
- **AND** la tarjeta no convierte importes entre divisas
