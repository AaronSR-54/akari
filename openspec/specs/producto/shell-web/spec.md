# Producto · Shell Web Specification

## Purpose

Define la estructura de navegación y el comportamiento responsive de la aplicación web de akari para que todas las pantallas compartan shell, contexto de ubicación y patrones de interacción consistentes. Incluye la fijación de la navegación, la cabecera de acciones, la identidad de la persona y la separación con el contenido.

## Requirements

### Requirement: Navegación principal de escritorio

La aplicación web SHALL ofrecer una navegación principal persistente en escritorio con los destinos Resumen, Movimientos, Grupos y Pagos, y SHALL indicar el destino activo. MUST NOT incluir «Ajustes» como destino de la navegación principal. La expansión transitoria por hover o foco SHALL superponerse al contenido con sombra y atenuación sin alterar el ancho del área principal; la expansión fijada SHALL reservar el ancho completo y redimensionar el contenido. En la sidebar, la lista de destinos SHALL quedar centrada verticalmente en el espacio entre el logotipo y el acceso al perfil.

#### Scenario: Destino activo

- **WHEN** la persona navega a cualquier sección principal
- **THEN** el shell marca esa sección como activa de forma textual y visual, no solo por color

#### Scenario: Destino de pagos

- **WHEN** la persona abre `/pagos` desde cualquier variante de la navegación principal
- **THEN** «Pagos» aparece como destino con el estado activo
- **AND** la navegación conserva el resto de destinos y el acceso al avatar

#### Scenario: Sidebar compacta y expandida

- **WHEN** la ventana está en escritorio
- **THEN** la sidebar arranca compacta, se expande con hover o con el control dedicado y se colapsa al salir o al usar el control

#### Scenario: Centrado vertical de los destinos laterales

- **WHEN** la sidebar está expandida o compacta
- **THEN** la lista de destinos queda centrada verticalmente entre el logotipo y el perfil, sin pegarse a la parte superior

#### Scenario: Expansión de la sidebar sin desplazar el contenido

- **WHEN** la persona hace hover sobre la sidebar compacta y esta pasa a la vista expandida sin fijarla
- **THEN** el panel se dibuja sobre el contenido con sombra pronunciada y una atenuación ligera, y el área principal conserva el mismo ancho y posición que en estado compacto

#### Scenario: Sidebar fijada abierta

- **WHEN** la persona usa el control para fijar la sidebar en la vista expandida
- **THEN** el shell reserva 240 px para la navegación, el contenido se redimensiona para verse entero y no aparece la atenuación

#### Scenario: Colapso tras la expansión superpuesta

- **WHEN** la persona retira el puntero de la sidebar expandida sin haber fijado el panel
- **THEN** la sidebar vuelve a la vista compacta, desaparecen la sombra pronunciada y la atenuación, y el contenido recupera su ancho sin desplazarse

#### Scenario: Navegación exclusiva

- **WHEN** se muestra la sidebar
- **THEN** no se muestra simultáneamente el header superior alternativo como segunda navegación principal

#### Scenario: Sin acceso duplicado a ajustes

- **WHEN** se muestra cualquiera de las variantes de la navegación principal
- **THEN** no aparece «Ajustes» como destino de esa navegación

#### Scenario: Cuatro destinos en todas las variantes

- **WHEN** se comparan la sidebar, la cabecera superior y la barra inferior móvil
- **THEN** las cuatro ofrecen exactamente Resumen, Movimientos, Grupos y Pagos
- **AND** ninguna añade ni omite destinos respecto a las demás

### Requirement: Acceso a las cuentas sin destino en la navegación

La navegación principal MUST NOT incluir «Cuentas» como destino en ninguna de sus variantes. Las cuentas SHALL seguir siendo alcanzables desde el panel de Cuentas del resumen, el buscador global y los enlaces contextuales de movimiento, cuota, recurrencia y avisos.

#### Scenario: Sin destino de cuentas en ninguna variante

- **WHEN** se revisan la sidebar de escritorio, la cabecera superior y la barra inferior móvil
- **THEN** ninguna variante muestra un destino «Cuentas»
- **AND** ninguna de esas variantes enlaza a `/cuentas/{id}`

#### Scenario: Las cuentas se abren desde el resumen

- **WHEN** hay al menos una cuenta activa y la persona abre el resumen
- **THEN** el panel de Cuentas lista todas las cuentas con su saldo
- **AND** cada bloque abre el detalle de su cuenta

#### Scenario: Las cuentas se encuentran por el buscador

- **WHEN** la persona escribe el nombre de una cuenta en el buscador global
- **THEN** el resultado abre el detalle de esa cuenta

#### Scenario: Sin cuentas activas

- **WHEN** no hay ninguna cuenta activa y la persona abre el resumen
- **THEN** el resumen muestra su estado vacío con la acción de añadir la primera cuenta
- **AND** no aparece ningún destino de cuentas en la navegación

### Requirement: Destino activo de las rutas de cuenta

La ruta `/cuentas/{id}` SHALL mostrar «Resumen» como destino activo de la navegación principal en todas sus variantes, sin un destino propio de cuentas. Ningún otro destino SHALL quedar activo en esa ruta. La edición y el borrado de una cuenta SHALL ocurrir en un modal sobre el detalle, sin cambiar de ruta.

#### Scenario: Detalle de una cuenta

- **WHEN** la persona abre el detalle de una cuenta
- **THEN** «Resumen» aparece como destino activo con `aria-current`
- **AND** no existe un destino de cuentas que pueda quedar activo

#### Scenario: Edición de una cuenta

- **WHEN** la persona abre la edición de una cuenta desde el detalle
- **THEN** el modal se abre sin cambiar la ruta y «Resumen» sigue siendo el destino activo

#### Scenario: Mismo destino en todas las variantes

- **WHEN** se compara el estado activo de la sidebar, la cabecera superior y la barra inferior móvil con una ruta de cuenta abierta
- **THEN** las cuatro variantes marcan «Resumen» como activo

#### Scenario: Rutas sin destino propio

- **WHEN** la persona abre una ruta que no pertenece a ningún destino, como `/ajustes` o `/preguntas`
- **THEN** ningún destino aparece como activo
- **AND** la navegación sigue visible y operable

### Requirement: Header superior alternativo

