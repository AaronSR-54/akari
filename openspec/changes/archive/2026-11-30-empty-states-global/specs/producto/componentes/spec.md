# Spec Delta

## ADDED Requirements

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
