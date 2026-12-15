# Producto · Componentes Specification

## Purpose

Define la librería de componentes React reutilizables de akari para que las pantallas web se compongan con piezas coherentes, accesibles y equivalentes al design system aprobado, sin duplicar estilos ni variantes.

## Requirements

### Requirement: Componentes reutilizables publicados

La aplicación SHALL exponer componentes reutilizables para navegación, acciones, formularios, datos, feedback y estados, y las pantallas MUST componerse con ellos en lugar de dibujar piezas equivalentes.

#### Scenario: Pantalla compuesta

- **WHEN** una pantalla necesita un botón, campo, tarjeta o fila de movimiento
- **THEN** usa el componente publicado de la librería con sus propiedades y no una copia local

#### Scenario: Cambio en el componente

- **WHEN** se corrige o evoluciona un componente de la librería
- **THEN** todas las pantallas que lo usan heredan el cambio sin ediciones individuales

### Requirement: Variantes y estados interactivos

Cada componente interactivo SHALL cubrir los estados aplicables de default, hover, focus, pressed, disabled, loading y error con diferencias perceptibles.

#### Scenario: Estado de carga de una acción

- **WHEN** una acción principal está en curso
- **THEN** el componente muestra su estado de carga, conserva su ancho y evita envíos duplicados

#### Scenario: Acción deshabilitada

- **WHEN** una acción no está disponible por validación o permisos
- **THEN** el componente aparece deshabilitado y explica en texto por qué no se puede usar

### Requirement: Accesibilidad de componentes

Los componentes interactivos SHALL tener foco visible, etiqueta accesible, objetivo táctil mínimo de 44×44 px en pantallas táctiles y semántica correcta.

#### Scenario: Navegación por teclado

- **WHEN** se recorre una pantalla solo con teclado
- **THEN** cada control es alcanzable, muestra un anillo de foco distinguible y activa su acción con las teclas esperadas

#### Scenario: Control táctil

- **WHEN** se mide un control interactivo en un viewport táctil
- **THEN** su área activa es de al menos 44×44 px aunque su icono sea menor

### Requirement: Formularios con validación visible

Los formularios SHALL mostrar etiqueta visible, ayuda y error en texto, marcar los campos obligatorios y conservar la altura del campo al mostrar un error.

#### Scenario: Error de validación

- **WHEN** una persona envía un formulario con un campo inválido
- **THEN** el campo muestra el error en texto bajo la etiqueta, mantiene su altura y anuncia el error a tecnologías de asistencia

#### Scenario: Campo obligatorio

- **WHEN** un formulario mezcla campos obligatorios y opcionales
- **THEN** los obligatorios se marcan con asterisco y texto accesible, no solo con color

### Requirement: Presentación de importes

Los componentes de datos SHALL mostrar importes con cifras tabulares, signo explícito, alineación a la derecha y ancho fijo, sin partir el importe en dos líneas.

#### Scenario: Gasto e ingreso

- **WHEN** se muestra un movimiento
- **THEN** el signo y el color distinguen gasto de ingreso y el rojo se reserva a alertas o saldos negativos

#### Scenario: Importe largo

- **WHEN** un importe supera el ancho de su columna
- **THEN** se reduce al estilo numérico inferior o se trunca con elipsis manteniendo el valor accesible

### Requirement: Feedback y overlays con salida

Los componentes de feedback SHALL incluir salida explícita, scrim propio en overlays, duración definida en toasts y contenido accionable en estados vacíos, error y carga.

#### Scenario: Cierre de un overlay

- **WHEN** se abre un modal o una hoja
- **THEN** se puede cerrar con botón, asa o toque fuera y el foco vuelve al control que lo abrió

#### Scenario: Confirmación efímera

- **WHEN** una acción reversible se completa
- **THEN** se muestra un toast temporal con opción de deshacer que no bloquea la pantalla

#### Scenario: Estado vacío

- **WHEN** una vista no tiene datos
- **THEN** se muestra qué falta, por qué y una acción principal para empezar

### Requirement: Sin estilos ni componentes duplicados

La librería SHALL exponer un único control segmentado para las selecciones de vista y filtro y un único patrón de selección de cuenta, reutilizables por todas las pantallas. MUST NOT contener variantes equivalentes con nombres distintos ni permitir que una pantalla sobrescriba colores o tipografía con valores ajenos a los tokens.

#### Scenario: Auditoría de duplicados

- **WHEN** se revisa la librería
- **THEN** cada comportamiento tiene una única definición y no existen dos componentes exportados que resuelvan la misma selección con distinto nombre, disparador o panel

#### Scenario: Un selector segmentado para todos los filtros

- **WHEN** se revisa cualquier control de vista o filtro segmentado de la app
- **THEN** usa el mismo componente, con el mismo carril, la misma píldora activa y el mismo comportamiento de teclado y foco en todas las pantallas

#### Scenario: Un selector de cuenta para todos los puntos

- **WHEN** se revisa cualquier punto donde se elige o filtra por cuenta
- **THEN** usa el mismo selector de tarjetas, con el mismo panel en escritorio y la misma hoja inferior en móvil, y no un desplegable simple distinto

### Requirement: Carril del selector visible en ambos temas

El carril de todo control segmentado SHALL distinguirse de la superficie que lo rodea en tema claro y en tema oscuro. MUST NOT depender solo del color de la píldora activa ni de una superficie que coincida con el lienzo.

