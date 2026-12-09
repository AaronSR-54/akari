# Spec Delta

## MODIFIED Requirements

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

La aplicación web SHALL reorganizar navegación y contenido según breakpoints de escritorio y móvil sin perder funcionalidad ni contenido, con la barra lateral fija en escritorio y la navegación superior y barra inferior en móvil.

#### Scenario: Escritorio

- **WHEN** el ancho de la ventana es mayor o igual que el breakpoint de escritorio (768 px)
- **THEN** se muestra la navegación lateral y el contenido usa el layout de escritorio

#### Scenario: Móvil web

- **WHEN** el ancho es menor que el breakpoint móvil
- **THEN** la navegación pasa a una barra inferior flotante, separada de los bordes del viewport, el contenido a una columna y los controles mantienen objetivos táctiles de 44 px
- **AND** la cabecera superior móvil sigue mostrando título, búsqueda y avisos

#### Scenario: Sin desbordamiento

- **WHEN** se reduce el ancho de la ventana hasta el mínimo soportado
- **THEN** no aparece desplazamiento horizontal de página y el contenido sigue siendo legible
## ADDED Requirements

### Requirement: Columnas de detalle uniformes

Las pantallas con panel lateral SHALL usar la misma proporción de columnas que Pagos (`7fr`/`13fr`) y el detalle de una cuenta SHALL usar esa misma proporción aunque no incluya calendario. Las medidas fijas por pantalla MUST NOT sustituir esa proporción.

#### Scenario: Detalle de una cuenta

- **WHEN** se abre el detalle de una cuenta en escritorio
- **THEN** la columna izquierda ocupa la misma anchura que el panel lateral de Pagos y la derecha recibe el resto

#### Scenario: Pantallas con calendario

- **WHEN** se comparan Pagos, Movimientos y el detalle de un movimiento
- **THEN** el panel lateral mide lo mismo en las tres y el calendario mantiene el mismo tamaño
