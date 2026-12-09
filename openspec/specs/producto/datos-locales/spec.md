# Producto · Datos Locales Specification

## Purpose

Define el almacenamiento local-first de akari para que cuentas, movimientos y grupos persistan en el dispositivo, sobrevivan a recargas y migraciones, y sigan disponibles sin conexión.

## Requirements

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

### Requirement: Integridad del modelo de datos

La aplicación SHALL validar importes, referencias entre entidades y estados antes de guardar, y MUST NOT dejar movimientos o gastos apuntando a entidades inexistentes.

#### Scenario: Borrado de una cuenta con movimientos

- **WHEN** se intenta eliminar una cuenta que tiene movimientos asociados
- **THEN** se solicita confirmación y se explica qué ocurre con esos movimientos antes de completar el borrado

#### Scenario: Importe inválido

- **WHEN** un importe llega vacío, no numérico o con más precisión de la permitida por su divisa
- **THEN** la operación se rechaza y se muestra un error comprensible sin modificar los datos existentes

#### Scenario: Referencia inexistente

- **WHEN** se intenta guardar un movimiento con una cuenta o grupo que ya no existe
- **THEN** la operación se rechaza y no se crea un registro huérfano

### Requirement: Migraciones y versionado

El almacenamiento SHALL declarar una versión de esquema y SHALL aplicar migraciones ordenadas que preserven los datos existentes.

#### Scenario: Actualización de la aplicación

- **WHEN** una nueva versión requiere un esquema distinto
- **THEN** la aplicación migra los datos existentes antes de mostrarlos y registra la versión aplicada

#### Scenario: Migración fallida

- **WHEN** una migración no se puede completar
- **THEN** la aplicación no descarta los datos, muestra un estado de error recuperable y no continúa como si hubiera migrado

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

La aplicación SHALL permitir exportar e importar una copia de los datos locales. La copia exportada SHALL estar cifrada con una contraseña propia de la copia e incluir la versión del esquema y las partidas previstas; esa contraseña es independiente del vault del dispositivo. La importación SHALL aceptar el formato cifrado y, tras un aviso explícito, el JSON legado sin cifrar. Mientras haya una cuenta conectada, la importación MUST estar deshabilitada.

#### Scenario: Exportación

- **WHEN** se exporta una copia y se elige la contraseña de la copia
- **THEN** se descarga un archivo cifrado con cuentas, movimientos, partidas previstas y grupos, identificado con la versión del esquema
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

#### Scenario: Importación sin partidas previstas

- **WHEN** se importa una copia anterior que no incluye partidas previstas
- **THEN** la copia se acepta y la planificación empieza sin partidas manuales

#### Scenario: Importación con cuenta conectada

- **WHEN** se intenta importar una copia con una cuenta conectada
- **THEN** la acción está deshabilitada y se explica que hay que desconectar la cuenta primero

### Requirement: Errores de almacenamiento

La aplicación SHALL detectar y comunicar los fallos de almacenamiento —cuota agotada, modo privado o almacenamiento no disponible— sin perder silenciosamente los datos ya guardados.

#### Scenario: Cuota agotada

- **WHEN** el navegador rechaza una escritura por falta de espacio
- **THEN** se muestra un error con la acción de liberar espacio o exportar una copia, y los datos previos siguen accesibles

#### Scenario: Almacenamiento no disponible

- **WHEN** el navegador no permite el almacenamiento local
- **THEN** la aplicación explica la limitación y no simula que los cambios se han guardado

### Requirement: Nombre del perfil persistente

La aplicación SHALL guardar el nombre editable, la divisa principal y el día de ingreso del perfil en los ajustes locales y SHALL reutilizarlos tras recargar. Sin cuenta conectada, esos datos MUST NOT enviarse a ningún servidor. Con cuenta conectada, SHALL sincronizarse con el perfil remoto.

#### Scenario: Guardado y persistencia

- **WHEN** se guardan un nombre, una divisa y un día de ingreso válidos desde el asistente o desde Ajustes
- **THEN** los valores se escriben en los ajustes locales y siguen visibles tras recargar

#### Scenario: Validación del nombre

- **WHEN** se intenta guardar un nombre vacío, una divisa que no es un código ISO de tres letras o un día fuera de 1–31
- **THEN** el cambio se rechaza con un mensaje comprensible y los valores guardados permanecen intactos

#### Scenario: Divisa por defecto

- **WHEN** se crea una cuenta nueva
- **THEN** la divisa principal del perfil aparece seleccionada por defecto, sin cambiar la divisa de cuentas existentes

#### Scenario: Sincronización del perfil

- **WHEN** hay una cuenta conectada y se guarda cualquier preferencia del perfil
- **THEN** el perfil remoto se actualiza y los valores se recuperan al entrar desde otro dispositivo

#### Scenario: Dato existente sin nombre

- **WHEN** se abre una instalación creada antes de que existieran estos campos
- **THEN** se usa `EUR` como divisa y el día de ingreso queda sin definir, sin borrar ni alterar los ajustes ya guardados

### Requirement: Seguimiento de cambios locales

La aplicación SHALL registrar qué entidades locales han cambiado desde la última sincronización y SHALL conservar esas marcas aunque no haya conexión o no haya cuenta.

#### Scenario: Escritura local

- **WHEN** se crea o edita una cuenta, movimiento, partida prevista, recurrencia, plan, grupo, gasto o transferencia
- **THEN** la entidad queda marcada como pendiente de sincronizar sin alterar su comportamiento local

#### Scenario: Borrado local

- **WHEN** se elimina una entidad
- **THEN** se conserva una marca de borrado para propagarlo a la nube y a otros dispositivos

### Requirement: Vinculación del espacio local a una cuenta

La aplicación SHALL vincular el espacio IndexedDB al usuario que conecta por primera vez y MUST NOT mezclar los datos de dos cuentas distintas en el mismo dispositivo.

#### Scenario: Primera vinculación

- **WHEN** una instalación local sin propietario conecta una cuenta
- **THEN** se guarda el identificador del propietario y se aplica la subida o descarga elegida

#### Scenario: Cambio de cuenta

- **WHEN** se intenta conectar una cuenta distinta de la propietaria
- **THEN** la conexión se rechaza sin modificar los datos locales ni los remotos

#### Scenario: Reapertura con la misma cuenta

- **WHEN** la persona desconecta y vuelve a conectar la misma cuenta
- **THEN** el espacio local se reconoce y la sincronización continúa sin pedir una decisión nueva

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

### Requirement: Nombre del perfil fuera de la demo

El nombre del perfil SHALL resolverse con el valor guardado en los ajustes locales o, si falta, con el correo de la cuenta; MUST NOT usar «Marta» como nombre por defecto de un perfil real. El seed de ejemplo SHALL fijar «Marta» solo cuando la demo esté cargada.

#### Scenario: Perfil real sin nombre

- **WHEN** una persona sin nombre guardado abre la aplicación
- **THEN** el shell y el saludo usan el correo de la cuenta o quedan sin nombre, nunca «Marta»

#### Scenario: Demo cargada

- **WHEN** la persona carga los datos de ejemplo desde el onboarding o desde Ajustes
- **THEN** el perfil local pasa a llamarse «Marta», igual que la demo, y el nombre se conserva tras recargar mientras la demo siga cargada

#### Scenario: Nombre guardado por la persona

- **WHEN** la persona escribe un nombre distinto de «Marta» en el onboarding o en Ajustes
- **THEN** el shell, el saludo y Ajustes muestran ese nombre y se conserva tras recargar
