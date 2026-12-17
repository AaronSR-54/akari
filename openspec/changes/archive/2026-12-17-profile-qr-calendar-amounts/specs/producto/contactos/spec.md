## MODIFIED Requirements

### Requirement: Invitación propia por QR y código

La aplicación SHALL mostrar en el modal una invitación propia con QR y un código numérico de 8 dígitos copiable, generada a partir del nombre visible del perfil y un código estable guardado en los ajustes locales. SHALL mostrar un QR de contacto en la tarjeta de usuario de Ajustes que abra el detalle de la misma invitación, con el nombre y el código sincronizados entre ambas superficies.

#### Scenario: Ver y copiar la invitación

- **WHEN** se abre el modal de contactos y se elige el apartado «Tu invitación»
- **THEN** se muestra el QR de invitación, el código numérico y la acción de copiarlo
- **AND** copiar confirma la acción sin cerrar el modal
- **AND** el QR conserva el nombre para que la otra persona no tenga que escribirlo

#### Scenario: Separar invitación y alta

- **WHEN** se abre el modal de contactos
- **THEN** muestra dos apartados, «Tu invitación» y «Añadir contacto», con la libreta de contactos debajo
- **AND** cambiar de apartado no cierra el modal ni pierde la libreta
- **AND** la cámara se detiene al salir del apartado de alta

#### Scenario: Código estable

- **WHEN** se cierra y se vuelve a abrir el modal o se recarga la app
- **THEN** la invitación conserva el mismo código

#### Scenario: Invitación en la tarjeta de usuario

- **WHEN** se abre Ajustes y se consulta la tarjeta de perfil
- **THEN** solo se ve el QR de contacto propio, sin el código ni textos de invitación alrededor
- **AND** al pulsar el QR se abre el detalle de la invitación con el QR grande, el código numérico de 8 dígitos y la acción de copiarlo
- **AND** la invitación comparte el mismo código estable que el modal de Contactos aunque el modal no se haya abierto antes
- **AND** cambiar el nombre del perfil actualiza el nombre que viaja en el QR sin regenerar el código

#### Scenario: QR legible

- **WHEN** se muestra el QR en tema claro u oscuro
- **THEN** mantiene contraste suficiente para poder escanearlo
