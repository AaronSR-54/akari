# Spec Delta

## ADDED Requirements

### Requirement: Selección del modo demo desde Ajustes

En desarrollo, Ajustes SHALL ofrecer un control para activar o desactivar el modo demo, mostrar su estado y explicar que usa una base local aparte y desactiva la nube. Al cambiarlo, la aplicación SHALL guardar la elección en el navegador y recargarse para abrir la base correspondiente. La elección SHALL imponerse al valor por defecto del entorno salvo que el comando de desarrollo fuerce el modo demo a apagado.

#### Scenario: Activar el modo demo

- **WHEN** la persona pulsa «Activar modo demo» en Ajustes durante el desarrollo
- **THEN** la elección se guarda en el navegador y la app se recarga contra la base `akari-demo`
- **AND** la base normal `akari` no se modifica y la nube queda desactivada

#### Scenario: Desactivar el modo demo

- **WHEN** la persona pulsa «Salir del modo demo» en Ajustes
- **THEN** la elección se guarda y la app se recarga contra la base normal `akari`
- **AND** los datos reales y la base de ejemplo se conservan

#### Scenario: Persistencia de la elección

- **WHEN** la persona recarga la app o la vuelve a abrir después de elegir el modo demo
- **THEN** se mantiene la última elección guardada en ese navegador
- **AND** la elección prevalece sobre el valor por defecto del entorno

#### Scenario: Comando con --no-demo

- **WHEN** el servidor de desarrollo arranca con `--no-demo`
- **THEN** el modo demo queda apagado y el control de Ajustes no permite activarlo
- **AND** la app abre la base normal aunque el navegador tuviera guardada la elección de demo

#### Scenario: Fuera de desarrollo

- **WHEN** la app se ejecuta en `next build` o `next start`
- **THEN** Ajustes no muestra el control de modo demo
- **AND** la app usa la base normal

### Requirement: Salida visible del modo demo

Con el modo demo activo, Ajustes SHALL mostrar una acción «Salir del modo demo» en el aviso de demo, y la caja de identidad SHALL mostrar ese mismo estado con una acción «Cerrar sesión» equivalente. La salida MUST desactivar el modo y recargar la app con la base normal sin borrar la base de ejemplo ni los datos reales.

#### Scenario: Aviso de Ajustes

- **WHEN** se abre Ajustes con el modo demo activo
- **THEN** el aviso «Modo demo» incluye la acción «Salir del modo demo»
- **AND** al pulsarla se vuelve a la base normal

#### Scenario: Caja de identidad

- **WHEN** se consulta la caja de identidad con el modo demo activo
- **THEN** indica «Modo demo» y ofrece la acción «Cerrar sesión»
- **AND** esa acción desactiva el modo demo y recarga con la base normal

#### Scenario: Vuelta a la base normal sin sesión

- **WHEN** la persona sale del modo demo y no tiene cuenta en la nube ni sesión temporal
- **THEN** los datos reales siguen guardados y la compuerta de acceso la lleva a `/entrar`
- **AND** la base `akari-demo` se conserva para la próxima vez que active el modo demo
