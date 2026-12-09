# Spec Delta

## MODIFIED Requirements

### Requirement: Compuerta de acceso a la app

Las rutas de la aplicación SHALL requerir un usuario de nube o una sesión temporal local. Sin sesión, la aplicación SHALL redirigir a `/entrar`. El espacio local SHALL abrirse automáticamente con su clave de dispositivo y MUST NOT pedir una contraseña adicional. La compuerta SHALL aplicarse tanto si Supabase está configurado como si no.

#### Scenario: Dispositivo sin usuario

- **WHEN** la persona abre una ruta de la app como `/`, `/movimientos` o `/ajustes` sin usuario de nube ni sesión temporal
- **THEN** la aplicación redirige a `/entrar`
- **AND** no muestra el contenido de la ruta solicitada

#### Scenario: Espacio local bloqueado

- **WHEN** la persona abre una ruta con datos locales cifrados
- **THEN** la aplicación descifra el espacio automáticamente y muestra cuentas, movimientos, grupos o ajustes
- **AND** no aparece ninguna pantalla de contraseña local

#### Scenario: Sesión de nube perdida

- **WHEN** la sesión de Supabase caduca o deja de estar disponible mientras se usa la app
- **THEN** la aplicación redirige a `/entrar`
- **AND** los datos locales permanecen guardados en el dispositivo

#### Scenario: Cierre de sesión

- **WHEN** la persona pulsa «Cerrar sesión» desde Ajustes
- **THEN** la aplicación redirige a `/entrar` sin dejar una sesión temporal activa
- **AND** los datos locales siguen disponibles cuando vuelva a entrar, sin pedir contraseña local

#### Scenario: Instalación sin Supabase

- **WHEN** la instalación no tiene Supabase configurado y no hay usuario
- **THEN** la aplicación redirige a `/entrar`
- **AND** la ruta explica que la nube no está disponible y ofrece continuar sin cuenta
