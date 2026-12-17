## MODIFIED Requirements

### Requirement: Calendario de pagos

Las páginas de detalle de una recurrencia y de un plan de cuotas SHALL incluir un «Calendario de pagos» con dos vistas, calendario y lista paginada, SHALL mostrar los pagos pasados y próximos con su importe y un fondo de color por estado —verde para los pagados, acento para los pendientes y rojo para los vencidos—, SHALL resumir los pagos del día sin tapar la rejilla y SHALL permitir cambiar la fecha base del pago desde la propia sección. En las celdas del calendario los importes SHALL compactarse y redondearse cuando alcanzan mil unidades de la divisa para no sobresalir del cuadrado.

#### Scenario: Vista de calendario

- **WHEN** la persona abre el calendario de pagos
- **THEN** ve el mes con un fondo de color en cada día que tiene pago y el importe dentro del día
- **AND** los días con pagos ya realizados tienen fondo verde, no solo el importe
- **AND** los pendientes usan el color de acento y los vencidos el color de aviso
- **AND** los días con pago quedan separados entre sí y el importe conserva la divisa sin tocar los bordes de la caja
- **AND** al seleccionar un día se listan los pagos de ese día con su importe y estado

#### Scenario: Importe compacto en la celda

- **WHEN** un día acumula pagos por un importe desde mil unidades de la divisa o más
- **THEN** la etiqueta visual de la celda muestra el importe redondeado en notación abreviada —`1,2k`, `12k`, `1,2M`— conservando la divisa cuando la vista la muestra
- **AND** por debajo de mil unidades conserva la abreviatura compacta sin los céntimos nulos
- **AND** el importe exacto sigue disponible en la etiqueta accesible del día, en el resumen al pasar el ratón y en el resumen del día seleccionado
- **AND** el texto de la celda queda contenido dentro del cuadrado del día también en el calendario compacto del resumen

#### Scenario: Resumen del día al pasar el ratón

- **WHEN** la persona pasa el puntero sobre un día con pagos
- **THEN** aparece un resumen pequeño con la fecha y cada pago de ese día con su concepto e importe
- **AND** el resumen no tapa el día ni impide pulsarlo, y desaparece al salir
- **AND** el total del día sigue disponible para lectores de pantalla en la etiqueta del día

#### Scenario: Vista de lista

- **WHEN** la persona elige la vista de lista
- **THEN** ve solo los pagos pendientes desde hoy, en orden cronológico, con su concepto, fecha, estado e importe
- **AND** los pagos ya pasados —realizados o vencidos— no aparecen en la lista: se consultan en el calendario
- **AND** cada pago se muestra como una tarjeta blanca separada, igual que cada movimiento en la lista de movimientos, con icono, concepto, fecha y estado en la línea secundaria, e importe a la derecha
- **AND** el estado de cada pago se marca con su color en la línea secundaria: verde si está pagado, aviso si venció y acento si está pendiente
- **AND** la lista se pagina en bloques de cinco desde el próximo pago, con «Anterior» y «Siguiente» sobre los pendientes
- **AND** el pie indica el rango visible y el total de pagos
- **AND** si no queda ningún pago pendiente, la lista muestra un aviso y remite al calendario
- **AND** la lista cabe en la ventana en escritorio sin obligar a hacer scroll a la página

#### Scenario: Pagos pasados y próximos

- **WHEN** el pago periódico tiene pagos ya realizados y pagos futuros
- **THEN** ambos aparecen en las dos vistas
- **AND** los realizados se marcan como pagados en verde y los futuros conservan su fecha e importe

#### Scenario: Cambiar la fecha base

- **WHEN** la persona pulsa «Cambiar fecha» en el calendario de pagos
- **THEN** se abre un campo con la fecha base actual —la próxima fecha de la recurrencia o la primera cuota del plan—
- **AND** al guardar se recalcula todo el calendario con la nueva fecha
- **AND** los pagos ya realizados conservan su fecha e importe

#### Scenario: Sin pagos

- **WHEN** todavía no hay pagos realizados ni próximos
- **THEN** la sección muestra un estado informativo con la fecha base y la acción de cambiarla
- **AND** no se inventan importes ni fechas