La aplicación web SHALL usar la barra lateral como navegación de escritorio por defecto y MUST NOT ofrecer un control para cambiar a la cabecera superior desde Ajustes. La cabecera superior SHALL seguir existiendo como variante interna del shell para resultados de pruebas y usos futuros, sin duplicar pantallas.

#### Scenario: Cambio de shell

- **WHEN** se activa el shell con header superior
- **THEN** las mismas pantallas y rutas siguen funcionando y solo el destino activo aparece resaltado

#### Scenario: Sin selector de navegación

- **WHEN** se abre Ajustes
- **THEN** Apariencia solo ofrece el tema y no muestra ningún control de navegación de escritorio
- **AND** el escritorio usa la barra lateral

#### Scenario: Variante interna

- **WHEN** el shell arranca con una variante de escritorio distinta de la barra lateral, como en una prueba
- **THEN** la cabecera superior sigue renderizando las mismas rutas y pantallas
- **AND** el destino activo se marca igual que en la barra lateral

### Requirement: Comportamiento responsive

La aplicación web SHALL reorganizar navegación y contenido según breakpoints de escritorio, tablet y móvil sin perder funcionalidad ni contenido, con la barra lateral fija desde 1024 px, la cabecera superior del escritorio entre 768 y 1023 px y la navegación superior y barra inferior en móvil.

#### Scenario: Escritorio

- **WHEN** el ancho de la ventana es mayor o igual que 1024 px
- **THEN** se muestra la navegación lateral y el contenido usa el layout de escritorio

#### Scenario: Tablet

- **WHEN** el ancho de la ventana está entre 768 y 1023 px
- **THEN** se muestra la cabecera superior del escritorio con sus cuatro destinos, buscador, avisos y avatar
- **AND** la sidebar y la cabecera fija de escritorio no se muestran

#### Scenario: Móvil web

- **WHEN** el ancho es menor que el breakpoint móvil
- **THEN** la navegación pasa a una barra inferior flotante, separada de los bordes del viewport, el contenido a una columna y los controles mantienen objetivos táctiles de 44 px
- **AND** la cabecera superior móvil sigue mostrando título, búsqueda y avisos

#### Scenario: Sin desbordamiento

- **WHEN** se reduce el ancho de la ventana hasta el mínimo soportado
- **THEN** no aparece desplazamiento horizontal de página y el contenido sigue siendo legible

### Requirement: Header de escritorio en el tramo tablet

Entre 768 y 1023 px la aplicación SHALL usar la variante header del escritorio, `HeaderNav`, en lugar de la sidebar: la misma barra superior con marca, los cuatro destinos, buscador, avisos y avatar. La sidebar y la cabecera fija de escritorio SHALL reservarse a partir de 1024 px. En tablet el título de la sección SHALL mostrarse en el contenido, el `main` SHALL arrancar al menos 24 px por debajo de la barra y el contenido MUST NOT aplicar la máscara del escritorio. No SHALL existir una cabecera específica de tablet.

#### Scenario: Navegación de tablet

- **WHEN** la ventana mide entre 768 y 1023 px
- **THEN** la barra del header es visible con Resumen, Movimientos, Grupos, Pagos, buscador, avisos y avatar
- **AND** la sidebar y la cabecera fija de escritorio no son visibles
- **AND** no aparece desplazamiento horizontal

#### Scenario: Título y contenido en tablet

- **WHEN** se abre una página con la barra del header visible
- **THEN** el título de la sección se muestra en el contenido y ninguna cabecera fija lo duplica
- **AND** el primer bloque empieza al menos 24 px por debajo de la barra
- **AND** el contenido no aplica la máscara del escritorio

#### Scenario: Escritorio recupera la sidebar

- **WHEN** la ventana alcanza 1024 px
- **THEN** la barra del header desaparece (salvo en la variante `header`) y aparecen la sidebar y la cabecera fija de escritorio
- **AND** el título vuelve a ocultarse en el contenido para mostrarse solo en la cabecera

### Requirement: Rutas, deep links y contexto

Cada pantalla principal SHALL tener una ruta estable y un título de página único, incluida la vista de planificación dentro de Pagos, y SHALL conservar el contexto de navegación al abrir enlaces directos. El detalle de un movimiento SHALL abrirse con su identificador en `/movimientos/<id>`.

#### Scenario: Enlace directo a una cuenta

- **WHEN** se abre la URL de una cuenta o un gasto grupal
- **THEN** la aplicación carga ese recurso, marca la sección correspondiente y permite volver a su listado

#### Scenario: Enlace directo a la planificación

- **WHEN** se abre `/pagos/planificacion?mes=2026-12`
- **THEN** la aplicación carga ese mes y el título de página es «Pagos»
- **AND** la pestaña «Planificación» aparece seleccionada y el destino «Pagos» sigue activo en la navegación principal
- **AND** la navegación principal conserva sus cuatro destinos

#### Scenario: Cambio entre las vistas de Pagos

- **WHEN** la persona cambia entre «Programados» y «Planificación»
- **THEN** la cabecera y el selector de vistas se mantienen en su sitio y la píldora se desliza hasta la vista elegida
- **AND** el contenido entra desde el lado de la vista destino, sin que la página se recargue ni el selector desaparezca
- **AND** con movimiento reducido el cambio es inmediato y conserva el estado seleccionado

#### Scenario: Enlace directo a un movimiento

- **WHEN** se abre `/movimientos/<id>`
- **THEN** la aplicación abre el detalle de ese movimiento
- **AND** el título de página sigue siendo «Movimientos»

#### Scenario: Título estable tras una carga profunda

- **WHEN** se abre un enlace profundo a una cuenta y la pantalla ya muestra su nombre
- **THEN** el título del documento muestra ese nombre seguido de «· akari»
- **AND** no vuelve al título por defecto de la aplicación tras la hidratación o un refresco de datos

#### Scenario: Ruta inexistente

- **WHEN** se abre una ruta que no existe
- **THEN** se muestra un estado de página no encontrada con una acción para volver al resumen

### Requirement: Atajos de teclado

La aplicación web SHALL soportar atajos para buscar, cerrar overlays y navegar con foco visible, documentados en la propia interfaz.

#### Scenario: Búsqueda rápida

