# producto/contactos Specification

## Purpose
TBD - created by archiving change group-contacts. Update Purpose after archive.

## Requirements

### Requirement: Libreta de contactos local

La aplicación SHALL permitir añadir personas a una libreta de contactos local con nombre, código de invitación de 8 dígitos, origen y estado pendiente, SHALL impedir duplicados por código y SHALL permitir eliminarlas. Los contactos SHALL cifrarse en reposo y entrar en las copias de seguridad, y SHALL NOT subirse a la nube mientras no exista sincronización compartida.

#### Scenario: Alta por código numérico

- **WHEN** se abre el apartado «Añadir contacto» y se pega un código de 8 dígitos
- **THEN** el contacto aparece en la libreta inferior con el código y el estado «Pendiente»
- **AND** se indica que el nombre se completará al sincronizar con la cuenta compartida
- **AND** el campo se vacía y se confirma el alta

#### Scenario: Alta por QR

- **WHEN** se escanea un QR de invitación con la cámara
- **THEN** se añade el contacto tomando el nombre que viaja en el QR
- **AND** la cámara se detiene al leer el primer resultado

#### Scenario: Alta por token o enlace

- **WHEN** se pega el token o el enlace completo de una invitación
- **THEN** la aplicación extrae el nombre y el código y añade el contacto con el nombre resuelto

#### Scenario: Código inválido

- **WHEN** el texto pegado no es un token de invitación válido
- **THEN** se muestra un error en el modal y no se crea ningún contacto

#### Scenario: Contacto duplicado

- **WHEN** se intenta añadir un código que ya está en la libreta
- **THEN** el alta se rechaza con un mensaje y la lista no cambia

#### Scenario: Eliminar contacto

- **WHEN** se pulsa eliminar en una fila de contacto
- **THEN** el contacto desaparece de la lista y se ofrece deshacer

#### Scenario: Cámara no disponible

- **WHEN** el navegador deniega el permiso de cámara
- **THEN** el modal muestra un error y sigue permitiendo pegar el código a mano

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

### Requirement: Acceso a contactos desde Grupos y Ajustes

La aplicación SHALL ofrecer el acceso al modal de contactos desde la pestaña Grupos y desde Ajustes.

#### Scenario: Acceso desde Grupos

- **WHEN** se pulsa «Contactos» junto al recuento de la pestaña de Grupos, en escritorio o móvil
- **THEN** se abre el modal de contactos sobre la pantalla actual sin cambiar de URL

#### Scenario: Acceso desde Ajustes

- **WHEN** se pulsa «Gestionar contactos» en la tarjeta de contactos de Ajustes
- **THEN** se abre el mismo modal sobre Ajustes sin cambiar de URL

### Requirement: Límites de esta fase

La aplicación SHALL dejar claro que los contactos son locales y que compartir grupos y cuentas conjuntas todavía no está disponible.

#### Scenario: Contacto pendiente

- **WHEN** se consulta un contacto añadido solo con su código numérico
- **THEN** se muestra como «Pendiente» y con «Nombre pendiente de sincronización» hasta que la cuenta compartida resuelva su nombre
- **AND** el modal explica que la sincronización de grupos y cuentas conjuntas llegará en un cambio posterior

#### Scenario: Sin grupos compartidos todavía

- **WHEN** se invita a un contacto
- **THEN** no se comparte ningún gasto, cuenta ni saldo hasta que exista la sincronización
