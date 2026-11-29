# Spec Delta

## ADDED Requirements

### Requirement: Panel global de pagos periódicos

La aplicación SHALL ofrecer una ruta `/pagos` que reúna las recurrencias y los planes de cuotas de todas las cuentas activas, con el nombre de la cuenta en cada elemento, una acción para añadir y un estado vacío con acción. Cada cobro SHALL aparecer en el mes en el que se pasa y el panel SHALL incluir un resumen del compromiso mensual y un filtro por tipo. Cada elemento MUST ser navegable a su detalle y MUST NOT mostrar botones de edición o borrado en la fila.

#### Scenario: Pagos de todas las cuentas

- **WHEN** la persona abre `/pagos` con varias cuentas
- **THEN** ve sus recurrencias y sus planes de cuotas en una sola lista agrupada por mes, cada elemento con la cuenta a la que pertenece
- **AND** puede abrir el detalle de cualquier pago y la cuenta a la que pertenece
- **AND** el resumen muestra el compromiso mensual de los pagos visibles; los ingresos recurrentes no se suman

#### Scenario: Cobros repetidos por mes

- **WHEN** la persona consulta un plan con varias cuotas pendientes
- **THEN** cada cuota aparece en el mes de su vencimiento, con su número de cuota y la cuenta
- **AND** dentro de cada mes los cobros se ordenan por fecha
- **AND** las recurrencias activas se repiten mes a mes durante los próximos doce meses y las pausadas no aparecen

#### Scenario: Total del mes

- **WHEN** la persona mira la cabecera de un mes
- **THEN** a la derecha del nombre del mes ve cuántos pagos tiene y el total en dinero de sus cobros
- **AND** el total respeta el filtro activo y no cuenta los ingresos recurrentes

#### Scenario: Filas navegables

- **WHEN** la persona pulsa una recurrencia en `/pagos`
- **THEN** se abre `/recurrentes/<id>` con el detalle de esa recurrencia
- **AND** al pulsar un plan de cuotas se abre `/cuotas/<id>`
- **AND** ninguna fila muestra botones de editar, pausar o eliminar

#### Scenario: Sin pagos registrados

- **WHEN** la persona abre `/pagos` y no hay recurrencias ni planes
- **THEN** el panel muestra un estado vacío explicativo con la acción de crear un pago

#### Scenario: Calendario en el panel

- **WHEN** la persona abre `/pagos`
- **THEN** debajo de las acciones de alta ve un calendario con los pagos recurrentes y a plazos, pasados y futuros
- **AND** cada día con pago muestra su importe y el mismo fondo por estado que el detalle: verde para los pagados, acento para los pendientes y aviso para los vencidos
- **AND** al filtrar por recurrentes o por plazos, el calendario se acota al tipo elegido

#### Scenario: Cambio de filtro

- **WHEN** la persona cambia entre «Todo», «Recurrentes» y «A plazos»
- **THEN** la lista y el calendario se actualizan
- **AND** cada cifra del compromiso mensual rueda por separado hacia arriba o hacia abajo según si su nuevo valor es mayor o menor

#### Scenario: Alta sin salir de la ruta

- **WHEN** la persona crea una recurrencia o un plan desde `/pagos`
- **THEN** el alta se abre en una modal con selección de cuenta cuando haya más de una cuenta activa
- **AND** al guardar se vuelve a `/pagos` con el pago nuevo visible y sin cambiar de URL

### Requirement: Separación entre recurrentes y pagos a plazos

La aplicación SHALL distinguir en cada fila si un pago es una recurrencia o un plan de cuotas y SHALL ofrecer un filtro —Todo, Recurrentes y A plazos— para acotar la lista, y MUST NOT mezclar ni sumar los importes de una recurrencia con los de un plan como si fueran el mismo tipo de pago.

#### Scenario: Filtro de recurrentes

- **WHEN** la persona filtra por recurrentes
- **THEN** aparecen suscripciones, facturas, alquiler e ingresos periódicos con su importe, su frecuencia y su fecha de cobro
- **AND** los planes de cuotas desaparecen de la lista y del resumen

#### Scenario: Filtro de pagos a plazos

- **WHEN** la persona filtra por pagos a plazos
- **THEN** aparecen compras, hipotecas y préstamos con su progreso y su próxima cuota
- **AND** las recurrencias desaparecen de la lista y del resumen

#### Scenario: Un pago no se duplica ni se suma como el otro tipo

- **WHEN** la persona consulta la lista completa
- **THEN** cada pago aparece una sola vez, con el tipo indicado en su fila
- **AND** el compromiso mensual solo suma gastos y trata los ingresos recurrentes por separado

### Requirement: Calendario de pagos

Las páginas de detalle de una recurrencia y de un plan de cuotas SHALL incluir un «Calendario de pagos» con dos vistas, calendario y lista paginada, SHALL mostrar los pagos pasados y próximos con su importe y un fondo de color por estado —verde para los pagados, acento para los pendientes y rojo para los vencidos—, SHALL resumir los pagos del día sin tapar la rejilla y SHALL permitir cambiar la fecha base del pago desde la propia sección.

