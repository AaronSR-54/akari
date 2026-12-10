# Spec Delta

## ADDED Requirements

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

### Requirement: Alineación vertical de la cabecera móvil

En el breakpoint móvil, el logotipo o la vuelta y el grupo de acciones de búsqueda, avisos y avatar SHALL compartir el mismo centro vertical dentro de la barra superior, sin desplazar la cabecera ni cambiar el tamaño de los controles. La píldora que aparece al hacer scroll SHALL envolver las acciones sin moverlas de su centro vertical.

#### Scenario: Marca y acciones centradas

- **WHEN** se compara el centro vertical del logotipo o de la vuelta con el del grupo de acciones en cualquier pantalla móvil
- **THEN** ambos centros coinciden con el centro vertical de la barra superior
- **AND** los controles conservan su objetivo táctil de al menos 44 px y no aparece desplazamiento horizontal

#### Scenario: Píldora sin desplazar las acciones

- **WHEN** la píldora aparece tras desplazar el contenido
- **THEN** envuelve las acciones sin moverlas verticalmente ni cambiar el centro de los controles respecto a la barra
- **AND** el borde derecho de la píldora mantiene la misma separación que el grupo de acciones en reposo

#### Scenario: Alineación estable entre rutas

- **WHEN** la persona navega entre una página principal con logo y una subpágina con vuelta
- **THEN** la marca o la vuelta conservan el mismo centro vertical y la cabecera no cambia de altura ni de posición

## MODIFIED Requirements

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