- **WHEN** la persona pulsa el atajo de búsqueda
- **THEN** el foco pasa al buscador global y el resto de la pantalla conserva su estado

#### Scenario: Cierre con Escape

- **WHEN** hay un overlay abierto y se pulsa Escape
- **THEN** el overlay se cierra y el foco vuelve al control de origen

### Requirement: Resultados de movimiento en el buscador global

El buscador global SHALL mostrar hasta cuatro movimientos cuyo concepto coincida con la búsqueda y, al seleccionar uno, SHALL abrir el detalle de ese movimiento en `/movimientos/<id>` cerrando el diálogo de búsqueda. MUST NOT llevar a la lista de movimientos sin filtrar.

#### Scenario: Seleccionar un movimiento buscado

- **WHEN** la persona escribe un concepto en el buscador global y pulsa uno de los movimientos que aparecen en los resultados
- **THEN** el diálogo de búsqueda se cierra y se abre el detalle de ese movimiento en `/movimientos/<id>`
- **AND** el detalle muestra el movimiento seleccionado, no la lista completa de movimientos
- **AND** el título de página sigue siendo «Movimientos»

#### Scenario: Sin coincidencias de movimiento

- **WHEN** la persona escribe un texto que no coincide con el concepto de ningún movimiento
- **THEN** la sección de movimientos no aparece y el resto de secciones sigue mostrando sus coincidencias o el estado sin resultados

### Requirement: Estados de página del shell

El shell SHALL mostrar estados de carga, vacío, error y datos insuficientes sin romper la navegación disponible. El estado de carga SHALL ser la pantalla de carga de marca definida en este capability, tanto en el arranque como dentro del contenido.

#### Scenario: Error de una sección

- **WHEN** una sección no puede cargar sus datos
- **THEN** muestra un mensaje comprensible, una acción de reintento y mantiene la navegación principal operativa

#### Scenario: Carga inicial

- **WHEN** una vista está cargando sus datos
- **THEN** muestra la pantalla de carga integrada en el área de contenido, sin tapar la navegación ni bloquear la interacción del shell, y la sustituye por el contenido cuando está lista

### Requirement: Navegación fija durante el scroll y el overscroll

La navegación principal SHALL permanecer en una posición fija mientras se desplaza el contenido, sin animaciones inducidas por el scroll o el rebote elástico. La barra superior de acciones de la variante sidebar SHALL permanecer pegada al borde superior del viewport tanto en reposo como al hacer scroll.

#### Scenario: Scroll con trackpad

- **WHEN** la persona desplaza el contenido con el trackpad, incluido el rebote elástico al llegar al inicio o al final
- **THEN** la sidebar conserva su posición vertical y la barra de acciones permanece en el borde superior, sin ninguna animación de subida o bajada

#### Scenario: Sin salto al empezar el scroll

- **WHEN** la página está en el inicio y la persona empieza a desplazarla
- **THEN** la barra de acciones ya está pegada al borde superior, no cambia de posición y el contenido no asoma por encima

#### Scenario: Cabecera superior siempre visible

- **WHEN** se recorre una página larga hasta el final y se vuelve al inicio
- **THEN** la barra superior de la variante sidebar con el título de la sección, el buscador y el botón de avisos sigue visible y pegada al borde superior

#### Scenario: Rebote elástico contenido

- **WHEN** el documento recibe un gesto de overscroll en el borde superior o inferior
- **THEN** el rebote no arrastra la navegación y el desplazamiento normal del contenido sigue funcionando

#### Scenario: Ambas variantes del shell

- **WHEN** el shell usa sidebar o cabecera superior como navegación principal
- **THEN** la navegación principal permanece fija en ambos casos, `HeaderNav` ocupa el borde superior desde el reposo y no aparece una segunda navegación duplicada

### Requirement: Cabecera con título y subtítulo en sidebar

La variante sidebar SHALL mostrar en la cabecera fija `DesktopHeader`, como único encabezado visible en escritorio, el título de la sección (`h1`) y, cuando la pantalla lo defina, su subtítulo (`meta`/`description`). Una pantalla MAY omitir el subtítulo para dejar el `h1` centrado verticalmente en la cabecera. El contenido MUST NOT repetir ninguno de los dos en escritorio; `actions` y `breadcrumbs` permanecen en el contenido. El resumen SHALL mostrar su saludo como `h1` en el cuerpo en móvil, sin subtítulo; las demás pantallas MAY ocultar su bloque de título/subtítulo en móvil cuando esa información ya esté presente en el cuerpo. La variante header MUST NOT mostrar una barra secundaria de título; `HeaderNav` SHALL seguir siendo la única barra superior.

#### Scenario: Sidebar con título y subtítulo en la cabecera

- **WHEN** se abre una página como Movimientos o Ajustes con la navegación lateral en escritorio
- **THEN** la cabecera muestra a la izquierda el título y debajo el subtítulo, a la derecha el buscador y el botón de avisos, y existe un único `h1` visible en la página

#### Scenario: Cabecera con el título solo

- **WHEN** se abre el resumen con la navegación lateral en escritorio
- **THEN** la cabecera muestra únicamente el saludo como `h1`, centrado verticalmente y sin subtítulo debajo
- **AND** el buscador y el botón de avisos siguen a la derecha y el `h1` sigue siendo el único visible en la página

#### Scenario: Pagos sin subtítulo en la cabecera

- **WHEN** se abre `/pagos` en escritorio, tanto con la variante sidebar como con la variante header del shell
- **THEN** la cabecera muestra únicamente «Pagos» como `h1`, centrado verticalmente y sin subtítulo descriptivo debajo
- **AND** el hero del compromiso mensual, el filtro por tipo y el calendario siguen visibles en el cuerpo

#### Scenario: Sin encabezado duplicado en el contenido

- **WHEN** el shell está en modo sidebar y la ventana está en breakpoint de escritorio
- **THEN** el encabezado del contenido no repite el título ni el subtítulo y conserva `actions` y `breadcrumbs`

#### Scenario: Título y subtítulo dinámicos en la cabecera

- **WHEN** se abre una cuenta, un grupo o una pantalla con título y subtítulo dinámicos en vista sidebar
- **THEN** la cabecera muestra los mismos valores que antes mostraba el contenido y el `document.title` no cambia

