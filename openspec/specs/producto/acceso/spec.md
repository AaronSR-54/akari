# Producto · Acceso Specification

## Purpose

Definir qué sesión permite usar Akari y cómo se protegen las rutas de la aplicación, diferenciando la cuenta de nube, la sesión temporal local y las excepciones de acceso.

## Requirements

### Requirement: Compuerta de acceso a la app

Las rutas de la aplicación SHALL requerir un usuario de nube o una sesión temporal local y SHALL exigir desbloquear el espacio local cuando exista una contraseña local. Sin sesión, la aplicación SHALL redirigir a `/entrar`. Sin desbloqueo, SHALL mostrar la pantalla de desbloqueo y MUST NOT mostrar el contenido de la ruta. La compuerta SHALL aplicarse tanto si Supabase está configurado como si no.

#### Scenario: Dispositivo sin usuario

- **WHEN** la persona abre una ruta de la app como `/`, `/movimientos` o `/ajustes` sin usuario de nube ni sesión temporal
- **THEN** la aplicación redirige a `/entrar`
- **AND** no muestra el contenido de la ruta solicitada

#### Scenario: Espacio local bloqueado

- **WHEN** la persona abre una ruta con datos locales y el espacio cifrado está bloqueado
- **THEN** la aplicación muestra la pantalla de desbloqueo
- **AND** no muestra cuentas, movimientos, grupos ni ajustes hasta desbloquear

#### Scenario: Sesión de nube perdida

- **WHEN** la sesión de Supabase caduca o deja de estar disponible mientras se usa la app
- **THEN** la aplicación redirige a `/entrar`
- **AND** los datos locales permanecen guardados en el dispositivo

#### Scenario: Cierre de sesión

- **WHEN** la persona pulsa «Cerrar sesión» desde Ajustes
- **THEN** la aplicación redirige a `/entrar` sin dejar una sesión temporal activa
- **AND** los datos locales siguen disponibles cuando vuelva a entrar y desbloquee

#### Scenario: Instalación sin Supabase

- **WHEN** la instalación no tiene Supabase configurado y no hay usuario
- **THEN** la aplicación redirige a `/entrar`
- **AND** la ruta explica que la nube no está disponible y ofrece continuar sin cuenta

### Requirement: Rutas exentas de la compuerta

La compuerta MUST NOT aplicarse a `/entrar`, a `/onboarding` ni al modo demo de desarrollo. Estas rutas SHALL seguir siendo accesibles sin usuario para permitir iniciar sesión, completar el perfil o revisar la demo.

#### Scenario: Acceso público

- **WHEN** la persona abre `/entrar` sin usuario
- **THEN** la ruta muestra el formulario de acceso y la salida sin cuenta

#### Scenario: Onboarding directo

- **WHEN** la persona abre `/onboarding` sin usuario
- **THEN** el asistente de primeros pasos se muestra y puede completarse u omitirse
- **AND** al terminar sin cuenta se crea una sesión temporal antes de abrir la app

#### Scenario: Modo demo de desarrollo

- **WHEN** la app arranca con el modo demo activo
- **THEN** abre directamente sin exigir usuario y no redirige a `/entrar`

### Requirement: Sesión temporal local

La aplicación SHALL crear una sesión temporal local cuando la persona pulse «Continuar sin registrarte» o termine el onboarding sin cuenta. La sesión SHALL persistir entre recargas del dispositivo, MUST NOT sincronizarse con la nube y SHALL contar como usuario para la compuerta de acceso.

#### Scenario: Continuar sin registrarte

- **WHEN** la persona pulsa «Continuar sin registrarte» en `/entrar`
- **THEN** se crea la sesión temporal y se abre el destino local que corresponda
- **AND** no se crea ninguna cuenta ni se modifica ningún dato financiero

#### Scenario: Persistencia entre recargas

- **WHEN** la persona recarga la app después de crear la sesión temporal
- **THEN** la compuerta la deja entrar sin volver a pedir acceso

#### Scenario: Conectar una cuenta

- **WHEN** la persona inicia sesión o crea una cuenta teniendo una sesión temporal
- **THEN** la sesión temporal se descarta y pasa a contar solo el usuario de nube
- **AND** los datos locales se resuelven con el selector de datos ya existente

#### Scenario: Sesión temporal sin nube

- **WHEN** la instalación no tiene Supabase configurado
- **THEN** la sesión temporal permite usar la app en local sin intentar sincronizar
