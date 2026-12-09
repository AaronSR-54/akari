# Spec Delta

## MODIFIED Requirements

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