#### Scenario: Tablet y móvil sin cambios

- **WHEN** la ventana está en móvil con la navegación lateral configurada
- **THEN** el título sigue mostrándose solo en el contenido y ninguna cabecera secundaria duplica el `h1`
- **AND** en móvil el resumen muestra su saludo como `h1` en el cuerpo, sin subtítulo, porque la fecha y el número de cuentas ya están en el cuerpo

#### Scenario: Páginas de navegación sin título en móvil

- **WHEN** la ventana está en móvil y se abre Movimientos o Grupos
- **THEN** el título de la sección no se renderiza en el contenido porque la navegación ya nombra el destino
- **AND** las acciones de la pantalla siguen visibles en móvil

#### Scenario: Páginas fuera de la navegación conservan el título

- **WHEN** se abre una pantalla que no está en la navegación, como una cuenta, un grupo, un formulario, Preguntas rápidas o Ajustes desde el avatar
- **THEN** el título sigue visible en móvil y escritorio
- **AND** el contexto que antes era subtítulo de la cabecera se muestra en el cuerpo con la misma tipografía que el resumen

#### Scenario: Variante header sin barra de subtítulo

- **WHEN** el shell usa la cabecera superior como navegación principal
- **THEN** solo existe `HeaderNav` en la parte superior, sin una segunda barra con el título y sin buscador ni avisos duplicados

#### Scenario: Contenido sin asomar por encima

- **WHEN** se hace scroll en una página larga con la navegación lateral
- **THEN** ningún encabezado del contenido queda visible por encima de la barra de título pegada al borde superior

### Requirement: Separación entre la cabecera y el contenido

La cabecera superior y el primer bloque del contenido SHALL mantener la misma separación vertical en todas las pantallas, tomando como referencia el Resumen. En la variante sidebar el contenido SHALL empezar bajo la cabecera fija con el mismo hueco que el Resumen; en la variante header SHALL empezar a ras de la barra superior. El Resumen SHALL conservar 32 px de padding inferior y llegar al borde inferior del viewport; el detalle mantiene su cierre de columnas. El marco MUST NOT recortar el desbordamiento.

#### Scenario: Título con aire bajo la cabecera

- **WHEN** se abre una página como Ajustes con la cabecera visible, en móvil
- **THEN** el primer bloque del contenido empieza con la misma separación que en el Resumen

#### Scenario: Contenido a sangre bajo la cabecera en desktop

- **WHEN** se abre el resumen, el detalle de una cuenta, Pagos o cualquier otra pantalla en desktop con la navegación lateral
- **THEN** el primer bloque empieza con el mismo hueco respecto a la cabecera fija que en el Resumen
- **AND** el contenido no queda tapado por la cabecera

#### Scenario: Contenido con aire en el resto de páginas de desktop

- **WHEN** se abre una página como Ajustes en desktop con la navegación lateral
- **THEN** el primer bloque empieza con el mismo hueco que el Resumen, sin un padding adicional por página

#### Scenario: Al hacer scroll

- **WHEN** la persona desplaza el contenido
- **THEN** la separación forma parte del contenido, la cabecera sigue pegada arriba y su altura no cambia

#### Scenario: Aire inferior en el resumen

- **WHEN** se llega al final del scroll en el resumen de desktop
- **THEN** `<main>` conserva 32 px de padding inferior y el último bloque queda separado del borde
- **AND** `<main>` ocupa el alto del viewport hasta su borde inferior

#### Scenario: Columnas del detalle alineadas

- **WHEN** se llega al final del scroll en el detalle de una cuenta en desktop
- **THEN** las dos columnas terminan alineadas y el último panel no queda por debajo de la columna izquierda

#### Scenario: El shell no recorta el desbordamiento

- **WHEN** se abre el resumen en desktop con la navegación lateral
- **THEN** el marco del shell no aplica `overflow: clip` y mantiene el desbordamiento visible
- **AND** `<main>` conserva el scroll interno, el documento no scrollea y no aparece desbordamiento horizontal

### Requirement: Desvanecido del contenido bajo la cabecera de escritorio

La cabecera fija de la variante sidebar SHALL ser siempre transparente, sin fondo, desenfoque ni sombra. El contenido que pasa bajo ella SHALL ocultarse con una `mask-image` sobre el contenedor de scroll y SHALL reaparecer con un desvanecido de 16 px justo debajo de su borde inferior. El contenido SHALL arrancar 16 px por debajo de la cabecera para que nada quede atenuado en reposo, y el título SHALL conservar su sangrado alineado con el contenido, colapsada o fijada la sidebar.

#### Scenario: Cabecera y contenido en reposo

- **WHEN** el contenido interno está en la parte superior y todavía no se ha desplazado
- **THEN** la cabecera de la variante sidebar no muestra fondo, desenfoque ni sombra
- **AND** el primer bloque del contenido empieza 16 px por debajo de la cabecera, completamente opaco
- **AND** el título, el buscador y el botón de avisos siguen visibles y pegados al borde superior

#### Scenario: Contenido desvanecido al hacer scroll

- **WHEN** el contenido se desplaza por debajo de la cabecera
- **THEN** el contenido se oculta bajo la cabecera y se revela con un desvanecido de 16 px en su borde inferior
- **AND** la cabecera sigue sin fondo, desenfoque ni sombra
- **AND** la sidebar permanece por encima del contenido y el título conserva su sangrado, tanto con la sidebar colapsada como fijada

#### Scenario: Vuelta al inicio sin salto

- **WHEN** el contenido vuelve a la parte superior
- **THEN** el primer bloque vuelve a quedar completamente opaco en su posición
- **AND** la cabecera conserva su altura y posición sin provocar saltos de layout

### Requirement: Identidad única en la navegación de escritorio

La variante de sidebar SHALL mostrar el avatar de la persona una sola vez, en el pie de la sidebar, y MUST NOT duplicarlo en la cabecera superior. La variante de header SHALL mostrarlo una sola vez en la navegación superior. El avatar SHALL servir como acceso a `/ajustes` en todas las variantes del shell y SHALL conservar el nombre accesible de la persona.

#### Scenario: Sidebar visible

- **WHEN** el shell usa la sidebar como navegación principal
- **THEN** solo hay un avatar visible, situado en el pie de la sidebar, y la cabecera superior muestra el buscador y el botón de avisos sin repetir la identidad

