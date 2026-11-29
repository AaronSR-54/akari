# Spec Delta

## MODIFIED Requirements

### Requirement: Cabecera con título y subtítulo en sidebar

La variante sidebar SHALL mostrar en la cabecera fija `DesktopHeader`, como único encabezado visible en escritorio, el título de la sección (`h1`) y, cuando la pantalla lo defina, su subtítulo (`meta`/`description`). Una pantalla MAY omitir el subtítulo para dejar el `h1` centrado verticalmente en la cabecera. El contenido MUST NOT repetir ninguno de los dos en escritorio; `actions` y `breadcrumbs` permanecen en el contenido. El resumen SHALL mostrar su saludo como `h1` en el cuerpo en móvil, sin subtítulo; las demás pantallas MAY ocultar su bloque de título/subtítulo en móvil cuando esa información ya esté presente en el cuerpo. En tablet el título SHALL seguir mostrándose en el contenido. La variante header MUST NOT mostrar una barra secundaria de título; `HeaderNav` SHALL seguir siendo la única barra superior.

#### Scenario: Sidebar con título y subtítulo en la cabecera

- **WHEN** se abre una página como Movimientos o Ajustes con la navegación lateral en escritorio
- **THEN** la cabecera muestra a la izquierda el título y debajo el subtítulo, a la derecha el buscador y el botón de avisos, y existe un único `h1` visible en la página

#### Scenario: Cabecera con el título solo

- **WHEN** se abre el resumen con la navegación lateral en escritorio
- **THEN** la cabecera muestra únicamente el saludo como `h1`, centrado verticalmente y sin subtítulo debajo
- **AND** el buscador y el botón de avisos siguen a la derecha y el `h1` sigue siendo el único visible en la página

#### Scenario: Sin encabezado duplicado en el contenido

- **WHEN** el shell está en modo sidebar y la ventana está en breakpoint de escritorio
- **THEN** el encabezado del contenido no repite el título ni el subtítulo y conserva `actions` y `breadcrumbs`

#### Scenario: Título y subtítulo dinámicos en la cabecera

- **WHEN** se abre una cuenta, un grupo o una pantalla con título y subtítulo dinámicos en vista sidebar
- **THEN** la cabecera muestra los mismos valores que antes mostraba el contenido y el `document.title` no cambia

#### Scenario: Tablet y móvil sin cambios

- **WHEN** la ventana está en tablet o móvil con la navegación lateral configurada
- **THEN** en tablet el título sigue mostrándose solo en el contenido y ninguna cabecera secundaria duplica el `h1`
- **AND** en móvil el resumen muestra su saludo como `h1` en el cuerpo, sin subtítulo, porque la fecha y el número de cuentas ya están en el cuerpo

#### Scenario: Páginas de navegación sin título en móvil

- **WHEN** la ventana está en móvil y se abre Movimientos o Grupos
- **THEN** el título de la sección no se renderiza en el contenido porque la navegación ya nombra el destino
- **AND** las acciones de la pantalla siguen visibles en móvil

#### Scenario: Páginas fuera de la navegación conservan el título

- **WHEN** se abre una pantalla que no está en la navegación, como una cuenta, un grupo, un formulario, Preguntas rápidas o Ajustes desde el avatar
- **THEN** el título sigue visible en móvil, tablet y escritorio
- **AND** el contexto que antes era subtítulo de la cabecera se muestra en el cuerpo con la misma tipografía que el resumen

#### Scenario: Variante header sin barra de subtítulo

- **WHEN** el shell usa la cabecera superior como navegación principal
- **THEN** solo existe `HeaderNav` en la parte superior, sin una segunda barra con el título y sin buscador ni avisos duplicados

#### Scenario: Contenido sin asomar por encima

- **WHEN** se hace scroll en una página larga con la navegación lateral
- **THEN** ningún encabezado del contenido queda visible por encima de la barra de título pegada al borde superior

### Requirement: Separación entre la cabecera y el contenido

La cabecera superior y el primer bloque del contenido SHALL mantener una separación vertical mínima de 24 px en móvil y tablet y en las páginas de escritorio que no son de contenido a sangre. En el resumen y el detalle de cuenta, el primer bloque SHALL empezar a ras de la cabecera fija. El resumen SHALL conservar 32 px de padding inferior y llegar al borde inferior del viewport; el detalle mantiene su cierre de columnas. El marco MUST NOT recortar el desbordamiento.

#### Scenario: Título con aire bajo la cabecera

- **WHEN** se abre una página como Ajustes con la cabecera visible, en tablet o móvil
- **THEN** el primer bloque del contenido empieza al menos 24 px por debajo del borde inferior de la cabecera

#### Scenario: Contenido a sangre bajo la cabecera en desktop

- **WHEN** se abre el resumen o el detalle de una cuenta en desktop con la navegación lateral
- **THEN** el primer bloque empieza a ras del borde inferior de la cabecera fija, sin hueco añadido
- **AND** el contenido no queda tapado por la cabecera

#### Scenario: Contenido con aire en el resto de páginas de desktop

- **WHEN** se abre una página como Ajustes en desktop con la navegación lateral
- **THEN** el primer bloque empieza al menos 24 px por debajo del borde inferior de la cabecera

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
