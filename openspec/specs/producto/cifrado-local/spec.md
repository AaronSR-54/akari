# producto/cifrado-local Specification

## Purpose
Proteger los datos financieros guardados en el dispositivo mediante una contraseña local, de modo que IndexedDB y las copias no se puedan leer sin desbloquear el espacio, sin prometer cifrado de extremo a extremo ni ocultar los datos al administrador de Supabase.

## Requirements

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

### Requirement: Descarte de un vault antiguo

Si existe un vault de la versión anterior con contraseña local, la aplicación MUST NOT mostrar ninguna pantalla de clave. SHALL descartar el espacio local antiguo, crear un vault nuevo con clave de dispositivo y continuar; los datos locales antiguos se pierden y la sesión de Supabase permite volver a sincronizarlos.

#### Scenario: Apertura con un vault antiguo

- **WHEN** la persona abre la aplicación y existe un vault de la versión anterior con contraseña
- **THEN** la aplicación no pide ninguna clave, descarta los datos locales antiguos y crea un vault nuevo con clave de dispositivo
- **AND** la ruta sigue el flujo normal: onboarding si faltan ajustes o la app si ya hay sesión

#### Scenario: Datos locales descartados

- **WHEN** se descarta el vault antiguo
- **THEN** las cuentas, movimientos, grupos y ajustes locales anteriores dejan de estar disponibles en este dispositivo
- **AND** con una cuenta de Supabase conectada se pueden volver a descargar desde la nube