#### Scenario: Vista de calendario

- **WHEN** la persona abre el calendario de pagos
- **THEN** ve el mes con un fondo de color en cada día que tiene pago y el importe dentro del día
- **AND** los días con pagos ya realizados tienen fondo verde, no solo el importe
- **AND** los pendientes usan el color de acento y los vencidos el color de aviso
- **AND** los días con pago quedan separados entre sí y el importe conserva la divisa sin tocar los bordes de la caja
- **AND** al seleccionar un día se listan los pagos de ese día con su importe y estado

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

### Requirement: Detalle de una recurrencia

La aplicación SHALL ofrecer una página `/recurrentes/<id>` con el concepto, tipo, importe, cuenta, categoría, frecuencia, próxima fecha, fecha de fin y estado de la recurrencia, compuesta con la misma estructura que el detalle de un plan de cuotas, y SHALL concentrar allí las acciones de editar, pausar o reanudar y finalizar, además del calendario de pagos.

#### Scenario: Ver el detalle

- **WHEN** la persona abre una recurrencia existente
- **THEN** ve sus datos, su estado (activa o pausada), su próximo pago y un enlace a su cuenta
- **AND** las acciones de editar, pausar o reanudar y finalizar están disponibles en la página
- **AND** el calendario de pagos muestra los pagos realizados y los próximos

#### Scenario: Editar desde el detalle

- **WHEN** la persona pulsa «Editar» en el detalle y guarda
- **THEN** la modal se cierra y el detalle muestra los valores nuevos
- **AND** `/pagos`, el resumen y los próximos pagos usan el importe y la fecha actualizados

#### Scenario: Recurrencia inexistente

- **WHEN** se abre un detalle con un identificador que no existe
- **THEN** se muestra un estado informativo con la acción de volver a `/pagos`
- **AND** no se inventan importes ni fechas

### Requirement: Edición de recurrencias

La aplicación SHALL permitir editar el concepto, el importe, la categoría, la frecuencia, la próxima fecha y la fecha de fin de una recurrencia, y SHALL reflejar los cambios en el panel, en el resumen y en los avisos sin recargar la aplicación.

#### Scenario: Edición desde el detalle

- **WHEN** la persona edita una recurrencia desde `/recurrentes/<id>` y guarda
- **THEN** la modal se cierra y la fila de `/pagos` muestra los valores nuevos
- **AND** el resumen y los próximos pagos usan el importe y la fecha actualizados

#### Scenario: Edición inválida

- **WHEN** la persona guarda una recurrencia sin concepto, con importe no positivo o con una fecha de fin anterior a la próxima fecha
- **THEN** se muestra el error en el campo correspondiente y no se guarda ningún cambio

### Requirement: Pausa y reanudación de recurrencias

La aplicación SHALL permitir pausar y reanudar una recurrencia desde su detalle. Una recurrencia pausada MUST NOT aparecer en próximos pagos, proyecciones ni avisos, y SHALL quedar marcada como pausada en el panel. Al reanudarla, si su próxima fecha ya pasó, la aplicación SHALL avanzar la próxima fecha a la siguiente ocurrencia futura sin registrar movimientos intermedios.

#### Scenario: Pausar

- **WHEN** la persona pausa una recurrencia desde `/recurrentes/<id>`
- **THEN** el detalle queda marcado como pausado y la acción cambia a reanudar
- **AND** la fila de `/pagos` muestra el estado pausado
- **AND** la recurrencia deja de aparecer en próximos pagos, proyecciones y avisos
- **AND** no se registra ningún movimiento

#### Scenario: Reanudar con la fecha pasada

- **WHEN** la persona reanuda una recurrencia cuya próxima fecha ya pasó
- **THEN** la próxima fecha pasa a la siguiente ocurrencia posterior a hoy
- **AND** no se crean movimientos por las ocurrencias omitidas

#### Scenario: Reanudar con la fecha futura

- **WHEN** la persona reanuda una recurrencia cuya próxima fecha es futura
- **THEN** la fecha se conserva y la recurrencia vuelve a los próximos pagos y a los avisos

### Requirement: Fin de una recurrencia

La aplicación SHALL permitir finalizar una recurrencia desde su detalle, retirándola del panel y de los próximos pagos, y SHALL conservar los movimientos ya registrados en la cuenta.

#### Scenario: Finalizar

- **WHEN** la persona finaliza una recurrencia desde su detalle y confirma
- **THEN** vuelve a `/pagos` sin la recurrencia y esta desaparece de los próximos pagos
- **AND** los movimientos ya registrados siguen en la cuenta con su concepto e importe

#### Scenario: Cancelar la finalización

- **WHEN** la persona abre la confirmación de finalizar y cancela
- **THEN** la recurrencia se mantiene sin cambios

### Requirement: Planes de cuotas con datos parciales

La aplicación SHALL permitir crear un plan de cuotas indicando distintas combinaciones de datos conocidos —importe total, número de cuotas o fecha de fin, e importe de cada cuota— y SHALL derivar el dato que falte para completar el plan, mostrando antes de guardar un resumen con el número de cuotas, el importe aproximado de cada una y la fecha de la última.

