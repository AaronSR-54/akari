# Spec Delta

## MODIFIED Requirements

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