#### Scenario: Selector en tema oscuro

- **WHEN** se abre un selector segmentado en tema oscuro sobre el lienzo o dentro de una tarjeta
- **THEN** el carril y su límite se distinguen del fondo que lo rodea y la píldora activa sigue siendo reconocible

#### Scenario: Selector en tema claro

- **WHEN** se abre un selector segmentado en tema claro
- **THEN** el carril, su límite y la píldora activa mantienen el contraste que ya tenían

#### Scenario: Controles hundidos del panel de filtros

- **WHEN** se consulta el panel de filtros en tema oscuro
- **THEN** los campos y selectores hundidos del panel se distinguen del fondo del panel, sin depender de un borde nativo del navegador

### Requirement: Selector de opción única con panel propio

Los campos de opción única SHALL mostrar la etiqueta del valor actual y un chevron propio, y al abrirse SHALL presentar las opciones en un panel dibujado por la aplicación, sin el desplegable nativo del navegador ni del sistema.

#### Scenario: Apertura del selector

- **WHEN** la persona activa un selector cerrado con ratón, toque o teclado
- **THEN** se abre un panel con las opciones dentro de la aplicación y el chevron pasa a apuntar hacia arriba, sin que aparezca el desplegable nativo

#### Scenario: Elección de una opción

- **WHEN** la persona elige una opción del panel
- **THEN** el disparador muestra la etiqueta de esa opción, el panel se cierra y el valor se comunica una sola vez

#### Scenario: Cierre sin cambios

- **WHEN** el panel está abierto y la persona pulsa fuera o cancela
- **THEN** el panel se cierra, el valor anterior se conserva y el foco vuelve al disparador

#### Scenario: Campo con error

- **WHEN** el selector tiene un error de validación
- **THEN** mantiene el borde y el mensaje de error en texto y sigue pudiendo abrirse para corregir el valor

#### Scenario: Campo deshabilitado

- **WHEN** el selector está deshabilitado
- **THEN** muestra su valor actual, no responde a la interacción y no abre el panel

#### Scenario: Movimiento reducido

- **WHEN** el sistema indica preferencia por movimiento reducido
- **THEN** el giro del chevron usa duración cero y el estado abierto sigue siendo perceptible

### Requirement: Selección accesible por teclado y lector de pantalla

El selector SHALL ser operable solo con teclado, anunciar su etiqueta, valor y estado, y cerrarse recobrando el foco sin atraparlo.

#### Scenario: Recorrido con teclado

- **WHEN** el selector está enfocado y la persona usa las flechas, Home, End, Enter, Espacio, Escape o Tab
- **THEN** recorre y elige opciones, cierra el panel y devuelve el foco al disparador cuando corresponde, sin salir de un foco visible

#### Scenario: Anuncio a tecnologías de asistencia

- **WHEN** una tecnología de asistencia enfoca el selector
- **THEN** anuncia su etiqueta, el valor actual, si está expandido o contraído y la opción activa del panel

#### Scenario: Búsqueda escribiendo

- **WHEN** el panel está abierto y la persona escribe caracteres
- **THEN** la opción activa salta a la siguiente opción cuya etiqueta empieza por ese texto, sin elegirla hasta confirmar

### Requirement: Fondo atenuado y difuminado en overlays

Al abrir un overlay modal, la aplicación SHALL atenuar el contenido de fondo con el scrim del sistema y SHALL difuminarlo, y al cerrarlo SHALL devolver el fondo a su estado normal.

#### Scenario: Apertura de un modal

- **WHEN** la persona abre un modal o una hoja
- **THEN** el fondo queda atenuado con `overlay/scrim` al 50 % y difuminado, sin que el panel del overlay pierda nitidez

#### Scenario: Cierre del overlay

- **WHEN** el overlay se cierra con su botón, con Escape o pulsando fuera
- **THEN** el fondo recupera su nitidez y su atenuación previas

#### Scenario: Contraste del panel

- **WHEN** el overlay está abierto en tema claro u oscuro
- **THEN** el texto y los controles del panel mantienen el contraste que exige la spec de componentes

### Requirement: Scroll de la página bloqueado con un overlay abierto

Mientras un overlay modal esté abierto, la página principal SHALL NOT desplazarse, y al cerrarlo SHALL conservar la posición de scroll que tenía antes de abrirlo.

#### Scenario: Intento de scroll con el overlay abierto

- **WHEN** el overlay está abierto y la persona usa la rueda, el teclado o un gesto táctil sobre el fondo
- **THEN** la posición de scroll de la página no cambia, aunque el panel del overlay siga pudiendo desplazarse por dentro

#### Scenario: Restauración al cerrar

- **WHEN** el overlay se cierra
- **THEN** la página vuelve a poder desplazarse y mantiene la posición de scroll previa a la apertura

#### Scenario: Overlays superpuestos

- **WHEN** se abre un segundo overlay sobre uno ya abierto y después se cierra
- **THEN** el bloqueo de scroll se mantiene hasta que se cierra el último overlay

### Requirement: Círculo de la marca como punto final

El componente `Logo` SHALL colocar el círculo ámbar a la derecha del glifo o del wordmark y SHALL apoyar su base en la línea base, como punto final de frase, sin tapar ningún trazo ni desplazar el texto.

#### Scenario: Logotipo compacto en la sidebar colapsada

