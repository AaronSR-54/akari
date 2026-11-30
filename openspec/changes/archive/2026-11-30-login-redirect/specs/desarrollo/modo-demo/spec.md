# Spec Delta

## ADDED Requirements

### Requirement: Exención de la compuerta de acceso

Con el modo demo activo, la aplicación SHALL abrir las rutas de la app sin exigir usuario de nube ni sesión temporal local, y MUST NOT redirigir a `/entrar` por falta de usuario.

#### Scenario: Arranque en modo demo

- **WHEN** la app arranca con `NEXT_PUBLIC_AKARI_DEMO_MODE=1` en desarrollo
- **THEN** abre directamente en la app con los datos de ejemplo
- **AND** no muestra `/entrar` ni crea una sesión temporal

#### Scenario: Navegación en modo demo

- **WHEN** la persona navega a otra ruta de la app en modo demo
- **THEN** la compuerta no la redirige a `/entrar`
- **AND** la nube sigue desactivada como ya define el modo demo
