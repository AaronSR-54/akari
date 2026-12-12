# Spec Delta

## ADDED Requirements

### Requirement: Acceso con Google desde la app nativa

En la app nativa, el acceso con Google SHALL abrirse en el navegador del sistema y MUST NOT navegar el WebView a la página de autorización. El retorno SHALL apuntar a la app mediante un esquema propio, no a una URL web.

#### Scenario: Inicio del flujo en la app nativa

- **WHEN** la persona pulsa «Iniciar sesión con Google» o «Registrarse con Google» dentro de la app nativa
- **THEN** el flujo se abre en el navegador del sistema
- **AND** el WebView conserva la pantalla de acceso de la app
- **AND** el destino de retorno es el esquema propio de la app

#### Scenario: Navegador web sin app nativa

- **WHEN** la persona usa el acceso con Google desde el navegador
- **THEN** el retorno sigue siendo la ruta web de acceso, como hoy

#### Scenario: Flujo cancelado o fallido

- **WHEN** la persona cierra el navegador sin completar el acceso o el proveedor devuelve un error
- **THEN** la app vuelve a mostrar el formulario sin sesión
- **AND** explica que no se ha completado el acceso

### Requirement: Retorno del acceso con Google a la app nativa

La app nativa SHALL capturar el retorno del flujo OAuth, canjearlo por una sesión en el mismo origen y continuar el flujo de acceso existente: asistente para una cuenta nueva, resumen para una cuenta existente, con la elección de datos locales intacta.

#### Scenario: Retorno con la app en segundo plano

- **WHEN** el navegador devuelve el control a la app tras completar el acceso
- **THEN** la app canjea el retorno por una sesión y queda conectada
- **AND** continúa al destino que corresponda sin pedir las credenciales otra vez

#### Scenario: Retorno con la app cerrada

- **WHEN** el sistema abre la app desde cero con el retorno del flujo OAuth
- **THEN** la sesión queda iniciada igual que en el caso anterior
- **AND** la app no se queda en una pantalla de acceso vacía

#### Scenario: Datos locales sin cuenta

- **WHEN** la persona eligió sincronizar o sustituir sus datos locales antes de abrir el flujo y vuelve del OAuth
- **THEN** se aplica esa elección y no se vuelve a preguntar

#### Scenario: Alta con Google en la app nativa

- **WHEN** la cuenta se crea con Google desde la app nativa y el asistente no estaba completado
- **THEN** al volver se abre el asistente de primeros pasos
