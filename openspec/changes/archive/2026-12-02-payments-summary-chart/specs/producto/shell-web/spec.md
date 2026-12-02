# Spec Delta

## MODIFIED Requirements

### Requirement: Rutas, deep links y contexto

Cada pantalla principal SHALL tener una ruta estable y un título de página único, y SHALL conservar el contexto de navegación al abrir enlaces directos. El título del documento SHALL corresponder a la pantalla visible y MUST NOT quedarse en el valor por defecto después de la hidratación, una carga lenta o una navegación profunda.

#### Scenario: Enlace directo a una cuenta

- **WHEN** se abre la URL de una cuenta o un gasto grupal
- **THEN** la aplicación carga ese recurso, marca la sección correspondiente y permite volver a su listado

#### Scenario: Título estable tras una carga profunda

- **WHEN** se abre un enlace profundo a una cuenta y la pantalla ya muestra su nombre
- **THEN** el título del documento muestra ese nombre seguido de «· akari»
- **AND** no vuelve al título por defecto de la aplicación tras la hidratación o un refresco de datos

#### Scenario: Ruta inexistente

- **WHEN** se abre una ruta que no existe
- **THEN** se muestra un estado de página no encontrada con una acción para volver al resumen