- **WHEN** se renderiza `Logo` con `format="initial"`
- **THEN** el círculo ámbar queda a la derecha de la «ı» y su base coincide con la línea base del glifo, por debajo de su centro vertical

#### Scenario: Logotipo expandido

- **WHEN** se renderiza `Logo` con `format="expanded"` en cualquier tamaño
- **THEN** el círculo ámbar continúa situado tras el wordmark «akarı» y su base coincide con la línea base del texto

#### Scenario: Accesibilidad y dimensiones

- **WHEN** se renderiza cualquiera de los formatos del logotipo
- **THEN** conserva `role="img"` con el nombre accesible «akari», los adornos siguen siendo `aria-hidden` y el alto del conjunto no cambia respecto a la versión anterior

### Requirement: Favicon con el icono compacto

La aplicación SHALL servir como favicon el icono compacto de la marca, formado por el trazo de la «ı» y el círculo ámbar a su derecha y apoyado en su línea base, y MUST NOT servir el monograma «a» sobre cuadrado redondeado.

#### Scenario: Recurso del favicon

- **WHEN** el navegador solicita el icono del sitio
- **THEN** recibe un SVG con el trazo de la «ı» y un círculo ámbar situado a su derecha y con su base coincidiendo con la base del trazo

#### Scenario: Contraste en ambos temas

- **WHEN** el favicon se muestra en una pestaña con tema claro o con tema oscuro
- **THEN** el trazo usa tinta en claro y papel en oscuro mediante `prefers-color-scheme` y el círculo conserva su ámbar, sin alterar la composición del icono

### Requirement: Campo de fecha con calendario propio

El campo de fecha SHALL mostrar la fecha elegida con formato localizado y un icono de calendario, y al abrirse SHALL presentar una rejilla mensual dibujada por la aplicación, sin el selector nativo del navegador ni del sistema.

#### Scenario: Apertura del calendario

- **WHEN** la persona activa un campo de fecha cerrado con ratón, toque o teclado
- **THEN** se abre un panel con la rejilla del mes de la fecha elegida dentro de la aplicación, sin que aparezca el selector nativo

#### Scenario: Ajuste al espacio disponible

- **WHEN** el panel no cabe entero debajo del campo
- **THEN** se muestra arriba del campo si allí cabe entero y, si tampoco cabe arriba, se centra en el viewport con su altura completa, sin recortarse

#### Scenario: Elección de un día

- **WHEN** la persona elige un día del mes visible
- **THEN** el disparador muestra esa fecha en formato localizado, el panel se cierra y el valor se comunica una sola vez como fecha de negocio `YYYY-MM-DD`

#### Scenario: Campo vacío

- **WHEN** el campo no tiene fecha y se abre
- **THEN** el panel muestra el mes actual, ningún día seleccionado y la acción «Hoy» disponible

#### Scenario: Cierre sin cambios

- **WHEN** el panel está abierto y la persona pulsa fuera o cancela
- **THEN** el panel se cierra, la fecha anterior se conserva y el foco vuelve al disparador

#### Scenario: Campo con error

- **WHEN** el campo tiene un error de validación
- **THEN** mantiene el borde y el mensaje de error en texto y sigue pudiendo abrirse para corregir la fecha

#### Scenario: Campo deshabilitado

- **WHEN** el campo está deshabilitado
- **THEN** muestra su fecha actual, no responde a la interacción y no abre el panel

### Requirement: Navegación del calendario mensual

El panel de fecha SHALL mostrar el mes y el año visibles, permitir avanzar y retroceder un mes y ofrecer una acción «Hoy», y SHALL mantener una única fecha seleccionada dentro del panel.

#### Scenario: Mes anterior y siguiente

- **WHEN** la persona pulsa la flecha de mes anterior o siguiente
- **THEN** la rejilla muestra el mes contiguo con sus días correctos y conserva la fecha seleccionada sin elegirla

#### Scenario: Cambio de año

- **WHEN** la navegación cruza diciembre o enero
- **THEN** el encabezado actualiza mes y año a la vez y la rejilla sigue el calendario gregoriano

#### Scenario: Acción «Hoy»

- **WHEN** la persona pulsa «Hoy»
- **THEN** el panel se sitúa en el mes actual y el día de hoy queda seleccionado y comunicado como el nuevo valor

#### Scenario: Días fuera del mes

- **WHEN** la rejilla muestra las semanas del mes
- **THEN** los días de los meses contiguos aparecen como no seleccionables y no alteran la fecha al pulsarlos

### Requirement: Selector de mes y año en la cabecera

La cabecera del calendario SHALL ser accionable: un primer clic SHALL mostrar los meses del año visible, un segundo clic el selector de años, y elegir un mes o un año SHALL volver a la vista correspondiente con la selección aplicada.

#### Scenario: Meses del año

- **WHEN** la persona pulsa la cabecera con el mes y el año visibles
- **THEN** aparecen los doce meses del año visible, con el mes de la fecha elegida y el mes actual distinguidos

#### Scenario: Selector de años

- **WHEN** la persona vuelve a pulsar la cabecera estando en la vista de meses
- **THEN** aparece un selector de doce años alrededor del año visible, con el año elegido y el actual distinguidos

#### Scenario: Elegir un mes

- **WHEN** la persona elige un mes de la vista de meses
- **THEN** el calendario vuelve a la rejilla de días de ese mes y conserva el día activo si existe en el mes destino

#### Scenario: Elegir un año

