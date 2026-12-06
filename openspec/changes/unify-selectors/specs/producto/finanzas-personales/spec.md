# Spec Delta

## ADDED Requirements

### Requirement: Selector de cuenta común

La aplicación SHALL ofrecer una única selección de cuenta basada en tarjetas con banco, nombre, divisa y tipo, y con el saldo cuando el contexto lo tenga. En escritorio SHALL abrir un panel anclado al disparador; en móvil, una hoja inferior con las mismas tarjetas. SHALL usarse en el detalle de cuenta, los filtros y los formularios que eligen cuenta, y MUST NOT abrir el desplegable nativo ni un listado simple distinto. El disparador SHALL adaptarse al contexto: encabezado con banco en el detalle, subtítulo sin caja en el filtro de movimientos, pastilla o campo donde corresponda.

#### Scenario: Detalle de cuenta

- **WHEN** la persona pulsa el nombre de la cuenta en su detalle
- **THEN** se abre el selector común con las cuentas activas en tarjetas reducidas
- **AND** al elegir otra cuenta se navega a su detalle y el selector se cierra

#### Scenario: Filtro de movimientos

- **WHEN** la persona abre el filtro de cuenta del listado de movimientos
- **THEN** ve la opción «Todas las cuentas» y las cuentas en tarjetas con su saldo
- **AND** al elegir una se aplica el filtro y el disparador muestra su banco y su nombre como subtítulo, sin pastilla

#### Scenario: Formularios

- **WHEN** se elige la cuenta de un movimiento, una recurrencia, un plan de cuotas o un miembro de grupo
- **THEN** el campo abre el mismo selector de tarjetas y conserva el valor elegido al cerrarse
- **AND** en un modal, el panel de tarjetas del campo tiene el mismo ancho que el disparador
- **AND** donde la cuenta sea opcional aparece la opción de dejarla vacía con su texto correspondiente

#### Scenario: Hoja inferior en móvil

- **WHEN** el selector se abre en una vista móvil
- **THEN** aparece una hoja inferior con las tarjetas de las cuentas y el foco retenido
- **AND** al elegir o cerrar la hoja vuelve el foco al disparador

### Requirement: Columnas y panel de filtros compartidos

Movimientos y pagos SHALL compartir el patrón de dos columnas y el panel de filtros. Movimientos SHALL usar el mismo ancho de columnas que pagos y pagos SHALL presentar su filtro, sus acciones y el calendario en el mismo panel en tarjeta que movimientos, con los mismos controles hundidos y sin desbordar en móvil. El calendario de ambas pantallas SHALL usar el mismo panel: superficie hundida, padding común, sin borde ni cabecera propia, y la misma densidad de celdas.

#### Scenario: Columnas alineadas en escritorio

- **WHEN** se comparan movimientos y pagos en escritorio
- **THEN** ambas pantallas reparten el contenido con la misma proporción entre panel lateral y columna principal

#### Scenario: Panel de filtros de pagos

- **WHEN** la persona consulta el panel lateral de pagos en escritorio
- **THEN** el filtro por tipo, las acciones de alta y el calendario aparecen agrupados en una única tarjeta de panel de filtros como en movimientos
- **AND** los controles comparten el estilo hundido y el selector segmentado común
- **AND** el calendario se apoya en el mismo panel hundido que el de movimientos

#### Scenario: Calendario unificado

- **WHEN** se comparan los calendarios de movimientos y pagos
- **THEN** comparten fondo hundido, radio, padding y altura de celda
- **AND** ninguno tiene borde ni muestra una cabecera «Calendario»

#### Scenario: Filtros sin desbordar en móvil

- **WHEN** se consulta cualquiera de las dos pantallas en móvil
- **THEN** el filtro y las acciones siguen accesibles sin desbordamiento horizontal
- **AND** en el modal de filtros de movimientos los selectores de tipo y categoría se apilan a todo el ancho, igual que el calendario

## MODIFIED Requirements

### Requirement: Barra de filtros unificada de movimientos

El listado de movimientos SHALL presentar búsqueda, periodo, tipo, categoría y cuenta en una única barra de filtros, sin recuento junto al buscador, SHALL ofrecer «Limpiar filtros» cuando haya filtros activos aunque queden resultados, y SHALL NOT mostrar controles de ordenación ni una cápsula de mes decorativa que no filtre. El filtro de cuenta SHALL usar el selector de cuenta común.

#### Scenario: Tipo en un selector único

- **WHEN** se consulta la barra de filtros
- **THEN** el tipo se elige entre Todos, Gastos, Ingresos y Suscripciones desde un solo selector y no desde botones separados

#### Scenario: Sin cápsula de mes decorativa

- **WHEN** se muestra la barra de filtros
- **THEN** no aparece una cápsula con el mes actual como elemento independiente

#### Scenario: Alineación de los filtros

- **WHEN** la pantalla es de tablet
- **THEN** el grupo de filtros se alinea a la derecha de la barra, el buscador permanece a la izquierda y el periodo se muestra entre ambos grupos

#### Scenario: Filtros en el panel lateral

- **WHEN** la pantalla es de escritorio
- **THEN** la barra de filtros se apila en el panel izquierdo bajo la tarjeta de saldo, con el buscador a todo el ancho y el resto de selectores en una rejilla de dos columnas

#### Scenario: Filtros sin huecos

- **WHEN** se consulta la barra de filtros en escritorio o móvil
- **THEN** los cuatro selectores comparten la misma rejilla de dos columnas con anchos iguales, sin filas huérfanas ni espacios irregulares

#### Scenario: Sin limpieza duplicada

- **WHEN** hay filtros activos y quedan resultados
- **THEN** la barra muestra un único botón discreto «Limpiar filtros» bajo la rejilla que devuelve todos los filtros a su valor inicial, y el estado vacío no se muestra

#### Scenario: Filtros accesibles en móvil

- **WHEN** la pantalla es móvil
- **THEN** la búsqueda, el periodo y los filtros de tipo, categoría y cuenta siguen accesibles sin desbordar horizontalmente

#### Scenario: Cuenta en el selector común

- **WHEN** se abre el filtro de cuenta de la barra de filtros
- **THEN** se abre el selector de cuenta común con «Todas las cuentas» y las tarjetas de las cuentas activas
- **AND** la etiqueta del saldo muestra la cuenta o «Todas las cuentas» sin un desplegable distinto

### Requirement: Panel global de pagos periódicos

La aplicación SHALL ofrecer una ruta `/pagos` que reúna las recurrencias y los planes de cuotas de todas las cuentas activas, con el nombre de la cuenta en cada elemento, una acción para añadir y un estado vacío con acción. Cada cobro SHALL aparecer en el mes en el que se pasa y el panel SHALL incluir un resumen del compromiso mensual y un filtro por tipo en el panel de filtros compartido. Cada elemento MUST ser navegable a su detalle y MUST NOT mostrar botones de edición o borrado en la fila.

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
- **THEN** debajo de las acciones de alta ve, dentro de la misma tarjeta, un calendario con los pagos recurrentes y a plazos, pasados y futuros, sobre una superficie hundida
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

#### Scenario: Filtro de tipo en el panel compartido

- **WHEN** la persona consulta el panel lateral de pagos
- **THEN** el filtro Todo/Recurrentes/A plazos usa el selector segmentado común dentro del panel de filtros compartido
- **AND** el filtro se mantiene visible y accesible en móvil sin desbordar
