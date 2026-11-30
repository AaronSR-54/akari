# Spec Delta

## MODIFIED Requirements

### Requirement: Inicialización del espacio de datos

En la primera apertura, la aplicación SHALL crear un espacio de datos local y SHALL mostrar el acceso antes de guiar a la persona con un asistente visual para configurar su nombre, divisa, día de ingreso opcional y banco. La conexión con una cuenta en la nube MUST ser opcional; la primera cuenta y el primer movimiento se guían después dentro de la app.

#### Scenario: Primera apertura

- **WHEN** la persona abre la aplicación sin datos guardados
- **THEN** se crea el espacio local y se muestra `/entrar`
- **AND** al continuar sin cuenta se muestra el asistente con los pasos de nombre, divisa, día de ingreso opcional, bancos y nube

#### Scenario: Omitir el asistente

- **WHEN** la persona pulsa «Omitir el asistente»
- **THEN** el onboarding se completa con los valores por defecto, se crea una sesión temporal si no había usuario y la aplicación abre el resumen sin bloquear el uso

#### Scenario: Aperturas posteriores

- **WHEN** la persona vuelve a abrir la aplicación con datos existentes y una sesión de nube o temporal
- **THEN** se cargan sus cuentas, movimientos y grupos sin volver a preguntar por la inicialización

#### Scenario: Apertura sin usuario

- **WHEN** la persona vuelve a abrir la aplicación con datos existentes pero sin usuario de nube ni sesión temporal
- **THEN** la compuerta de acceso la lleva a `/entrar`
- **AND** sus datos locales siguen guardados en el dispositivo
