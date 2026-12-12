# Spec Delta

## MODIFIED Requirements

### Requirement: Listado, búsqueda y filtros de movimientos

La aplicación SHALL listar los movimientos con concepto, categoría e importe, con el distintivo del banco junto al concepto, SHALL permitir buscarlos y filtrarlos, y SHALL abrir el detalle de un movimiento al seleccionarlo. El listado SHALL usar una única estructura agrupada por día, sin repetir la fecha en cada fila, con orden fijo por fecha descendente y sin encabezados de columna ni controles de ordenación. En escritorio el listado SHALL presentarse en una tarjeta por día con el formato estándar de panel de la app, sin líneas entre filas, con la etiqueta del día como encabezado fuera de la tarjeta y con la celda de concepto siguiendo la regla «1 logo, 2 frases» —un distintivo del banco como columna gráfica y, a su derecha, el concepto y la categoría como dos líneas de texto que comparten borde izquierdo—; en móvil SHALL usar el mismo formato: una tarjeta por día con la etiqueta fuera y filas con el logo y las dos frases. El listado no SHALL ofrecer acciones de edición en línea.

#### Scenario: Filtro sin resultados

- **WHEN** los filtros aplicados no devuelven movimientos
- **THEN** se muestra un estado vacío con la opción de limpiar filtros

#### Scenario: Volumen alto

- **WHEN** hay más movimientos de los que caben en la vista
- **THEN** el listado completo se consulta con el scroll global de la página, sin paginación ni «Cargar más» y sin perder filtros, y en escritorio el panel lateral permanece fijo

#### Scenario: Panel lateral fijo al desplazarse

- **WHEN** se desplaza la página en escritorio
- **THEN** el panel izquierdo con saldo y filtros permanece visible mientras el listado se desplaza con la página

#### Scenario: Apertura del detalle

- **WHEN** se selecciona una fila del listado, en escritorio o en móvil
- **THEN** se abre la modal de detalle del movimiento y el listado no muestra botones de editar ni una columna de acciones

#### Scenario: Edición en línea

- **WHEN** se consulta el listado de movimientos
- **THEN** no hay acciones de edición en la tabla ni en las tarjetas, y editar un movimiento solo es posible desde su detalle

#### Scenario: Cierre del detalle

- **WHEN** se cierra la modal de detalle
- **THEN** se sigue en el listado de movimientos con la acción de añadir movimiento disponible

#### Scenario: Estructura única en escritorio y móvil

- **WHEN** se consulta el listado en cualquier viewport
- **THEN** escritorio y móvil muestran la misma información por fila, con los mismos datos y la misma apertura del detalle, y solo cambia la disposición entre columnas y tarjetas

#### Scenario: Agrupación por día

- **WHEN** el listado devuelve movimientos
- **THEN** las filas se presentan en secciones con una cabecera por día («Hoy», «Ayer» o la fecha localizada), en orden de fecha descendente dentro de cada sección

#### Scenario: Sin fecha repetida en las filas

- **WHEN** se consulta el listado agrupado
- **THEN** las filas no muestran la fecha porque la cabecera del grupo ya la indica, y la fecha completa sigue disponible en el detalle del movimiento

#### Scenario: Sin encabezados de columna

- **WHEN** se consulta el listado en escritorio
- **THEN** la tabla no muestra una fila de encabezados de columna y las secciones por día bastan para interpretar las filas

#### Scenario: Tarjeta de panel por día en escritorio

- **WHEN** se consulta el listado en escritorio
- **THEN** cada día se presenta en una tarjeta de panel igual a las demás de la app, con borde y redondez, sin líneas entre filas, y su etiqueta aparece como encabezado de texto fuera de la tarjeta, con padding izquierdo y sin chip ni fondo

#### Scenario: Tarjeta de panel por día en móvil

- **WHEN** se consulta el listado en móvil
- **THEN** cada día se presenta en su propia tarjeta de panel, sin líneas entre filas, con la etiqueta del día como encabezado de texto fuera de la tarjeta, igual que en escritorio

#### Scenario: Etiqueta de día no fija

