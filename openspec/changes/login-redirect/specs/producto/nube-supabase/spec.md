# Spec Delta

## ADDED Requirements

### Requirement: Carga en el botón accionado

Al enviar el acceso, la aplicación SHALL mostrar el indicador de carga únicamente en el botón que se ha pulsado y SHALL dibujarlo centrado dentro de ese botón. El resto de acciones del formulario MUST NOT mostrar el indicador.

#### Scenario: Envío con email

- **WHEN** la persona pulsa «Entrar» o «Crear cuenta»
- **THEN** solo ese botón muestra el indicador de carga centrado
- **AND** el botón de Google no muestra indicador

#### Scenario: Acceso con Google

- **WHEN** la persona pulsa el botón de Google
- **THEN** solo ese botón muestra el indicador de carga centrado
- **AND** el botón de enviar no muestra indicador

#### Scenario: Selector de datos locales

- **WHEN** la persona pulsa «Continuar» en el selector de datos locales
- **THEN** solo ese botón muestra el indicador de carga

## MODIFIED Requirements

### Requirement: Cuenta con email y contraseña

La aplicación SHALL permitir crear una cuenta y iniciar sesión con email y contraseña mediante Supabase Auth, SHALL mantener la sesión entre recargas y SHALL permitir cerrar sesión desde Ajustes.

#### Scenario: Alta de cuenta

- **WHEN** la persona introduce un email válido y una contraseña de al menos 8 caracteres y confirma el alta
- **THEN** se crea la cuenta y la sesión queda disponible para sincronizar
- **AND** el nombre se recoge en el asistente de primeros pasos o se toma del perfil que ya existiera

#### Scenario: Inicio de sesión

- **WHEN** la persona introduce las credenciales de una cuenta existente
- **THEN** se inicia la sesión, se recupera su perfil y se descargan sus datos tras decidir qué hacer con los datos locales cuando los haya

#### Scenario: Credenciales incorrectas

- **WHEN** el email o la contraseña no son válidos
- **THEN** se muestra un error comprensible y no se modifica ningún dato local ni remoto

#### Scenario: Confirmación de correo pendiente

- **WHEN** Supabase exige confirmar el email antes de abrir sesión
- **THEN** se explica que hay que revisar el correo y la aplicación sigue usable en modo local

#### Scenario: Cierre de sesión

- **WHEN** la persona pulsa «Cerrar sesión» en Ajustes
- **THEN** se elimina la sesión del dispositivo y la aplicación vuelve a `/entrar`
- **AND** los datos locales permanecen disponibles sin sincronizar para cuando vuelva a entrar

#### Scenario: Página de acceso dedicada

- **WHEN** la persona abre `/entrar`
- **THEN** ve la marca de Akari y el mismo formulario de acceso y alta que la modal, con «Iniciar sesión» preseleccionado
- **AND** si ya tiene una sesión de nube activa se le redirige al resumen

#### Scenario: Onboarding con sesión activa

- **WHEN** una persona con sesión iniciada abre `/onboarding` y no viene de crear la cuenta en `/entrar`
- **THEN** se le redirige al resumen sin repetir el asistente

### Requirement: Alta en dos pasos y salida sin cuenta

La pestaña «Crear cuenta» SHALL mostrar el acceso con Google y un formulario de email con «Continuar». Al continuar SHALL pedir la contraseña dos veces antes de crear la cuenta. «Continuar sin registrarte» SHALL estar siempre visible debajo del formulario, tanto en iniciar sesión como en crear cuenta.

#### Scenario: Alta en dos pasos

- **WHEN** la persona escribe su email y pulsa «Continuar»
- **THEN** se muestra el paso de contraseña con los campos «Contraseña» y «Repite la contraseña»
- **AND** puede volver al email con «Cambiar email» sin cerrar la modal

#### Scenario: Nombre en el onboarding

- **WHEN** la persona crea la cuenta desde `/entrar`
- **THEN** el acceso solo pide email y contraseña
- **AND** el nombre se recoge después en el asistente de primeros pasos

#### Scenario: Contraseñas distintas

- **WHEN** las dos contraseñas no coinciden
- **THEN** se muestra un error y no se crea la cuenta

#### Scenario: Google en el mismo sitio

- **WHEN** se compara iniciar sesión con crear cuenta
- **THEN** el botón de Google aparece en la parte superior del formulario en ambos modos
- **AND** al pulsar «Continuar» en el alta, el botón de Google desaparece para dejar solo el paso de contraseña

#### Scenario: Seguir sin registrarse

- **WHEN** se pulsa «Continuar sin registrarte» desde cualquiera de las dos pestañas
- **THEN** la ruta de acceso crea una sesión temporal local y vuelve a la app sin crear cuenta
- **AND** no se modifica ningún dato financiero local ni remoto
