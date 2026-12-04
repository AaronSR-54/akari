# producto/cifrado-local Specification

## Purpose
Proteger los datos financieros guardados en el dispositivo mediante una contraseña local, de modo que IndexedDB y las copias no se puedan leer sin desbloquear el espacio, sin prometer cifrado de extremo a extremo ni ocultar los datos al administrador de Supabase.

## Requirements

### Requirement: Cifrado de los datos en reposo

La aplicación SHALL guardar las entidades financieras cifradas en IndexedDB y MUST NOT dejar en claro importes, saldos, conceptos, notas, nombres de personas ni repartos. Solo podrán quedar legibles los campos necesarios para indexar y ordenar.

#### Scenario: Inspección del almacenamiento bloqueado

- **WHEN** una persona inspecciona IndexedDB con la aplicación bloqueada o cerrada
- **THEN** las filas financieras no muestran importes, conceptos, nombres ni notas legibles
- **AND** no se puede reconstruir el contenido sin la contraseña local o la clave de recuperación

#### Scenario: Lectura normal desbloqueada

- **WHEN** el espacio está desbloqueado y la persona navega por el resumen, los movimientos o los grupos
- **THEN** la aplicación muestra los datos descifrados con el mismo comportamiento que antes del cifrado
- **AND** los filtros, el orden por fecha y la sincronización siguen funcionando

### Requirement: Creación de la contraseña local

La primera vez que se usa el espacio local real, la aplicación SHALL pedir crear una contraseña de al menos 8 caracteres y confirmarla antes de guardar datos financieros. La aplicación MUST explicar que sin la contraseña o la clave de recuperación los datos no se pueden recuperar.

#### Scenario: Primera configuración

- **WHEN** la persona entra en una ruta con datos locales y todavía no existe contraseña
- **THEN** se muestra la pantalla de creación con contraseña y confirmación
- **AND** no se permite continuar si la contraseña es más corta que 8 caracteres o no coincide

#### Scenario: Contraseña recordada solo por la persona

- **WHEN** se crea la contraseña
- **THEN** la aplicación no guarda la contraseña en claro ni la envía a la nube
- **AND** solo conserva la clave de datos envuelta y los parámetros de derivación

### Requirement: Clave de recuperación

Al crear la contraseña, la aplicación SHALL generar y mostrar una clave de recuperación de un solo uso, SHALL pedir confirmación de que se ha guardado y SHALL permitir desbloquear con ella si se olvida la contraseña.

#### Scenario: Entrega de la clave

- **WHEN** la persona termina de crear la contraseña
- **THEN** se muestra la clave de recuperación una sola vez con una acción para copiarla
- **AND** se advierte de que sin la contraseña ni la clave los datos cifrados se pierden

#### Scenario: Desbloqueo con la clave

- **WHEN** la persona elige «Usar clave de recuperación» e introduce una clave válida
- **THEN** el espacio se desbloquea y se ofrece crear una contraseña nueva
- **AND** una clave incorrecta muestra el mismo error que una contraseña incorrecta

### Requirement: Desbloqueo del espacio

La aplicación SHALL exigir la contraseña local para abrir un espacio cifrado y MUST mostrar un error uniforme cuando la contraseña no es válida, sin revelar si los datos existen y sin borrar nada.

#### Scenario: Contraseña correcta

- **WHEN** la persona introduce la contraseña correcta
- **THEN** el espacio se desbloquea y se muestra la ruta solicitada con sus datos

#### Scenario: Contraseña incorrecta

- **WHEN** la persona introduce una contraseña incorrecta
- **THEN** se muestra un mensaje de error que no distingue entre contraseña errónea y datos ilegibles
- **AND** los datos siguen intactos y se puede reintentar

#### Scenario: Intentos repetidos

- **WHEN** se encadenan varios intentos fallidos
- **THEN** la espera antes de reintentar aumenta de forma progresiva
- **AND** la espera se reinicia tras un desbloqueo correcto

### Requirement: Bloqueo por inactividad y manual

La aplicación SHALL bloquear el espacio tras un periodo de inactividad y SHALL ofrecer un bloqueo manual. Al bloquear MUST descartar la clave de memoria, ocultar el contenido y mantener los datos guardados.

#### Scenario: Inactividad

- **WHEN** no hay actividad durante el periodo configurado, 15 minutos por defecto
- **THEN** la aplicación se bloquea y sustituye el contenido por la pantalla de desbloqueo

#### Scenario: Bloqueo manual

- **WHEN** la persona pulsa «Bloquear ahora»
- **THEN** la aplicación se bloquea sin cerrar la sesión de nube ni borrar datos

#### Scenario: Varias pestañas

- **WHEN** se bloquea el espacio en una pestaña
- **THEN** las demás pestañas de la misma aplicación dejan de mostrar los datos y piden desbloqueo

### Requirement: Migración de un espacio sin cifrar

La aplicación SHALL migrar los datos existentes a cifrado al crear la primera contraseña, SHALL conservar todas las entidades y MUST dejar el espacio intacto y recuperable si la migración falla.

#### Scenario: Instalación existente

- **WHEN** una persona con datos en claro abre la versión con cifrado
- **THEN** se le pide crear la contraseña y la clave de recuperación
- **AND** al terminar, todas sus cuentas, movimientos, grupos y ajustes siguen disponibles y ya cifrados

#### Scenario: Migración fallida

- **WHEN** la migración se interrumpe o falla antes de terminar
- **THEN** los datos anteriores no se borran ni se dan por cifrados
- **AND** la siguiente apertura permite reintentar la migración sin pérdida

### Requirement: Cambio de contraseña

La aplicación SHALL permitir cambiar la contraseña local comprobando la actual, y MUST hacerlo sin volver a cifrar las filas ni perder la clave de recuperación anterior.

#### Scenario: Cambio correcto

- **WHEN** la persona introduce la contraseña actual y una nueva válida
- **THEN** la siguiente apertura pide la contraseña nueva
- **AND** los datos y la clave de recuperación siguen siendo válidos

#### Scenario: Contraseña actual incorrecta

- **WHEN** la contraseña actual no es válida
- **THEN** el cambio se rechaza con el error uniforme y la contraseña anterior sigue activa

### Requirement: Límites explícitos del cifrado

La aplicación MUST NOT presentar el cifrado local como cifrado de extremo a extremo ni como protección frente al administrador de Supabase. La nube SHALL seguir recibiendo las filas descifradas y la demo SHALL quedar fuera del espacio cifrado.

#### Scenario: Aviso en ajustes

- **WHEN** la persona consulta la información de seguridad en Ajustes
- **THEN** se explica que el cifrado protege el dispositivo y las copias
- **AND** se avisa de que Supabase y su administrador pueden leer los datos sincronizados

#### Scenario: Demo

- **WHEN** la aplicación arranca en modo demo de desarrollo
- **THEN** la demo no exige contraseña local
- **AND** el espacio demo se identifica como datos de ejemplo y no se mezcla con el espacio real