#### Scenario: Header superior

- **WHEN** el shell usa la cabecera superior como navegación principal
- **THEN** solo hay un avatar visible y está en la navegación superior

#### Scenario: Etiqueta accesible

- **WHEN** se inspecciona el avatar visible
- **THEN** conserva el nombre accesible de la persona, no se elimina del árbol de accesibilidad y su control de acceso anuncia que abre ajustes

#### Scenario: Acceso a ajustes desde la identidad

- **WHEN** la persona activa el avatar visible en sidebar, header o móvil
- **THEN** la aplicación abre `/ajustes` y muestra el panel con la sección de perfil

### Requirement: Tamaños unificados de la navegación

El shell SHALL usar una misma escala de tamaños para el logotipo, los ítems de navegación y el avatar en todas sus variantes, de modo que cambiar entre sidebar y header no altere esas dimensiones.

#### Scenario: Tamaños en escritorio

- **WHEN** se compara la sidebar expandida con `HeaderNav` en escritorio
- **THEN** ambos muestran el logotipo expandido a 32 px, los ítems de navegación con altura de 44 px y el avatar a 40 px

#### Scenario: Tamaños en móvil

- **WHEN** se muestra la barra superior y la barra inferior en móvil
- **THEN** el avatar de la barra superior mide 40 px y los destinos de la barra inferior mantienen un objetivo táctil de al menos 44 px

#### Scenario: Identidad sin duplicados

- **WHEN** se unifican los tamaños de la navegación
- **THEN** sigue apareciendo un único avatar por variante y el logotipo conserva su etiqueta accesible

### Requirement: Panel unificado de perfil y ajustes

La ruta `/ajustes` SHALL ser la única superficie de perfil y ajustes, y SHALL mostrar y permitir editar el nombre de la persona junto a la configuración local sin introducir autenticación, cifrado ni sincronización. La tarjeta de perfil SHALL mostrar el estado de cuenta y sincronización, la divisa principal, el día de ingreso principal y el correo cuando haya cuenta conectada, además del QR de contacto propio que abre su detalle al pulsarlo.

#### Scenario: Identidad en el panel

- **WHEN** se abre `/ajustes` desde el avatar del shell
- **THEN** el panel muestra una sección de perfil con la misma identidad que muestra el shell y conserva las opciones de datos locales existentes

#### Scenario: Edición del nombre

- **WHEN** se guarda un nombre válido desde la sección de perfil
- **THEN** el panel, el avatar de todas las variantes del shell y el saludo del resumen muestran el nombre guardado sin salir de la aplicación

#### Scenario: Invitación de contacto en la tarjeta de usuario

- **WHEN** se consulta la tarjeta de perfil en `/ajustes`
- **THEN** muestra solo el QR de contacto propio; al pulsarlo se abre el detalle con el QR grande, el código numérico y la acción de copiarlo
- **AND** junto al nombre aparece un badge con el estado de cuenta y, cuando aplica, el detalle de cambios pendientes o última sincronización
- **AND** la tarjeta muestra divisa principal, día de ingreso principal y correo solo si hay cuenta conectada, sin subtítulo ni bloques densos de cuenta o sincronización
- **AND** editar el nombre del perfil actualiza el nombre accesible y el contenido del QR sin recargar la página

#### Scenario: Perfil fijo y apartados con scroll

- **WHEN** se abre `/ajustes` en escritorio
- **THEN** la tarjeta de perfil queda en la columna izquierda, siempre visible, y los demás apartados se apilan en una única columna derecha con scroll propio
- **AND** al desplazar la columna derecha la tarjeta de perfil no se mueve
- **AND** en móvil ambas columnas se apilan y el scroll sigue siendo el de la página

#### Scenario: Identidad sin credenciales

- **WHEN** se consulta o edita la sección de perfil
- **THEN** la aplicación no pide credenciales ni envía datos a un servidor, y la identidad sigue siendo local al dispositivo

### Requirement: Título de la ruta de ajustes

La ruta `/ajustes` SHALL usar «Ajustes» como título de página y SHALL describir en el cuerpo que el panel reúne el perfil y los datos guardados en el dispositivo; la cabecera MUST NOT mostrar subtítulo.

#### Scenario: Título en la cabecera

- **WHEN** se abre `/ajustes` con la navegación lateral en escritorio
- **THEN** la cabecera muestra «Ajustes» como único `h1` visible y sin subtítulo, y el cuerpo menciona el perfil y los datos locales

#### Scenario: Título en móvil

- **WHEN** se abre `/ajustes` en móvil
- **THEN** el contenido muestra «Ajustes» como título con la separación mínima respecto a la barra superior

### Requirement: Afordancia del acceso desde la identidad

El control de identidad del shell SHALL mostrar un cambio visual al pasar el puntero y SHALL ofrecer un tooltip que identifique el destino «Ajustes», sin perder el foco visible por teclado ni el nombre accesible de la persona.

#### Scenario: Hover sobre el avatar

- **WHEN** la persona sitúa el puntero sobre el avatar en cualquier variante del shell
- **THEN** el control cambia de fondo y muestra el tooltip «Ajustes», haciendo perceptible que es pulsable

#### Scenario: Navegación por teclado

- **WHEN** la persona llega al avatar con el teclado
- **THEN** conserva el anillo de foco y su nombre accesible, y al activarlo abre `/ajustes`

### Requirement: Barra inferior flotante en móvil

En el breakpoint móvil la navegación principal SHALL mostrarse como una superficie flotante y elevada, separada de los bordes inferior y laterales, sin una franja opaca que cruce todo el ancho. SHALL conservar los destinos Resumen, Movimientos, Grupos y Pagos, la acción «Añadir movimiento», el destino activo con `aria-current` y un objetivo táctil de al menos 44 px por destino.

#### Scenario: Superficie flotante

- **WHEN** se abre cualquier pantalla de la aplicación en móvil
- **THEN** la navegación inferior aparece separada de los bordes del viewport, con esquinas redondeadas, sombra y fondo difuminado, sin borde superior que ocupe todo el ancho

#### Scenario: Alineada con el contenido

