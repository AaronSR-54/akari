# Design

## Context

- Los datos viven en IndexedDB y se cifran en reposo con la bóveda local; `DATA_TABLES` decide qué se cifra y qué entra en las copias.
- `Repositories` es el puerto del dominio; los casos de uso reciben ese contrato y no conocen Dexie.
- La nube está pensada para filas de un único `user_id`; no hay tablas de miembros compartidos ni políticas para leer filas de otra persona.
- La app ya tiene un patrón de modal reutilizable y una pantalla de Grupos con acciones en cabecera y en móvil.

## Goals / Non-Goals

**Goals:**

- Añadir contactos y compartir una invitación sin tocar la base remota ni el motor de sincronización.
- Mantener el modelo preparado para que la sincronización real añada el vínculo `linkedUserId` más adelante.
- Que el flujo funcione en local y quede cubierto por pruebas.

**Non-Goals:**

- Compartir grupos o cuentas entre usuarios ahora.
- Implementar invitaciones con caducidad, revocación o verificación en servidor.
- Resolver el nombre del contacto a partir de un código corto sin payload.
- Cambiar el modelo de membresía de grupos o cuentas.

## Decisions

### Contacto local con invitación autocontenida

`Contact` guarda `name`, `inviteCode`, `source`, `status: 'pending'` y un `linkedUserId` opcional reservado. El código visible es numérico de 8 dígitos (`1234-5678`). El QR y el token `AK1-` llevan además el nombre en un JSON base64url; también se acepta una URL `akari://contact?…`.

**Por qué:** permite añadir por QR o pegando el código sin backend. El código numérico es fácil de dictar; el QR resuelve el nombre automáticamente y, al teclear solo el código, el contacto queda con el nombre pendiente hasta que la sincronización lo resuelva desde la cuenta compartida. El token no contiene secretos, solo el nombre visible y el código. El estado queda pendiente para que la UI no prometa una sincronización que aún no existe.

### Código propio estable en `Settings`

El código de invitación se genera una vez con `crypto.getRandomValues` y se guarda en `Settings.contactCode`. El QR se compone con el nombre visible del perfil y ese código.

**Por qué:** no hace falta una tabla nueva para el lado invitador y el código sobrevive a recargas. Cuando exista backend, ese código se podrá registrar o sustituir por uno emitido por el servidor.

### Tabla `contacts` cifrada y solo local

Se añade `contacts` a Dexie (v8), a `DATA_TABLES` y a las copias de seguridad, pero **no** a `SYNC_TABLES`. La sincronización remota sigue ignorándola.

**Por qué:** los contactos son datos personales y deben estar cifrados en reposo y en las copias. No deben subirse a Supabase con el modelo actual, que los trataría como filas privadas sin valor compartido.

### Modal único desde Grupos y Ajustes

`ContactsDialog` se abre desde un botón secundario en la cabecera de Grupos (y en móvil) y desde una tarjeta en Ajustes. El modal usa `height="content"` para no ocupar el 90 % del viewport con un contenido corto. Dentro, un `SlidingTabs` separa **Tu invitación** (QR y código) de **Añadir contacto** (pegar código o escanear); la libreta queda debajo de ambos apartados para que el alta se vea reflejada sin cambiar de pestaña. Al salir del apartado de alta, la cámara se desmonta y se detiene.

**Por qué:** un solo componente evita dos flujos y deja claro que los contactos pertenecen a la persona, no a un grupo concreto.

### Altura animada en las modales

`Modal` mantiene una altura explícita mientras está abierto y la actualiza cuando cambian la cabecera, el cuerpo o el pie, o al redimensionar la ventana. El cambio se anima con `transition: height` (`duration-base`); al cerrar se retira la altura para no fijar el panel. Solo se activa en modales de alto automático (contenido, o escritorio con alto flexible); las hojas inferiores de altura fija no se animan. Con `prefers-reduced-motion` la transición se desactiva.

**Por qué:** al separar «Tu invitación» y «Añadir contacto» en pestañas, el modal cambia de alto; sin animación el salto es brusco. Hacerlo en `Modal` lo aplica a todas las modales, no solo a contactos.

### QR y cámara

`qrcode.react` pinta el QR como SVG con colores tomados de tokens primitivos para conservar contraste en claro y oscuro. `@zxing/browser` se importa de forma dinámica al pulsar «Escanear QR» y se detiene al cerrar el modal, al desmontar o al leer el primer resultado.

**Por qué:** el SVG es nítido y no requiere canvas; la importación dinámica mantiene la cámara fuera del bundle inicial de las pantallas.

## Risks / Trade-offs

- **La invitación no identifica a una cuenta real** → se muestra como pendiente y se explica que la sincronización llegará después.
- **El código propio es local** → si se cambia de dispositivo no se conserva; se resolverá con el código emitido por el servidor en el change de sincronización.
- **Permisos de cámara** → si se rechazan, el modal muestra un error y sigue permitiendo pegar el código.
- **El token puede ser largo para teclearlo** → se ofrece copiar y QR; el pegado sigue siendo el camino principal.
