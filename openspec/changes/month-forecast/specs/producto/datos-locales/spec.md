# Spec Delta

## MODIFIED Requirements

### Requirement: Persistencia local-first

La aplicación SHALL guardar los datos en el almacenamiento local del navegador y SHALL mantenerlos disponibles tras recargar, cerrar o quedarse sin conexión.

#### Scenario: Recarga de la página

- **WHEN** se recarga la aplicación después de guardar un movimiento
- **THEN** el movimiento y el saldo actualizado siguen presentes

#### Scenario: Partida prevista guardada

- **WHEN** se recarga la aplicación después de guardar una partida prevista
- **THEN** la partida sigue en su mes con su estado pendiente o pagado
- **AND** el planificador y los totales la incluyen

#### Scenario: Uso sin conexión

- **WHEN** el dispositivo no tiene conexión a internet
- **THEN** la aplicación permite consultar y editar datos locales y no bloquea la navegación

### Requirement: Copia local exportable

La aplicación SHALL permitir exportar e importar una copia de los datos locales en un formato legible, y SHALL advertir de que la copia no está cifrada en esta fase. Mientras haya una cuenta conectada, la importación MUST estar deshabilitada.

#### Scenario: Exportación

- **WHEN** se exporta una copia
- **THEN** se descarga un archivo con cuentas, movimientos, partidas previstas y grupos, identificado con la versión del esquema y una advertencia de que no está cifrado

#### Scenario: Importación validada

- **WHEN** se importa una copia con un esquema incompatible o un contenido inválido sin cuenta conectada
- **THEN** la importación se rechaza sin alterar los datos actuales y se explica el motivo

#### Scenario: Importación sin partidas previstas

- **WHEN** se importa una copia anterior que no incluye partidas previstas
- **THEN** la copia se acepta y el planificador empieza sin partidas manuales

#### Scenario: Importación con cuenta conectada

- **WHEN** se intenta importar una copia con una cuenta conectada
- **THEN** la acción está deshabilitada y se explica que hay que desconectar la cuenta primero

### Requirement: Seguimiento de cambios locales

La aplicación SHALL registrar qué entidades locales han cambiado desde la última sincronización y SHALL conservar esas marcas aunque no haya conexión o no haya cuenta.

#### Scenario: Escritura local

- **WHEN** se crea o edita una cuenta, movimiento, partida prevista, recurrencia, plan, grupo, gasto o transferencia
- **THEN** la entidad queda marcada como pendiente de sincronizar sin alterar su comportamiento local

#### Scenario: Borrado local

- **WHEN** se elimina una entidad
- **THEN** se conserva una marca de borrado para propagarlo a la nube y a otros dispositivos