- **WHEN** se desplaza la página en cualquier viewport con un día que tiene varios movimientos
- **THEN** la etiqueta del día se desplaza con el listado y no permanece fija; el contexto durante el scroll lo da la card fija del dinero

#### Scenario: Concepto sin columna de fecha

- **WHEN** se consulta el listado en escritorio
- **THEN** el concepto de cada fila arranca tras el distintivo del banco, sin una columna de fecha delante, y la etiqueta del día lleva un padding izquierdo que la alinea con el inicio del concepto

#### Scenario: Un logo y dos frases en la fila

- **WHEN** se consulta el listado
- **THEN** el distintivo del banco aparece como única columna gráfica a la izquierda del bloque de texto, el concepto y la categoría forman las dos frases de ese bloque en una sola fila, y la fila no muestra el nombre de la cuenta

#### Scenario: Categoría como subtítulo en cualquier viewport

- **WHEN** se consulta el listado
- **THEN** la categoría aparece como texto secundario justo debajo del concepto, sin separación vertical, alineada con el inicio del texto del concepto, sin cápsula ni fondo propio, y sin columna propia en la tabla; el fondo del hover de la fila no lleva radio propio porque ya lo aporta la tarjeta del día

#### Scenario: Dos columnas en escritorio

- **WHEN** el viewport es de escritorio
- **THEN** el saldo suelto y la barra de filtros ocupan un panel izquierdo que crece por escalones con el ancho disponible, el listado agrupado por día ocupa una columna derecha ancha y no hay desbordamiento horizontal

#### Scenario: Saldo suelto con desplegable de cuenta

- **WHEN** se consulta el listado en cualquier viewport
- **THEN** el saldo se muestra como texto suelto, sin tarjeta ni caja de base, con el importe grande arriba y el desplegable de cuenta («Todas las cuentas» o el nombre de la cuenta) en 13 px y peso 600 justo debajo, con la misma tipografía y separación que el saldo del dashboard; en móvil el desplegable abre una hoja inferior «Cuenta» que sube hasta la altura de la cabecera, como la de filtros, y en escritorio y tablet una lista flotante junto al disparador

#### Scenario: Acciones sobre el listado

- **WHEN** hay movimientos que consultar
- **THEN** en escritorio y tablet «Exportar CSV» y «Añadir movimiento» aparecen juntos y alineados a la derecha en una fila encima del listado; en móvil «Exportar CSV» aparece como botón con icono junto al título del hero y el alta se hace desde el botón flotante; en ningún caso dentro de la tarjeta del saldo ni debajo de la lista

#### Scenario: Saldo y acciones jerarquizadas

- **WHEN** se consulta la cabecera del listado
- **THEN** el importe destaca sobre el resto del panel, las acciones quedan sobre el primer día (o en la tarjeta de filtros en móvil) y no dentro del saldo

#### Scenario: Apilado en móvil y tablet

- **WHEN** el viewport es móvil o tablet
- **THEN** el panel de saldo y filtros y el listado se muestran apilados en una sola columna, conservando el mismo contenido y las mismas acciones

#### Scenario: Buscador y botón de filtros en móvil

- **WHEN** el viewport es móvil
- **THEN** bajo el saldo suelto aparece una fila sin tarjeta con el buscador ampliado y un único botón «Filtros» a su derecha, sin los selectores ni «Limpiar filtros» a la vista y sin «Exportar CSV» ni «Añadir movimiento»; en escritorio y tablet permanecen todos los filtros en el panel lateral

#### Scenario: Modal de filtros en móvil

- **WHEN** se pulsa «Filtros» en móvil
- **THEN** se abre una hoja inferior modal titulada «Filtros» que sube hasta la altura de la cabecera móvil, con el buscador por concepto, el calendario de periodo, tipo, categoría y «Limpiar filtros» si hay filtros activos, sin el selector de cuenta (que sigue en el desplegable sobre el listado), con el mismo estilo que el panel de filtros de escritorio, la acción «Ver movimientos» fija al pie y cierre con ella

#### Scenario: Estilo uniforme de los filtros