- **WHEN** se abre una pantalla en móvil
- **THEN** la barra flotante ocupa el mismo ancho que el área de contenido, alineada con sus bordes laterales, sin un tope que la estreche en pantallas anchas

#### Scenario: Destinos y acción central

- **WHEN** la persona usa la navegación inferior flotante
- **THEN** siguen disponibles los destinos Resumen, Movimientos, Grupos y Pagos, y la acción «Añadir movimiento» abre la creación de movimiento
- **AND** la acción central queda entre «Movimientos» y «Grupos»

#### Scenario: Reparto en dos columnas

- **WHEN** la barra inferior muestra sus cuatro destinos en móvil
- **THEN** «Resumen» y «Movimientos» ocupan la columna izquierda y «Grupos» y «Pagos» la derecha, separadas por la acción central
- **AND** el destino activo se expande al doble que su vecino dentro de su columna, como antes de retirar «Cuentas»

#### Scenario: Capacidad para más destinos

- **WHEN** la barra recibe un destino adicional
- **THEN** la píldora indicadora reparte los huecos entre todos los destinos y la acción central, solo se muestra la etiqueta del destino activo, las etiquetas ocultas conservan su hueco y ninguna etiqueta visible desborda ni provoca scroll horizontal a 320 px

#### Scenario: Etiqueta del activo e iconos fijos

- **WHEN** cambia el destino activo en móvil
- **THEN** la etiqueta del nuevo activo aparece con una transición de opacidad, la del anterior se oculta sin dejar de ocupar su espacio, el centro de todos los iconos permanece en la misma posición y cada icono sigue centrado verticalmente en su hueco

#### Scenario: Destino activo

- **WHEN** la persona navega a una sección principal en móvil
- **THEN** el destino correspondiente queda marcado con `aria-current`, se expande al doble que su vecino dentro de su columna lateral y una píldora redonda cubre ese ancho sin tocar el botón central; el icono se eleva con una transición mientras la etiqueta permanece en su sitio, sin mover el contenido ni duplicar la navegación

#### Scenario: Objetivos táctiles

- **WHEN** se mide cada enlace de la barra inferior flotante en móvil
- **THEN** su altura es de al menos 44 px y la barra no produce desplazamiento horizontal de página

#### Scenario: Area segura del dispositivo

- **WHEN** el dispositivo expone un margen inferior de área segura
- **THEN** la barra respeta ese margen y no queda cortada ni solapa los controles del sistema

#### Scenario: Contenido no tapado

- **WHEN** se recorre una página larga hasta el final en móvil
- **THEN** el último bloque de contenido queda por encima de la barra flotante y no queda oculto tras ella

#### Scenario: Estable durante el scroll

- **WHEN** la persona desplaza el contenido o el documento recibe un rebote elástico
- **THEN** la barra flotante conserva su posición, sin animaciones inducidas por el scroll

#### Scenario: Solo en móvil

- **WHEN** la ventana alcanza el breakpoint de escritorio (768 px)
- **THEN** la barra inferior flotante desaparece y la navegación superior ocupa su lugar sin destinos duplicados

### Requirement: Cabecera móvil transparente con acciones

En el breakpoint móvil la cabecera superior SHALL ser transparente, sin fondo opaco ni borde inferior, y SHALL mostrar el logotipo a la izquierda y las acciones de búsqueda, avisos y avatar a la derecha. El avatar SHALL seguir abriendo `/ajustes` y la campana SHALL abrir el panel de avisos. Cada acción SHALL mantener un objetivo táctil de al menos 44 px.

#### Scenario: Estado en reposo

- **WHEN** se abre una pantalla en móvil con el contenido en la parte superior
- **THEN** la cabecera muestra el logotipo a la izquierda y buscador, avisos y avatar a la derecha, sin fondo opaco ni borde que la separe del contenido

#### Scenario: Acciones disponibles

- **WHEN** la persona activa las acciones de la cabecera móvil
- **THEN** el buscador se abre, la campana abre el panel de avisos y el avatar abre `/ajustes`, sin destinos duplicados en la navegación

#### Scenario: Objetivos táctiles en la cabecera

- **WHEN** se mide cada control de la cabecera móvil
- **THEN** todos tienen al menos 44 px de altura y no aparece desplazamiento horizontal

#### Scenario: Agrupación visual de los iconos

- **WHEN** se comparan las separaciones entre los controles de la cabecera móvil
- **THEN** el hueco entre los glifos de búsqueda y avisos no es mayor que el hueco entre el glifo de avisos y el avatar sólido, con las tres separaciones equilibradas y sin reducir el tamaño de los botones

### Requirement: Alineación vertical de la cabecera móvil

En el breakpoint móvil, el logotipo o la vuelta y el grupo de acciones de búsqueda, avisos y avatar SHALL compartir el mismo centro vertical dentro de la barra superior, sin desplazar la cabecera ni cambiar el tamaño de los controles. La píldora que aparece al hacer scroll SHALL envolver las acciones sin moverlas de su centro vertical.

#### Scenario: Marca y acciones centradas

- **WHEN** se compara el centro vertical del logotipo o de la vuelta con el del grupo de acciones en cualquier pantalla móvil
- **THEN** ambos centros coinciden con el centro vertical de la barra superior
- **AND** la barra mide 72 px de alto más el área segura superior, aplicada como padding de la cabecera para que la marca y las acciones no queden pegadas al borde ni se desalineen con notch
- **AND** los controles conservan su objetivo táctil de al menos 44 px y no aparece desplazamiento horizontal

#### Scenario: Píldora sin desplazar las acciones

- **WHEN** la píldora aparece tras desplazar el contenido
- **THEN** envuelve las acciones sin moverlas verticalmente ni cambiar el centro de los controles respecto a la barra
- **AND** el borde derecho de la píldora mantiene la misma separación que el grupo de acciones en reposo

#### Scenario: Alineación estable entre rutas

- **WHEN** la persona navega entre una página principal con logo y una subpágina con vuelta
- **THEN** la marca o la vuelta conservan el mismo centro vertical y la cabecera no cambia de altura ni de posición

### Requirement: Cabecera móvil al hacer scroll

La cabecera móvil SHALL reaccionar al desplazamiento del contenido ocultando el logotipo y mostrando una píldora redondeada detrás de las acciones de la derecha. Al volver el contenido al inicio SHALL recuperarse el estado de reposo, sin cambiar la posición de la cabecera ni provocar saltos de layout.

