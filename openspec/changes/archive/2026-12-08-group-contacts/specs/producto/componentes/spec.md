# Spec Delta

## ADDED Requirements

### Requirement: Cambio de tamaño animado en las modales

Las modales que ajustan su alto al contenido SHALL animar el cambio de tamaño al cambiar de sección, mostrar errores o cargar contenido, manteniendo una altura explícita mientras están abiertas. Las hojas inferiores de altura fija SHALL NOT animarse. La animación SHALL respetar `prefers-reduced-motion`.

#### Scenario: Cambio de pestaña dentro de una modal

- **WHEN** se cambia de apartado en una modal de contenido
- **THEN** el panel pasa de su alto anterior al nuevo con una transición de altura
- **AND** el cuerpo se desplaza por dentro si el contenido supera el alto máximo

#### Scenario: Hoja inferior de altura fija

- **WHEN** la modal es una hoja inferior de altura fija
- **THEN** su alto no se anima y conserva el 90 % del viewport

#### Scenario: Movimiento reducido

- **WHEN** la persona tiene activada la preferencia de movimiento reducido
- **THEN** el cambio de alto es inmediato, sin animación
