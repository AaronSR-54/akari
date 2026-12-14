# Spec Delta

## ADDED Requirements

### Requirement: Aviso con una app nativa sin navegador del sistema

Cuando la app nativa no pueda abrir el navegador del sistema para el acceso con Google, la aplicación SHALL explicar que hace falta actualizar akari y MUST NOT mostrar un error genérico ni abrir un flujo que no pueda completarse.

#### Scenario: App antigua sin el complemento

- **WHEN** la persona pulsa «Iniciar sesión con Google» en una app nativa que no dispone del complemento de navegador del sistema
- **THEN** no se abre ningún flujo OAuth
- **AND** el formulario indica que hay que actualizar akari para usar el acceso con Google

#### Scenario: App actualizada

- **WHEN** la app nativa incluye el complemento de navegador del sistema
- **THEN** el acceso continúa abriéndose en el navegador y vuelve por el esquema propio, como hoy

#### Scenario: Navegador web

- **WHEN** el acceso se inicia desde el navegador
- **THEN** no se comprueba ningún complemento nativo y el comportamiento no cambia