- **WHEN** la persona elige un año del selector de años
- **THEN** el calendario muestra los meses de ese año y el año pasa a ser el visible

#### Scenario: Volver a los días

- **WHEN** la persona pulsa la cabecera estando en el selector de años
- **THEN** el calendario vuelve a la rejilla de días del mes visible

#### Scenario: Navegación por años y décadas

- **WHEN** la persona usa las flechas en la vista de meses o de años
- **THEN** avanza o retrocede un año o una página de años, actualizando la cabecera y dejando el foco en un control visible

#### Scenario: Tamaño estable al cambiar de vista

- **WHEN** la persona alterna entre la rejilla de días, los meses y los años
- **THEN** el calendario conserva la misma altura y el contenido se centra sin dar un salto de tamaño

#### Scenario: Nombres de mes capitalizados

- **WHEN** el calendario muestra el mes en la cabecera o en la vista de meses
- **THEN** el nombre del mes empieza siempre por mayúscula

### Requirement: Selección de fecha accesible por teclado y lector de pantalla

El calendario SHALL ser operable solo con teclado, anunciar el día activo, la fecha seleccionada y el mes visible, y SHALL devolver el foco al disparador al cerrarse sin atraparlo.

#### Scenario: Recorrido con teclado

- **WHEN** el panel está abierto y la persona usa flechas, Inicio, Fin, PageUp, PageDown, Enter, Espacio o Escape
- **THEN** mueve el día activo por días, semanas y meses, elige la fecha, cierra el panel o devuelve el foco al disparador según la tecla, sin perder un foco visible

#### Scenario: Anuncio a tecnologías de asistencia

- **WHEN** una tecnología de asistencia enfoca el campo o el panel abierto
- **THEN** anuncia la etiqueta del campo, la fecha elegida, si el panel está expandido y el mes visible

#### Scenario: Movimiento reducido

- **WHEN** el sistema indica preferencia por movimiento reducido
- **THEN** las transiciones del panel usan duración cero y el estado abierto sigue siendo perceptible

### Requirement: Calendario en hoja inferior en móvil

En vistas móviles el campo de fecha SHALL presentar el mismo calendario dentro de una hoja inferior modal anclada al borde inferior, con el scrim del sistema, el scroll de fondo bloqueado y el foco retenido, y SHALL cerrarla al elegir o cancelar devolviendo el foco al disparador. Cuando el campo viva dentro de un modal, SHALL usar el panel flotante anclado al disparador, sin abrir una segunda hoja.

#### Scenario: Apertura en móvil

- **WHEN** la persona abre un campo de fecha en una vista móvil
- **THEN** aparece una hoja inferior modal con el calendario, el fondo atenuado y el resto del formulario inerte mientras la hoja está abierta

#### Scenario: Ajuste al espacio disponible

- **WHEN** el panel no cabe entero debajo del campo
- **THEN** se muestra arriba del campo si allí cabe entero y, si tampoco cabe arriba, se centra en el viewport con su altura completa, sin recortarse

#### Scenario: Elección de un día en la hoja

- **WHEN** la persona elige un día en la hoja inferior
- **THEN** la hoja se cierra, el disparador muestra la fecha elegida y el valor se comunica una sola vez

#### Scenario: Cierre sin cambios en la hoja

- **WHEN** la persona cierra la hoja con Escape, con la ✕ o pulsando el scrim
- **THEN** la hoja se cierra, la fecha anterior se conserva y el foco vuelve al disparador

#### Scenario: Hoja sobre otro modal

- **WHEN** el campo de fecha se abre desde un formulario que ya está dentro de un modal en móvil
- **THEN** el calendario aparece en un panel flotante anclado al disparador, no en una segunda hoja inferior
- **AND** el modal inferior sigue abierto con su estado y su foco

#### Scenario: Sin hoja fuera de móvil

- **WHEN** la vista es de tablet o escritorio
- **THEN** el campo abre el panel flotante junto al disparador y no aparece ninguna hoja inferior

### Requirement: Selector en hoja inferior en móvil

En vistas móviles, los selectores SHALL presentar sus opciones dentro de una hoja inferior modal anclada al borde inferior, con scrim, scroll de fondo bloqueado y foco retenido, y SHALL cerrarla al elegir o cancelar devolviendo el foco al disparador. Cuando el selector viva dentro de un modal, SHALL usar el panel flotante anclado al disparador, sin abrir una segunda hoja.

#### Scenario: Apertura en móvil

- **WHEN** se abre un selector de tipo, periodo, categoría, cuenta u orden en una vista móvil
- **THEN** aparece una hoja inferior modal con las opciones, el fondo atenuado y el resto de la pantalla inerte

#### Scenario: Elección en la hoja

- **WHEN** se elige una opción en la hoja inferior
- **THEN** la hoja se cierra, el disparador muestra la etiqueta elegida y el valor se comunica una sola vez

#### Scenario: Cierre sin cambios

- **WHEN** se cierra la hoja con Escape, con la ✕ o pulsando el scrim
- **THEN** el valor anterior se conserva y el foco vuelve al disparador

#### Scenario: Selector dentro de un modal

- **WHEN** se abre un selector de cuenta, categoría, tipo o periodo desde un modal en móvil
- **THEN** sus opciones aparecen en un panel flotante anclado al disparador, no en una segunda hoja inferior
- **AND** el modal inferior sigue abierto con su estado y su foco

#### Scenario: Sin hoja en escritorio

