# Spec Delta

## MODIFIED Requirements

### Requirement: Datos de ejemplo y reinicio

La aplicación SHALL permitir cargar datos de ejemplo y reiniciar el espacio local con confirmación explícita. Mientras haya una cuenta conectada, estas operaciones MUST estar deshabilitadas para no sustituir los datos remotos. El reinicio SHALL eliminar también el vault y su clave de dispositivo; la siguiente apertura crea un vault nuevo automáticamente.

#### Scenario: Carga de ejemplo

- **WHEN** se eligen datos de ejemplo en la primera apertura o desde ajustes sin cuenta conectada
- **THEN** se crean cuentas, movimientos y grupos coherentes que permiten recorrer los flujos core

#### Scenario: Reinicio del espacio

- **WHEN** se confirma el reinicio de los datos locales sin cuenta conectada
- **THEN** se elimina el contenido anterior y la aplicación vuelve al estado de primera apertura

#### Scenario: Reinicio con espacio cifrado

- **WHEN** se reinicia un espacio cifrado
- **THEN** se eliminan los datos, el vault y su clave de dispositivo
- **AND** la siguiente apertura crea un vault nuevo y guarda los datos sin pedir ninguna contraseña

#### Scenario: Cuenta conectada

- **WHEN** se intenta cargar datos de ejemplo o reiniciar el espacio con una cuenta conectada
- **THEN** la acción está deshabilitada y se explica que hay que desconectar la cuenta primero

### Requirement: Copia local exportable

La aplicación SHALL permitir exportar e importar una copia de los datos locales. La copia exportada SHALL estar cifrada con una contraseña propia de la copia e incluir la versión del esquema; esa contraseña es independiente del vault del dispositivo. La importación SHALL aceptar el formato cifrado y, tras un aviso explícito, el JSON legado sin cifrar. Mientras haya una cuenta conectada, la importación MUST estar deshabilitada.

#### Scenario: Exportación

- **WHEN** se exporta una copia y se elige la contraseña de la copia
- **THEN** se descarga un archivo cifrado con cuentas, movimientos y grupos, identificado con la versión del esquema
- **AND** el archivo no contiene importes, conceptos ni nombres legibles sin esa contraseña

#### Scenario: Importación cifrada

- **WHEN** se importa una copia cifrada sin cuenta conectada y se introduce la contraseña de la copia con la que se exportó
- **THEN** la importación valida el contenido y sustituye los datos locales
- **AND** si la contraseña no es válida se rechaza sin alterar los datos actuales

#### Scenario: Importación del formato legado

- **WHEN** se importa un JSON legado sin cifrar sin cuenta conectada
- **THEN** se advierte de que el archivo no está cifrado y se pide confirmación explícita
- **AND** solo tras confirmar se importa, y el resultado queda cifrado en el dispositivo

#### Scenario: Importación validada

- **WHEN** se importa una copia con un esquema incompatible o un contenido inválido sin cuenta conectada
- **THEN** la importación se rechaza sin alterar los datos actuales y se explica el motivo

#### Scenario: Importación con cuenta conectada

- **WHEN** se intenta importar una copia con una cuenta conectada
- **THEN** la acción está deshabilitada y se explica que hay que desconectar la cuenta primero