#### Scenario: Contenido desplazado

- **WHEN** el contenido se desplaza más allá de un umbral pequeño en móvil
- **THEN** el logotipo desaparece y una píldora redondeada con superficie elevada aparece detrás de buscador, avisos y avatar

#### Scenario: Píldora fija

- **WHEN** la persona desplaza el contenido en móvil
- **THEN** la píldora de acciones permanece fija en la esquina superior derecha, alineada con el borde derecho del contenido, sin moverse con el scroll

#### Scenario: Vuelta al inicio

- **WHEN** el contenido vuelve a la parte superior en móvil
- **THEN** el logotipo vuelve a verse, la píldora pierde su superficie y la cabecera conserva su altura y posición

#### Scenario: Sin desplazamiento de la cabecera

- **WHEN** se recorre una página larga y se vuelve al inicio
- **THEN** la cabecera permanece fija en la parte superior, sin animaciones inducidas por el scroll ni cambio de altura

### Requirement: Scroll interno y máscaras del contenido en móvil

En el breakpoint móvil el contenido SHALL desplazarse dentro de un contenedor de altura de viewport, manteniendo la cabecera y la barra inferior flotante fijas. El contenedor SHALL aplicar `mask-image` al contenido que se desplaza para desvanecerlo bajo la cabecera y justo antes de la barra flotante, sin cortes duros. MUST NOT aplicar la máscara a capas fijas dentro del contenido.

#### Scenario: Desplazamiento contenido

- **WHEN** la persona desplaza el contenido en móvil
- **THEN** solo se mueve el área de contenido, mientras la cabecera y la barra inferior flotante conservan su posición

#### Scenario: Desvanecido superior

- **WHEN** el contenido se acerca al borde superior del viewport en móvil
- **THEN** se desvanece gradualmente desde el borde superior del viewport hasta el final de la cabecera transparente, sin cortarse de forma brusca ni dejar una franja vacía debajo

#### Scenario: Desvanecido inferior

- **WHEN** el contenido se acerca a la barra inferior flotante
- **THEN** se desvanece gradualmente en un tramo amplio antes de la barra, sin quedar contenido dibujado por encima de ella

#### Scenario: Sin rebote del fondo

- **WHEN** se alcanza el inicio o el final del contenido interno en móvil
- **THEN** el rebote no arrastra la cabecera ni la barra flotante y el scroll del panel de avisos no desplaza el fondo

#### Scenario: Capa fija sin máscara

- **WHEN** una pantalla móvil muestra una capa fija dentro del contenido, como la card compacta de saldo de Movimientos o la cabecera compacta de Pagos
- **THEN** la capa no hereda el desvanecido del contenedor y conserva su opacidad
- **AND** su contenido reserva el alto de la cabecera y no queda bajo los botones de la barra superior

### Requirement: Pantalla de carga de marca

El arranque y las cargas de contenido SHALL usar una pantalla de carga basada en el logo de akari, que anima la forma compacta `ı` con su punto hasta la forma expandida `akarı` con el punto final. El logo SHALL conservar el mismo tamaño en la variante a pantalla completa y en la integrada; solo cambian el alto del contenedor y el fondo. La animación MUST respetar `prefers-reduced-motion` y MUST anunciarse como estado de carga.

#### Scenario: Secuencia del logo

- **WHEN** la pantalla de carga está visible
- **THEN** el punto bota en el suelo junto a la `ı`; en uno de esos botes la `ı` se tumba sobre él con un estiramiento al caer, el contacto aplasta el punto y devuelve la `ı` a su sitio con un rebote elástico; después la palabra «akar» crece desde la `ı` y el punto sigue botando como punto final de la marca
- **AND** mientras la carga continúe, la secuencia se repite en bucle: la palabra se recoge, el logo vuelve a la forma compacta y el punto vuelve a saltar

#### Scenario: Arranque

- **WHEN** la aplicación se abre por primera vez en una sesión o tras una recarga completa
- **THEN** el shell se monta bajo una capa a pantalla completa con la pantalla de carga, que permanece al menos el tiempo de la secuencia (unos 1,3 s) y se funde cuando IndexedDB y los ajustes están listos
- **AND** el shell no muestra la barra lateral con el modo o el nombre por defecto durante ese arranque

#### Scenario: Mismo tamaño del logo

- **WHEN** se comparan la pantalla de carga del arranque y la que aparece dentro del contenido
- **THEN** el logo mide lo mismo en ambas y solo cambia el contenedor que lo rodea

#### Scenario: Carga de contenido

- **WHEN** una vista espera datos locales que aún no están disponibles
- **THEN** muestra la pantalla de carga dentro del área de contenido, con un retardo breve para no parpadear en cargas instantáneas, y conserva la navegación operativa

#### Scenario: Navegación cliente

- **WHEN** la persona navega entre vistas con contenido ya cacheado
- **THEN** no se reproduce la pantalla de carga a pantalla completa; como mucho aparece la variante integrada mientras se resuelve la consulta

#### Scenario: Movimiento reducido

- **WHEN** el sistema pide `prefers-reduced-motion: reduce`
- **THEN** la pantalla de carga muestra el logo expandido estático, sin caída, rebote, crecimiento ni botes de espera, y sigue anunciando el estado de carga

#### Scenario: Error de almacenamiento

- **WHEN** falla la apertura del almacenamiento local
- **THEN** la pantalla de carga se retira y se muestra el estado de error con su acción de reintento, sin taparlo con la animación

#### Scenario: Accesibilidad

- **WHEN** la pantalla de carga está visible
- **THEN** el contenedor anuncia «Cargando contenido» como estado y el logo animado queda oculto a los lectores de pantalla

### Requirement: Columnas de detalle uniformes

Las pantallas con panel lateral SHALL usar la misma proporción de columnas que Pagos (`7fr`/`13fr`) y el detalle de una cuenta SHALL usar esa misma proporción aunque no incluya calendario. Las medidas fijas por pantalla MUST NOT sustituir esa proporción.

#### Scenario: Detalle de una cuenta

- **WHEN** se abre el detalle de una cuenta en escritorio
- **THEN** la columna izquierda ocupa la misma anchura que el panel lateral de Pagos y la derecha recibe el resto