- **WHEN** la vista es de tablet o escritorio
- **THEN** el selector abre su panel flotante junto al disparador y no aparece ninguna hoja inferior

### Requirement: Panel del selector anclado al documento

Mientras el panel de un selector está abierto en escritorio, la aplicación SHALL mantenerlo en su posición inicial del documento al hacer scroll en la página, de modo que se desplace con el contenido y no se quede fijo en el viewport, y SHALL cerrarlo al pulsar fuera.

#### Scenario: Scroll con el panel abierto

- **WHEN** el panel está abierto y la persona hace scroll en la página
- **THEN** el panel se desplaza con el contenido desde su posición inicial, sin quedarse pegado a la pantalla y sin mover la página por abrirse

#### Scenario: Scroll dentro del panel

- **WHEN** la lista de opciones no cabe y se desplaza dentro del panel
- **THEN** solo se mueve el contenido del panel y su posición en la página no cambia

#### Scenario: Cierre al pulsar fuera

- **WHEN** se pulsa fuera del panel y del disparador
- **THEN** el panel se cierra y el valor anterior se conserva

### Requirement: Campo de rango de fechas con calendario

El campo de rango de fechas SHALL mostrar un disparador con la etiqueta del rango o «Cualquier fecha» y, al abrirse, SHALL presentar dos extremos seleccionables con el calendario, destacar los días incluidos y aplicar solo un rango completo.

#### Scenario: Apertura sin rango

- **WHEN** se abre el campo sin un rango elegido
- **THEN** se muestra el mes actual, ningún día seleccionado, los atajos disponibles y la acción de aplicar deshabilitada

#### Scenario: Elección de los extremos

- **WHEN** la persona elige dos días del calendario
- **THEN** ambos extremos quedan seleccionados, los días intermedios se destacan y el disparador describe el rango resultante

#### Scenario: Rango continuo

- **WHEN** el rango ocupa varios días de la misma semana
- **THEN** la selección se ve como una banda continua, con los extremos redondeados por fuera y sin redondear cada día por separado

#### Scenario: Cambio de semana con un rango corto

- **WHEN** el rango ocupa una o dos semanas
- **THEN** la banda cierra sus esquinas al final de una fila y las abre al empezar la siguiente, y los extremos conservan el redondeo exterior

#### Scenario: Rango de más de dos semanas

- **WHEN** el rango ocupa más de dos semanas
- **THEN** cada fila redondea sus propios cortes de semana —domingo a la derecha y lunes a la izquierda— igual que en los rangos cortos, y los extremos reales del rango conservan su redondeo exterior

#### Scenario: Atajos centrados

- **WHEN** el panel muestra los atajos de periodo
- **THEN** los botones aparecen centrados horizontalmente

#### Scenario: Días de los meses contiguos

- **WHEN** la rejilla muestra días del mes anterior o del siguiente
- **THEN** esos días se pueden elegir como extremos del rango, se ven atenuados y la selección usa su fecha real aunque la cabecera siga mostrando el mes en curso

#### Scenario: Selección tras cambiar de mes

- **WHEN** se navega a un mes anterior o posterior y se elige un día
- **THEN** el rango se calcula con esa fecha y se reordena si queda antes del extremo inicial

#### Scenario: Extremo contiguo marcado al volver a su mes

- **WHEN** se elige un día del mes contiguo y se navega al mes al que pertenece
- **THEN** ese extremo aparece marcado con el color de selección, con texto de contraste suficiente, y no con el color atenuado del mes contiguo

#### Scenario: Panel sin scroll horizontal

- **WHEN** el panel del calendario está abierto
- **THEN** la rejilla de días cabe en el ancho del panel y no aparece desplazamiento horizontal

#### Scenario: Aplicar el rango

- **WHEN** existen dos extremos y se pulsa aplicar
- **THEN** el campo comunica el rango una sola vez, se cierra y el disparador muestra la etiqueta del rango

#### Scenario: Rango invertido

- **WHEN** la segunda fecha elegida es anterior a la primera
- **THEN** el calendario las reordena y destaca el rango entre ambas sin aplicar una combinación inválida

#### Scenario: Cierre sin aplicar

- **WHEN** se cierra el panel o la hoja sin pulsar aplicar
- **THEN** el rango anterior se conserva y el foco vuelve al disparador

#### Scenario: Hoja inferior en móvil

- **WHEN** el campo se abre en una vista móvil
- **THEN** el calendario aparece dentro de una hoja inferior modal, igual que el campo de fecha, y no como panel flotante

### Requirement: Panel de periodo compacto en movimientos

El panel de periodo del listado SHALL mostrar los atajos, el calendario y las acciones Aplicar y Limpiar sin necesidad de desplazarse, y MUST NOT mostrar el botón «Hoy» ni la pista inferior del rango pendiente.

#### Scenario: Apertura del periodo

- **WHEN** se abre el control de periodo del listado de movimientos
- **THEN** se ven los atajos, el calendario y las acciones Aplicar y Limpiar sin hacer scroll dentro del panel, y no aparecen el botón Hoy ni la pista inferior

### Requirement: Estados vacíos de pantalla con panel propio

Las pantallas cuyo contenido principal no tiene datos SHALL mostrar un estado vacío en un panel de ancho completo con icono, título, explicación y acción, y SHALL alinear su altura con la columna de referencia de la pantalla cuando exista, sin recortarse contra el viewport.

