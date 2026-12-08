# Spec Delta

## MODIFIED Requirements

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
