# Spec Delta

## ADDED Requirements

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
