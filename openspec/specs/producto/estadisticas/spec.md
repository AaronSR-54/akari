# producto/estadisticas Specification

## Purpose

Reúne en un solo panel del resumen las lecturas del gasto por periodo —reparto por categorías, límites y mayores gastos— con un filtro semana/mes/año y navegación horizontal entre sus vistas.

## Requirements

### Requirement: Filtro de periodo del panel

El panel de estadísticas SHALL ofrecer un filtro segmentado con las opciones Semana, Mes y Año, arrancar en Mes y aplicar el periodo elegido a las tres vistas. El filtro SHALL usar el selector segmentado común de la aplicación, con el carril y la píldora activa visibles en tema claro y oscuro. El periodo SHALL ser natural y cerrado a hoy: la semana empieza el lunes, el mes el día 1 y el año el 1 de enero. Los movimientos con fecha futura MUST NOT entrar en ninguna vista.

#### Scenario: Periodo por defecto

- **WHEN** la persona abre el resumen con datos
- **THEN** el panel muestra «Mes» seleccionado
- **AND** las tres vistas calculan el mes natural en curso hasta hoy

#### Scenario: Cambio de periodo

- **WHEN** la persona elige «Semana»
- **THEN** las tres vistas pasan a calcular de lunes a hoy
- **AND** la selección se conserva al cambiar de vista mientras la pantalla siga abierta

#### Scenario: Año natural

- **WHEN** la persona elige «Año»
- **THEN** las tres vistas calculan del 1 de enero a hoy
- **AND** los movimientos futuros quedan fuera aunque pertenezcan al año

#### Scenario: Mismo selector que el resto de la app

- **WHEN** la persona compara el filtro de periodo con los demás selectores segmentados de la app
- **THEN** comparten el mismo aspecto, la misma píldora activa y el mismo comportamiento de teclado y foco

### Requirement: Tres vistas con navegación horizontal

El panel SHALL presentar tres vistas en este orden: gastos por categoría, límites de gasto y mayores gastos. La cabecera de la vista activa SHALL compartir fila con el filtro de periodo, rotando al cambiar de vista, y MUST NOT existir una cabecera fija «Estadísticas». El desplazamiento SHALL ser horizontal, con puntos de anclaje y puntos de paginación que marcan la vista visible, y MUST NOT provocar scroll horizontal en la página.

#### Scenario: Recorrido entre vistas

- **WHEN** la persona desliza o desplaza el panel en horizontal
- **THEN** cada vista se detiene alineada con el borde izquierdo del panel
- **AND** el cambio de vista no mueve el filtro ni el resto del resumen

#### Scenario: Cabecera rotativa inline

- **WHEN** el carrusel se detiene en cada vista
- **THEN** la cabecera de la fila superior pasa a «Gasto por categoría», «Límites de gasto» o «Mayores gastos»
- **AND** la cabecera comparte fila con el filtro Semana/Mes/Año
- **AND** no aparece una cabecera fija «Estadísticas» sobre el panel
- **AND** el filtro no se mueve ni cambia de estado al pasar de vista

#### Scenario: Puntos de paginación

- **WHEN** la persona desliza el carrusel hasta otra vista
- **THEN** los puntos marcan la nueva posición
- **AND** al pulsar un punto el carrusel se detiene en esa vista
- **AND** el filtro de periodo y el resto del resumen no se mueven

#### Scenario: Rueda, arrastre y teclado en escritorio

- **WHEN** la persona usa el gesto horizontal del trackpad sobre el panel, lo arrastra con el ratón o pulsa las flechas con el carrusel enfocado
- **THEN** el carrusel avanza o retrocede una vista y los puntos marcan la nueva posición
- **AND** el filtro de periodo y el resto del resumen no se mueven
- **AND** la rueda vertical no se captura y la página se desplaza con normalidad
- **AND** el gesto horizontal deja de paginar en la primera o la última vista
- **AND** el arrastre termina con la vista alineada y no activa por accidente un control de la vista

#### Scenario: Sin desbordamiento de página

- **WHEN** el panel se muestra a 320 px de ancho
- **THEN** la página no gana scroll horizontal
- **AND** el carrusel contiene su propio desplazamiento

### Requirement: Vista de mayores gastos

La vista SHALL mostrar un ranking de los gastos del periodo en la divisa de referencia, ordenados de mayor a menor importe y, en empate, por fecha. Cada fila SHALL incluir puesto, concepto, categoría, fecha, importe y porcentaje del total, con una barra relativa al primer gasto. La vista SHALL pintar filas completas, con un mínimo de tres, repartidas en el alto disponible, y abrir el detalle al pulsar una fila. MUST NOT mezclar divisas ni inventar cifras sin gastos.

#### Scenario: Ranking del periodo

- **WHEN** existen gastos en la divisa de referencia dentro del periodo elegido
- **THEN** la vista muestra los gastos de mayor a menor importe con su puesto, concepto, categoría, fecha, importe y porcentaje del total
- **AND** el primer gasto lleva el importe más grande y su barra ocupa el ancho completo
- **AND** las barras del resto son proporcionales al primer gasto y el porcentaje va en cursiva
- **AND** la cabecera de la vista se llama «Mayores gastos»

#### Scenario: Filas según el alto del widget

- **WHEN** el widget cambia de alto al cambiar de ancho o al crecer otra vista
- **THEN** la vista pinta solo filas completas y no recorta ninguna a medias
- **AND** muestra al menos tres filas aunque el alto solo deje sitio para dos
- **AND** al ampliarse el hueco aparecen más filas sin cambiar el orden
- **AND** si hay menos filas que hueco, se reparten en el alto disponible sin cambiar su tamaño

#### Scenario: Detalle desde el ranking

- **WHEN** la persona pulsa una fila del ranking
- **THEN** se abre el detalle de ese movimiento
- **AND** el foco vuelve a la fila al cerrar el detalle

#### Scenario: Sin gastos

- **WHEN** el periodo no tiene gastos en la divisa de referencia
- **THEN** la vista muestra un estado informativo con la acción de registrar un movimiento
- **AND** no muestra importes ni porcentajes inventados

#### Scenario: Varias divisas

- **WHEN** hay gastos en euros y en dólares
- **THEN** la vista usa solo la divisa de referencia
- **AND** nunca compara ni suma importes de divisas distintas

### Requirement: Estado vacío independiente por vista

Cada vista SHALL resolver su propio estado vacío sin ocultar las demás ni romper el filtro o el desplazamiento del panel.

#### Scenario: Una vista sin datos

- **WHEN** una de las tres vistas no tiene datos en el periodo
- **THEN** esa vista muestra su estado informativo con la acción que corresponda
- **AND** las otras dos vistas y el filtro siguen operativos
- **AND** la navegación horizontal sigue disponible