#### Scenario: Importe total y fecha de fin

- **WHEN** la persona indica el importe total, la primera cuota, la frecuencia y la fecha de fin
- **THEN** la aplicación calcula el número de cuotas entre la primera fecha y la de fin según la frecuencia
- **AND** reparte el importe total entre esas cuotas

#### Scenario: Importe de cada cuota y fecha de fin

- **WHEN** la persona indica el importe de cada cuota y la fecha de fin
- **THEN** la aplicación calcula el número de cuotas y el importe total aproximado
- **AND** el resumen muestra el total derivado antes de guardar

#### Scenario: Importe total e importe de cada cuota

- **WHEN** la persona indica el importe total y el importe de cada cuota
- **THEN** la aplicación calcula el número de cuotas necesario para cubrir el total
- **AND** el reparto de importes absorbe la diferencia de redondeo de modo que la suma coincide con el total

#### Scenario: Datos insuficientes

- **WHEN** la persona intenta guardar un plan sin al menos dos de los tres datos —importe total, número de cuotas o fecha de fin, e importe de cada cuota—
- **THEN** se muestra un error que indica qué dato falta y no se crea el plan

#### Scenario: Fechas incoherentes

- **WHEN** la fecha de fin es anterior a la primera cuota o el plan resulta con menos de dos cuotas
- **THEN** se muestra el error correspondiente y no se crea el plan

### Requirement: Plan de cuotas en curso

La aplicación SHALL permitir indicar cuántas cuotas de un plan ya estaban pagadas al crearlo, para que el progreso, el importe pendiente y la próxima cuota reflejen el estado real de un pago largo como una hipoteca o un préstamo.

#### Scenario: Plan con cuotas ya pagadas

- **WHEN** la persona crea un plan de 240 cuotas mensuales e indica que ya ha pagado 60
- **THEN** el panel y el detalle muestran el progreso «60 de 240» y el importe pendiente de las 180 cuotas restantes
- **AND** la próxima cuota es la 61 y no se marcan como vencidas las 60 ya pagadas

#### Scenario: Plan recién empezado

- **WHEN** la persona crea un plan sin indicar cuotas ya pagadas
- **THEN** el plan empieza en 0 cuotas pagadas y la próxima cuota es la primera

#### Scenario: Cuotas pagadas fuera de rango

- **WHEN** la persona indica un número de cuotas ya pagadas igual o mayor que el total de cuotas
- **THEN** se muestra el error correspondiente y no se crea el plan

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
- **AND** el registro se gestiona desde los avisos de pago cuando llega la fecha

#### Scenario: Plan finalizado no registra cuotas

- **WHEN** un plan está finalizado
- **THEN** no se ofrece ni se ejecuta el registro automático de sus cuotas
- **AND** sus datos siguen disponibles solo para consulta

### Requirement: Edición de un plan de cuotas

La aplicación SHALL permitir editar el concepto, la cuenta, el importe total, el número de cuotas, la primera cuota y la frecuencia de un plan desde su detalle. La edición MUST conservar las cuotas ya pagadas y MUST rechazar un número de cuotas menor que las pagadas.

#### Scenario: Editar los datos del plan

- **WHEN** la persona abre «Editar» en el detalle, ajusta el concepto o el importe y guarda
- **THEN** la modal se cierra y el detalle muestra los valores nuevos
- **AND** el progreso, las cuotas pagadas y su importe se conservan
- **AND** `/pagos`, el resumen y los próximos pagos usan el plan actualizado

#### Scenario: Cuotas nuevas por debajo de las pagadas

- **WHEN** la persona indica un número de cuotas menor que las ya pagadas
- **THEN** se muestra el error en el campo y no se guarda el plan

#### Scenario: Datos inválidos al editar

- **WHEN** la persona guarda sin concepto, con un importe total no positivo o con menos de dos cuotas
- **THEN** se muestra el error correspondiente y el plan conserva sus datos

### Requirement: Eliminación de un pago a plazos

La aplicación SHALL permitir eliminar un plan de cuotas desde su detalle, con una confirmación que exija escribir «eliminar», y SHALL conservar los movimientos ya registrados en la cuenta.

#### Scenario: Eliminar desde el detalle

- **WHEN** la persona abre «Editar», elige «Eliminar plan» y escribe «eliminar» para confirmar
- **THEN** se vuelve al panel de pagos sin el plan
- **AND** los movimientos de las cuotas ya pagadas siguen en la cuenta y en su saldo

#### Scenario: Confirmación incompleta

- **WHEN** la persona no ha escrito «eliminar» en la confirmación
- **THEN** la acción de eliminar permanece deshabilitada y el plan no se borra

#### Scenario: Cancelar la eliminación

- **WHEN** la persona cancela la confirmación de eliminar
- **THEN** el plan conserva su progreso y su próxima cuota

## MODIFIED Requirements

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
- **AND** el registro se gestiona desde los avisos de pago cuando llega la fecha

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