#### Scenario: Pantallas con calendario

- **WHEN** se comparan Pagos, Movimientos y el detalle de un movimiento
- **THEN** el panel lateral mide lo mismo en las tres y el calendario mantiene el mismo tamaño

### Requirement: Vuelta desde las subpáginas

Las subpáginas SHALL ofrecer una vuelta a su ruta padre conocida. En móvil ocupa el hueco de la marca y sustituye al logo; en escritorio con navegación lateral va delante del título de `DesktopHeader`. SHALL medir al menos 44×44 px, MUST NOT añadir altura ni una fila y SHALL seguir visible al hacer scroll en móvil. En reposo SHALL ser plana, sin fondo ni borde; al desplazar la página SHALL aparecer una burbuja redonda con el mismo tratamiento que la píldora de acciones sobre el mismo hueco, sin cambiar el tamaño ni la posición del control ni la altura de la cabecera. Las páginas principales MUST NOT mostrarla y conservan el logo. SHALL ser un enlace, MUST NOT depender del historial y SHALL anunciarse como «Volver a {sección}».

#### Scenario: Detalle de movimiento en móvil

- **WHEN** la persona abre `/movimientos/<id>` en un ancho de móvil
- **THEN** la barra superior muestra una vuelta de 44 px en el hueco del logo y el logo no aparece
- **AND** el botón se anuncia como «Volver a Movimientos» y enlaza a `/movimientos`
- **AND** el título de la página sigue visible en el contenido

#### Scenario: Vuelta en burbuja al hacer scroll

- **WHEN** la persona desplaza el contenido de una subpágina en móvil
- **THEN** aparece una burbuja redonda con fondo, sombra y desenfoque sobre el mismo hueco de la vuelta, con el tratamiento de la píldora de buscar y avisos
- **AND** el control conserva tamaño, posición y centro vertical, así que el chevron no salta, y la cabecera no cambia de altura ni de posición
- **AND** al volver al inicio la vuelta recupera su estado plano

#### Scenario: Vuelta al resumen desde una cuenta

- **WHEN** la persona abre el detalle de una cuenta
- **THEN** la vuelta enlaza a `/` y se anuncia como «Volver al resumen»

#### Scenario: Vuelta a la cuenta desde su edición

- **WHEN** la persona abre la edición de una cuenta desde su detalle
- **THEN** la ruta sigue siendo la del detalle y la vuelta conserva el enlace a `/` anunciándose como «Volver al resumen»

#### Scenario: Vuelta a grupos y pagos

- **WHEN** la persona abre el detalle de un grupo, de una cuota o de una recurrencia
- **THEN** la vuelta enlaza a `/grupos` en el grupo y a `/pagos` en la cuota o la recurrencia
- **AND** la etiqueta accesible nombra la sección de destino

#### Scenario: Páginas principales sin vuelta

- **WHEN** la persona abre `/`, `/movimientos`, `/grupos`, `/pagos` o `/ajustes`
- **THEN** no aparece el botón volver
- **AND** el logo sigue visible en la barra superior móvil y en la navegación

#### Scenario: Planificación sin vuelta

- **WHEN** la persona abre `/pagos/planificacion`
- **THEN** no aparece el botón volver y el selector de vistas de Pagos conserva el contexto

#### Scenario: Vuelta visible al hacer scroll

- **WHEN** la persona desplaza una subpágina en móvil
- **THEN** el botón volver permanece visible y operable aunque el logo se hubiera desvanecido en una página principal

#### Scenario: Vuelta en escritorio sin duplicar el título

- **WHEN** la persona abre una subpágina con la navegación lateral en escritorio
- **THEN** el botón volver aparece delante del título en `DesktopHeader`
- **AND** existe un único `h1` visible con el título de la pantalla

#### Scenario: Enlace directo y recarga

- **WHEN** la persona abre directamente o recarga una subpágina sin historial previo
- **THEN** la vuelta lleva a la ruta padre conocida y no sale de la aplicación

### Requirement: Pantalla de carga sin scroll en móvil

La pantalla de carga a pantalla completa SHALL quedar fijada al viewport, sin generar scroll vertical ni horizontal, en cualquier ancho desde 320 px, tanto en el arranque del shell como mientras se abre el espacio local. La marca animada MUST NOT desbordar el ancho visible y el documento MUST NOT desplazarse mientras la pantalla de carga esté visible.

#### Scenario: Pantalla de carga a pantalla completa

- **WHEN** la pantalla de carga a pantalla completa está visible en un viewport móvil
- **THEN** el documento no tiene altura ni anchura desplazable (`scrollHeight <= clientHeight` y `scrollWidth <= clientWidth`)
- **AND** la marca animada permanece centrada dentro del viewport sin recortarse ni provocar scroll horizontal

#### Scenario: Arranque y gate del espacio local

- **WHEN** la aplicación arranca o el espacio local aún se está abriendo y se muestra la pantalla de carga a pantalla completa
- **THEN** el fondo no se puede desplazar ni rebotar y la capa ocupa exactamente el viewport visible

### Requirement: Adaptación del shell al teclado virtual en móvil

En el breakpoint móvil, cuando aparece el teclado virtual, el shell SHALL adaptar el área de contenido y las capas fijas al viewport visual para que el campo enfocado siga visible y operativo. Al cerrarse el teclado SHALL restaurarse la disposición original sin saltos ni pérdida de scroll.

#### Scenario: Teclado abierto con un campo enfocado

- **WHEN** la persona enfoca un campo de texto en móvil y se abre el teclado virtual
- **THEN** el contenido y las hojas o diálogos fijos se redimensionan o desplazan al viewport visible
- **AND** el campo enfocado permanece visible por encima del teclado y no queda bajo la cabecera ni la barra inferior flotante

#### Scenario: Teclado cerrado

- **WHEN** el teclado virtual se cierra
- **THEN** el contenido recupera el alto completo del viewport y las capas fijas vuelven a su posición de reposo

#### Scenario: Foco sin teclado

- **WHEN** un campo recibe el foco y el navegador desplaza la página para mostrarlo
- **THEN** el campo queda fuera de las zonas cubiertas por la cabecera fija y la barra inferior flotante