- **WHEN** se muestran los filtros de movimientos en cualquier ancho
- **THEN** el buscador, los selectores de tipo y categoría y el calendario de periodo comparten el estilo de las cards de cuentas del dashboard —fondo `surface-sunken`, sin borde, esquinas redondeadas—, el calendario ocupa todo el ancho de su contenedor sin padding interior y la tarjeta blanca que agrupa los filtros en escritorio usa un padding menor que el resto de tarjetas, tanto en el panel de escritorio como en la hoja inferior de móvil

#### Scenario: Dinero fijo en una card ancha al hacer scroll en móvil

- **WHEN** en móvil la tarjeta de saldo sale de la pantalla al desplazarse por el listado
- **THEN** desaparece el logotipo de la cabecera superior, pero se conservan visibles sus botones «Buscar» y de perfil; el importe se fija en una card que ocupa todo el ancho, pegada arriba, sin esquinas superiores y con redondez solo en la inferior, de modo que los movimientos parecen el fondo que se desplaza tras ella; la card es más alta que la cabecera que sustituye y contiene, de arriba abajo, la fecha del día visible, el importe con «Filtros» alineado a su derecha, el desplegable de cuenta y el carril semanal como última fila, con una separación ligera respecto al resto; el buscador y el resto de filtros viven en la hoja «Filtros»; no aparece la etiqueta «Saldo Actual»; el importe es el saldo a cierre del día anterior al grupo visible, y todo vuelve a su estado inicial al volver arriba

#### Scenario: Card compacta sin máscara ni solape

- **WHEN** la card compacta de saldo está visible en móvil
- **THEN** la card no aparece atenuada por la máscara del contenedor y conserva su superficie opaca
- **AND** la fecha, el importe, el botón «Filtros», el selector de cuenta y el carril semanal empiezan por debajo de la barra de acciones, sin quedar tapados por los botones «Buscar» y de perfil

#### Scenario: Título y cifras animadas en la card compacta

- **WHEN** la card compacta de saldo está visible en móvil
- **THEN** muestra el título «Movimientos» en la franja de la píldora de acciones, alineado con ella
- **AND** las cifras del saldo ruedan por dígito al cambiar de día o de cuenta, como en Pagos

## ADDED Requirements

### Requirement: Cabecera compacta de pagos

En móvil, al salir el calendario grande de `/pagos` por arriba, la aplicación SHALL fijar una cabecera compacta con el mes, el total, el carril semanal y el botón «Filtros». El botón SHALL abrir una hoja con el buscador por concepto, el tipo y «Limpiar filtros» cuando haya filtros activos. La cabecera MUST NOT heredar la máscara del scroll ni mostrar un selector de cuenta ni quedar bajo la barra superior.

#### Scenario: Cabecera compacta con carril y filtros

- **WHEN** la persona desplaza `/pagos` en móvil y el calendario grande sale de la pantalla
- **THEN** se fija una cabecera compacta con el mes visible, el total con «Filtros» a su derecha y el carril semanal
- **AND** no muestra selector de cuenta
- **AND** el botón «Filtros» abre una hoja con el buscador y el filtro de tipo

#### Scenario: Búsqueda de pagos

- **WHEN** la persona escribe un concepto en el buscador de la hoja de filtros
- **THEN** el listado y el compromiso mensual se acotan a los pagos cuyo concepto coincide, sin distinguir mayúsculas
- **AND** si no hay coincidencias se muestra un estado vacío con la acción de limpiar filtros

#### Scenario: Cabecera compacta sin máscara ni solape

- **WHEN** la cabecera compacta de pagos está visible en móvil
- **THEN** no aparece atenuada por la máscara del contenedor
- **AND** el mes, el total, el botón «Filtros» y el carril semanal empiezan por debajo de la barra de acciones, sin quedar tapados

#### Scenario: Título y cifras animadas en Pagos

- **WHEN** la cabecera compacta de pagos está visible en móvil
- **THEN** muestra el título «Pagos» en la franja de la píldora de acciones, alineado con ella
- **AND** las cifras del total ruedan por dígito al cambiar de mes, como en Movimientos
