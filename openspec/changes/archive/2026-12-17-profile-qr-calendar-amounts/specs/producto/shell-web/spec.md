## MODIFIED Requirements

### Requirement: Panel unificado de perfil y ajustes

La ruta `/ajustes` SHALL ser la única superficie de perfil y ajustes, y SHALL mostrar y permitir editar el nombre de la persona junto a la configuración local sin introducir autenticación, cifrado ni sincronización. La tarjeta de perfil SHALL mostrar el estado de cuenta y sincronización, la divisa principal, el día de ingreso principal y el correo cuando haya cuenta conectada, además del QR de contacto propio que abre su detalle al pulsarlo.

#### Scenario: Identidad en el panel

- **WHEN** se abre `/ajustes` desde el avatar del shell
- **THEN** el panel muestra una sección de perfil con la misma identidad que muestra el shell y conserva las opciones de datos locales existentes

#### Scenario: Edición del nombre

- **WHEN** se guarda un nombre válido desde la sección de perfil
- **THEN** el panel, el avatar de todas las variantes del shell y el saludo del resumen muestran el nombre guardado sin salir de la aplicación

#### Scenario: Invitación de contacto en la tarjeta de usuario

- **WHEN** se consulta la tarjeta de perfil en `/ajustes`
- **THEN** muestra solo el QR de contacto propio; al pulsarlo se abre el detalle con el QR grande, el código numérico y la acción de copiarlo
- **AND** junto al nombre aparece un badge con el estado de cuenta y, cuando aplica, el detalle de cambios pendientes o última sincronización
- **AND** la tarjeta muestra divisa principal, día de ingreso principal y correo solo si hay cuenta conectada, sin subtítulo ni bloques densos de cuenta o sincronización
- **AND** editar el nombre del perfil actualiza el nombre accesible y el contenido del QR sin recargar la página

#### Scenario: Perfil fijo y apartados con scroll

- **WHEN** se abre `/ajustes` en escritorio
- **THEN** la tarjeta de perfil queda en la columna izquierda, siempre visible, y los demás apartados se apilan en una única columna derecha con scroll propio
- **AND** al desplazar la columna derecha la tarjeta de perfil no se mueve
- **AND** en móvil ambas columnas se apilan y el scroll sigue siendo el de la página

#### Scenario: Identidad sin credenciales

- **WHEN** se consulta o edita la sección de perfil
- **THEN** la aplicación no pide credenciales ni envía datos a un servidor, y la identidad sigue siendo local al dispositivo
