# Spec Delta

## MODIFIED Requirements

### Requirement: Cifrado de los datos en reposo

La aplicación SHALL guardar las entidades financieras cifradas en IndexedDB y MUST NOT dejar en claro importes, saldos, conceptos, notas, nombres de personas ni repartos. Solo podrán quedar legibles los campos necesarios para indexar y ordenar.

#### Scenario: Inspección del almacenamiento bloqueado

- **WHEN** una persona inspecciona IndexedDB con la aplicación cerrada
- **THEN** las filas financieras no muestran importes, conceptos, nombres ni notas legibles
- **AND** no se puede leer el contenido sin ejecutar código en el origen que use la clave de dispositivo

#### Scenario: Lectura normal desbloqueada

- **WHEN** el espacio está desbloqueado y la persona navega por el resumen, los movimientos o los grupos
- **THEN** la aplicación muestra los datos descifrados con el mismo comportamiento que antes del cifrado
- **AND** los filtros, el orden por fecha y la sincronización siguen funcionando

### Requirement: Límites explícitos del cifrado

La aplicación MUST NOT presentar el cifrado local como cifrado de extremo a extremo ni como protección frente al administrador de Supabase. La nube SHALL seguir recibiendo las filas descifradas y la demo SHALL quedar fuera del espacio cifrado. La clave de dispositivo SHALL vivir en IndexedDB: protege la lectura directa del almacenamiento, no el acceso al perfil del navegador.

#### Scenario: Aviso en ajustes

- **WHEN** la persona consulta la información de seguridad en Ajustes
- **THEN** se explica que el cifrado protege el dispositivo y las copias
- **AND** se avisa de que Supabase y su administrador pueden leer los datos sincronizados

#### Scenario: Demo

- **WHEN** la aplicación arranca en modo demo de desarrollo
- **THEN** la demo no exige contraseña local
- **AND** el espacio demo se identifica como datos de ejemplo y no se mezcla con el espacio real

## ADDED Requirements

### Requirement: Desbloqueo automático con clave de dispositivo

La aplicación SHALL crear el espacio cifrado sin pedir contraseña y SHALL abrirlo automáticamente al arrancar con una clave de dispositivo no exportable. MUST NOT mostrar pantallas de creación, desbloqueo, clave de recuperación, cambio de contraseña ni bloqueo por inactividad o manual.

#### Scenario: Primera apertura

- **WHEN** la persona abre una ruta con datos locales y todavía no existe un espacio cifrado
- **THEN** la aplicación crea el vault, cifra las filas existentes y muestra la ruta sin pedir ninguna clave

#### Scenario: Recarga o nueva pestaña

- **WHEN** la persona recarga la aplicación o abre otra pestaña con el mismo perfil
- **THEN** el espacio se descifra automáticamente y la ruta solicitada aparece sin pantalla intermedia

#### Scenario: Clave de dispositivo no disponible

- **WHEN** el vault existe pero su clave de dispositivo no se puede leer
- **THEN** la aplicación muestra el error de apertura con una acción para reintentar y MUST NOT borrar los datos guardados

### Requirement: Migración de un espacio con contraseña

Si existe un vault de la versión anterior con contraseña local, la aplicación SHALL pedirla una sola vez, o aceptar su clave de recuperación, para migrar la clave de datos a la clave de dispositivo. MUST conservar todas las entidades y MUST NOT volver a pedir la contraseña después de migrar.

#### Scenario: Migración correcta

- **WHEN** una persona con un vault anterior introduce su contraseña local o su clave de recuperación
- **THEN** la aplicación envuelve la clave de datos con la clave de dispositivo, elimina la contraseña y la clave de recuperación del vault y abre la ruta solicitada

#### Scenario: Contraseña incorrecta durante la migración

- **WHEN** la contraseña o la clave de recuperación no son válidas
- **THEN** se muestra el error uniforme, no se migra nada y los datos siguen intactos

#### Scenario: Siguiente apertura tras migrar

- **WHEN** la persona vuelve a abrir la aplicación después de migrar
- **THEN** el espacio se abre solo, sin pedir contraseña ni clave

## REMOVED Requirements

### Requirement: Creación de la contraseña local

**Reason**: El espacio se crea solo con una clave de dispositivo y ya no se pide contraseña local.

**Migration**: Los espacios nuevos se crean automáticamente al abrir la app; los antiguos pasan por la migración única descrita en «Migración de un espacio con contraseña».

### Requirement: Clave de recuperación

**Reason**: Ya no se genera ni se muestra una clave única para espacios nuevos.

**Migration**: Las claves de recuperación existentes se aceptan solo durante la migración de un vault anterior; después dejan de ser necesarias.

### Requirement: Desbloqueo del espacio

**Reason**: El espacio se abre automáticamente con la clave de dispositivo.

**Migration**: La pantalla de desbloqueo solo aparece una vez en vaults antiguos, como paso de migración.

### Requirement: Bloqueo por inactividad y manual

**Reason**: La sesión de Supabase es la única puerta y el bloqueo local interrumpía el flujo.

**Migration**: Se retiran el bloqueo automático de 15 minutos y la acción «Bloquear ahora»; el contenido sigue cifrado en reposo.

### Requirement: Cambio de contraseña

**Reason**: Sin contraseña local no hay contraseña que cambiar.

**Migration**: No requiere acción; los datos siguen cifrados con la misma clave de datos.