#### Scenario: Lista sin datos

- **WHEN** una pantalla de lista no tiene elementos que mostrar
- **THEN** aparece un único panel que ocupa todo el ancho de la columna de contenido, con el icono, el título, la explicación y la acción principal
- **AND** el panel no queda reducido a una tarjeta estrecha centrada

#### Scenario: Pantalla de dos columnas

- **WHEN** la pantalla vacía tiene una columna izquierda con calendario o filtros
- **THEN** el panel de la derecha termina a la misma altura que esa columna
- **AND** el panel no se extiende más allá del borde inferior del área de contenido ni obliga a desplazarse solo para verlo

#### Scenario: Pantalla de una columna

- **WHEN** la pantalla vacía no tiene columna lateral
- **THEN** el panel ocupa todo el ancho disponible y conserva una altura mínima comparable a la del calendario de referencia
- **AND** su contenido queda centrado vertical y horizontalmente

#### Scenario: Vista de móvil

- **WHEN** el estado vacío se muestra en un viewport estrecho
- **THEN** el panel ocupa el ancho de la pantalla sin desbordamiento horizontal
- **AND** la acción principal sigue visible y alcanzable

#### Scenario: Página no encontrada

- **WHEN** se abre una cuenta, un grupo, una recurrencia o un pago a plazos que ya no existe
- **THEN** el aviso usa el mismo panel de pantalla completa con su acción de vuelta

#### Scenario: Estados compactos conservados

- **WHEN** el vacío vive dentro de una tarjeta, un panel lateral, un desplegable o una gráfica
- **THEN** se mantiene la variante compacta y no se convierte en un panel de pantalla completa

#### Scenario: Últimos movimientos del Resumen

- **WHEN** el Resumen no tiene movimientos recientes
- **THEN** su estado vacío permanece compacto dentro de la tarjeta y no adopta el panel de pantalla

### Requirement: Presentación de fechas en texto

Los componentes SHALL mostrar las fechas como texto con día, mes completo y año («2 de enero de 2026»). SHALL usar formatos abreviados solo en rejillas de calendario, ejes de gráficas y etiquetas compactas donde el ancho no permite el formato completo.

#### Scenario: Fecha en detalle o listado

- **WHEN** una fecha aparece como dato en un detalle, una fila o un metadato
- **THEN** se muestra con día, mes completo y año, por ejemplo «2 de enero de 2026»

#### Scenario: Etiqueta compacta

- **WHEN** la fecha vive en una celda de calendario, un eje de gráfica o una etiqueta con espacio limitado
- **THEN** puede mostrarse en formato abreviado sin perder el valor accesible completo

#### Scenario: Día actual

- **WHEN** la fecha mostrada es hoy
- **THEN** la etiqueta «Hoy» puede sustituir al texto completo, que sigue disponible para lectores de pantalla

### Requirement: Bloque de dato en pantallas de detalle

Las pantallas de detalle SHALL presentar sus datos en bloques hundidos con una etiqueta secundaria y un valor principal. SHALL distribuirlos en una rejilla de como máximo tres columnas.

#### Scenario: Datos en bloques

- **WHEN** se consulta un detalle con varios datos
- **THEN** cada dato aparece en un bloque con su etiqueta y su valor, con contraste suficiente en tema claro y oscuro

#### Scenario: Columnas de la rejilla

- **WHEN** el detalle se muestra en escritorio
- **THEN** los datos se reparten en como máximo tres columnas, sin desbordar el contenedor

#### Scenario: Dato con enlace

- **WHEN** un bloque representa una cuenta, una recurrencia, un plan o un grupo
- **THEN** el valor es un enlace accesible al elemento enlazado

### Requirement: Modal reutilizable con forma responsive

La aplicación SHALL usar un único componente de modal reutilizable para todos los diálogos. En escritorio y tablet SHALL mostrarse centrado, con ancho máximo y bordes redondeados. En móvil SHALL mostrarse como hoja inferior anclada al borde, a ancho completo, con esquinas superiores redondeadas, altura según el contenido y un máximo del 90 % del alto del viewport, dejando visible el encabezado de la pantalla.

#### Scenario: Modal en escritorio

- **WHEN** se abre un modal en un viewport de 768 px o más
- **THEN** el panel aparece centrado, con ancho máximo, bordes redondeados en las cuatro esquinas y el fondo atenuado

#### Scenario: Modal en móvil

- **WHEN** se abre un modal en un viewport inferior a 768 px
- **THEN** el panel aparece anclado al borde inferior, ocupa todo el ancho, tiene las esquinas superiores redondeadas y puede crecer hasta quedar justo debajo de la cabecera
- **AND** el cuerpo del modal se desplaza por dentro mientras la cabecera y el pie de acciones permanecen siempre visibles

#### Scenario: Altura en móvil

- **WHEN** se abre cualquier modal en un viewport inferior a 768 px
- **THEN** la hoja ocupa todo el ancho y crece según su contenido hasta un máximo del 90 % del alto del viewport, sin dejar aire vacío en los modales pequeños
- **AND** el cuerpo se expande y el pie de acciones queda pegado al borde inferior de la hoja

#### Scenario: Espaciados alineados

- **WHEN** se abre un modal en móvil
- **THEN** la cabecera, el cuerpo y el pie comparten el mismo margen horizontal

#### Scenario: Formularios y confirmaciones

