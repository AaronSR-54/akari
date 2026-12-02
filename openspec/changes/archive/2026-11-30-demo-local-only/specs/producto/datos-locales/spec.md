# Spec Delta

## ADDED Requirements

### Requirement: Datos de ejemplo locales

La demo SHALL ser contenido de prueba del dispositivo. Sus entidades MUST NOT marcarse como cambios pendientes ni descargarse desde la nube, y SHALL descartarse al vincular el espacio a una cuenta, conservando las entidades que no pertenecen a la demo.

#### Scenario: Demo cargada en local

- **WHEN** se cargan los datos de ejemplo desde el onboarding o desde Ajustes
- **THEN** la demo se crea en el espacio local
- **AND** sus cuentas, movimientos, recurrencias, planes, grupos, gastos y transferencias no aparecen como cambios pendientes de sincronizar

#### Scenario: Vinculación con demo cargada

- **WHEN** un dispositivo con la demo cargada crea una cuenta o inicia sesión en una cuenta existente
- **THEN** la demo se descarta antes de aplicar la subida o la descarga
- **AND** las cuentas, movimientos y demás entidades propias creadas sin cuenta se conservan y se sincronizan

#### Scenario: Demo recibida desde la nube

- **WHEN** la nube devuelve filas con identificadores de la demo
- **THEN** la aplicación no las inserta en el espacio local ni las muestra como datos de la cuenta

### Requirement: Detección de datos propios

La aplicación SHALL considerar datos propios únicamente las entidades distintas de la demo y del catálogo de categorías de fábrica, de modo que un dispositivo recién restablecido no ofrezca sincronizar contenido que no es de la persona.

#### Scenario: Dispositivo solo con fábrica

- **WHEN** el espacio local solo contiene la demo o las categorías de fábrica
- **THEN** el acceso no ofrece sincronizar datos locales ni pide elegir entre los del dispositivo y los de la cuenta

#### Scenario: Datos creados sin cuenta

- **WHEN** se crea una cuenta o un movimiento propio sin tener cuenta en la nube
- **THEN** el dispositivo sí se considera con datos propios y esos datos se ofrecen para sincronizar al vincular una cuenta
