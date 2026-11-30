# Spec Delta

## MODIFIED Requirements

### Requirement: Rutas, deep links y contexto

Cada pantalla principal SHALL tener una ruta estable y un título de página único, incluido el planificador, y SHALL conservar el contexto de navegación al abrir enlaces directos. El listado de movimientos SHALL aceptar un identificador de movimiento para abrir su detalle.

#### Scenario: Enlace directo a una cuenta

- **WHEN** se abre la URL de una cuenta o un gasto grupal
- **THEN** la aplicación carga ese recurso, marca la sección correspondiente y permite volver a su listado

#### Scenario: Enlace directo al planificador

- **WHEN** se abre `/planificador?mes=2026-12`
- **THEN** la aplicación carga ese mes y el título de página es «Planificador»
- **AND** la navegación principal conserva sus destinos y su estado activo

#### Scenario: Enlace directo a un movimiento

- **WHEN** se abre `/movimientos?movimiento=<id>`
- **THEN** el listado de movimientos abre el detalle de ese movimiento
- **AND** el título de página sigue siendo «Movimientos»

#### Scenario: Ruta inexistente

- **WHEN** se abre una ruta que no existe
- **THEN** se muestra un estado de página no encontrada con una acción para volver al resumen