- **WHEN** cualquier diálogo de la aplicación se abre desde una pantalla móvil
- **THEN** usa la misma hoja inferior, incluidas altas, ediciones, confirmaciones, filtros y selectores

### Requirement: Niveles de componentes reutilizables

La librería SHALL organizar sus componentes en niveles (primitivos, compuestos, patrones y plantillas) y SHALL documentar el nivel de cada componente publicado.

#### Scenario: Clasificación al añadir un componente

- **WHEN** se añade un componente a la librería
- **THEN** se clasifica en un nivel y se declara qué consume de niveles inferiores

#### Scenario: Revisión de la librería

- **WHEN** se revisa el catálogo de componentes
- **THEN** no hay componente publicado sin nivel asignado

### Requirement: Composición por niveles

Las pantallas y los patrones SHALL componerse únicamente a partir de componentes de nivel igual o inferior, y MUST NOT reimplementar un componente existente de nivel inferior.

#### Scenario: Necesidad de un control básico

- **WHEN** una pantalla o patrón necesita un control básico
- **THEN** usa el componente publicado del nivel correspondiente

#### Scenario: Detección de duplicación funcional

- **WHEN** se detecta un componente que duplica funcionalidad existente
- **THEN** se consolida en el componente de nivel más bajo aplicable

### Requirement: Catálogo legible por agentes de IA

La librería SHALL mantener su catálogo (componente, nivel, props públicas, estados, cuándo usarlo y cuándo no) en la referencia legible por agentes de IA, y SHALL actualizarlo al añadir, cambiar o retirar un componente.

#### Scenario: Consulta de un componente por un agente

- **WHEN** un agente de IA necesita un componente
- **THEN** encuentra en la referencia su propósito, props y restricciones de uso

#### Scenario: Retiro o renombrado

- **WHEN** un componente se retira o renombra
- **THEN** la referencia se actualiza y señala la migración correspondiente

#### Scenario: Componente sin documentar

- **WHEN** se exporta un componente de `packages/ui` sin entrada en el catálogo
- **THEN** la suite de pruebas falla y el cambio no se puede dar por terminado

### Requirement: Tamaño único del calendario

Los calendarios embebidos en páginas SHALL usar el panel hundido común y la misma densidad compacta, con celdas de día cuadradas y cabecera de 24 px, en Pagos, el planner, el detalle de un movimiento, una recurrencia, un plan de cuotas y el rango de Movimientos. La rejilla SHALL ocupar el ancho disponible de su panel y mantener la proporción de 7 columnas × 6 filas, con celdas cuadradas siempre que el alto disponible lo permita.

#### Scenario: Calendarios de panel

- **WHEN** se comparan el calendario de Pagos con el del planner, el de un movimiento, una recurrencia o un plan de cuotas, y con el rango de Movimientos
- **THEN** las celdas y la cabecera miden lo mismo, cada celda de día es cuadrada y la rejilla conserva la proporción de 7 columnas × 6 filas

#### Scenario: Calendarios de panel sobre fondo hundido

- **WHEN** se abre Pagos, el planner, el detalle de un movimiento, una recurrencia o un plan de cuotas
- **THEN** el calendario se dibuja sobre la superficie hundida común, sin borde ni cabecera propia

#### Scenario: Calendario en una columna ancha

- **WHEN** el calendario se muestra en una columna de escritorio más ancha que la rejilla de referencia
- **THEN** la rejilla ocupa todo el ancho disponible del panel y las celdas siguen siendo cuadradas, sin aplanarse ni dejar márgenes artificiales

#### Scenario: Calendario en pantallas grandes

- **WHEN** la pantalla es grande y el panel ofrece más ancho
- **THEN** el tamaño de celda crece con el panel, la rejilla mantiene la misma proporción y no aparece un tope que la deje flotando

### Requirement: Cambio de vista con altura animada

El panel de pagos SHALL animar el cambio entre las vistas de calendario y lista ajustando la altura del contenedor con una transición breve y MUST desactivarla cuando la persona prefiere movimiento reducido.

#### Scenario: Cambio entre calendario y lista

- **WHEN** la persona alterna entre «Calendario» y «Lista» en el detalle de una recurrencia o de un plan de cuotas
- **THEN** la altura del panel y de la columna de detalle cambia de forma continua en lugar de saltar

### Requirement: Cierre único con la ✕ en los modales

Todo modal SHALL ofrecer un único botón de cierre en la cabecera, con etiqueta accesible «Cerrar» y un objetivo táctil de al menos 44 px. El pie MUST NOT repetir «Cancelar» o «Cerrar» como acción de cierre del modal; los botones que cancelan una confirmación o una edición inline dentro del modal MAY permanecer.

#### Scenario: Un solo cierre en la cabecera

- **WHEN** se abre cualquier modal o hoja de la aplicación
- **THEN** la cabecera muestra una ✕ de 44 px como único control de cierre y el pie no repite «Cancelar» ni «Cerrar»

#### Scenario: Cierre con la ✕

- **WHEN** la persona pulsa la ✕ de un modal con cambios sin guardar
- **THEN** el modal se cierra sin guardar y el foco vuelve al control que lo abrió

#### Scenario: Cancelar una confirmación interna

- **WHEN** una confirmación de borrado o una edición inline dentro del modal ofrece «Cancelar»
- **THEN** ese botón cancela solo la confirmación o la edición y el modal permanece abierto

### Requirement: Cambio de tamaño animado en las modales

Las modales que ajustan su alto al contenido SHALL animar el cambio de tamaño al cambiar de sección, mostrar errores o cargar contenido, manteniendo una altura explícita mientras están abiertas. La animación SHALL respetar `prefers-reduced-motion`.

#### Scenario: Cambio de pestaña dentro de una modal

- **WHEN** se cambia de apartado en una modal de contenido
- **THEN** el panel pasa de su alto anterior al nuevo con una transición de altura
- **AND** el cuerpo se desplaza por dentro si el contenido supera el alto máximo

#### Scenario: Hoja de contenido en móvil

- **WHEN** cambia el contenido de una hoja inferior en móvil
- **THEN** la hoja ajusta su alto hasta el máximo del 90 % del viewport y anima el cambio

#### Scenario: Movimiento reducido

- **WHEN** la persona tiene activada la preferencia de movimiento reducido
- **THEN** el cambio de alto es inmediato, sin animación

### Requirement: Cierre por arrastre de la hoja inferior en móvil

En vistas móviles, las hojas inferiores ancladas al borde SHALL poder cerrarse arrastrando el asa o la cabecera hacia abajo con el dedo. La hoja SHALL seguir el movimiento del puntero mientras se arrastra y SHALL cerrarse al soltar cuando el recorrido supere un cuarto de la altura del panel o la velocidad descendente sea alta; en caso contrario SHALL volver a su posición con una animación corta.

#### Scenario: Arrastre suficiente para cerrar

- **WHEN** en un viewport móvil la persona arrastra la cabecera de una hoja hacia abajo más de un cuarto de la altura del panel y suelta
- **THEN** la hoja se desplaza hasta salir y se cierra, como si se hubiera pulsado la ✕

#### Scenario: Gesto rápido y corto

- **WHEN** la persona arrastra la cabecera hacia abajo con un gesto rápido que no alcanza un cuarto de la altura del panel
- **THEN** la hoja se cierra por la velocidad del gesto

#### Scenario: Arrastre insuficiente

- **WHEN** la persona arrastra la cabecera hacia abajo despacio y suelta antes de un cuarto de la altura del panel
- **THEN** la hoja vuelve a su posición de reposo con una animación corta y permanece abierta

### Requirement: Ámbito y accesibilidad del arrastre

El gesto de cierre por arrastre SHALL ignorar los controles interactivos de la cabecera, MUST NOT activarse al arrastrar el cuerpo desplazable, MUST NOT aplicarse a los diálogos centrados en móvil ni a ningún diálogo en escritorio, y SHALL respetar `prefers-reduced-motion`.

#### Scenario: Arrastre desde el cuerpo

- **WHEN** la persona arrastra sobre el cuerpo desplazable de la hoja
- **THEN** el cuerpo se desplaza con normalidad y la hoja no se cierra

#### Scenario: Controles de la cabecera

- **WHEN** la persona pulsa la ✕ o el título de la cabecera y mueve el dedo ligeramente
- **THEN** el control responde como una pulsación normal y no se inicia un arrastre

#### Scenario: Fuera de móvil o en diálogo centrado

- **WHEN** la hoja se abre en un viewport de 768 px o más, o el diálogo usa `placement="center"` en móvil
- **THEN** el arrastre no cierra el diálogo y los cierres por ✕, Escape y scrim siguen siendo los únicos

#### Scenario: Movimiento reducido

- **WHEN** el sistema tiene activado `prefers-reduced-motion` y la persona cierra la hoja con un arrastre suficiente
- **THEN** la hoja se cierra sin animación de salida

### Requirement: Campos sin zoom automático en móvil

En dispositivos táctiles, los controles de formulario (`input`, `textarea` y `select`) SHALL renderizarse con un tamaño de fuente efectivo de al menos 16 px para evitar que el navegador aplique zoom al enfocarlos. La aplicación MUST NOT deshabilitar el zoom del usuario ni fijar `maximum-scale=1`.

#### Scenario: Enfoque de un campo en móvil

- **WHEN** en un dispositivo táctil la persona enfoca un campo de texto de cualquier formulario
- **THEN** el campo tiene un `font-size` efectivo de al menos 16 px y el navegador no cambia la escala del viewport

#### Scenario: Zoom de accesibilidad

- **WHEN** la persona hace zoom manual sobre la aplicación en móvil
- **THEN** el zoom sigue permitido y la escala del viewport no está bloqueada

### Requirement: Overlays adaptados al teclado virtual

Los diálogos y hojas inferiores SHALL ajustar su altura al viewport visual cuando el teclado virtual está abierto y SHALL mantener visible el campo enfocado dentro de su contenido desplazable. Al cerrarse el teclado SHALL recuperar su altura máxima habitual.

#### Scenario: Hoja inferior con el teclado abierto

- **WHEN** se abre una hoja inferior en móvil y la persona enfoca un campo de texto
- **THEN** la hoja se ancla al borde inferior del viewport visible y su contenido sigue siendo desplazable hasta el campo enfocado

#### Scenario: Diálogo centrado con el teclado abierto

- **WHEN** se abre un diálogo centrado en móvil y la persona enfoca un campo de texto
- **THEN** el diálogo cabe en el viewport visible y el campo enfocado permanece a la vista

#### Scenario: Teclado cerrado

- **WHEN** el teclado virtual se cierra con la hoja o el diálogo abierto
- **THEN** el overlay recupera su altura máxima y su posición habituales
