# Cifrado local

El espacio local de Akari se cifra en reposo con una clave de dispositivo que no hay que recordar. La sesión de Supabase (o la sesión temporal local) es la única puerta visible. Este documento describe el modelo de amenaza, el formato y los límites; la implementación vive en `packages/data/src/crypto/`.

## Alcance

Protege:

- La lectura directa de IndexedDB desde las herramientas del navegador.
- Copias exportadas y perdidas, que mantienen su propia contraseña.
- Robo del dispositivo con la sesión cerrada.

No protege:

- Malware, XSS o una persona con acceso al perfil del navegador mientras la app puede ejecutar código.
- El administrador de Supabase ni la base remota: la nube sigue recibiendo filas en claro.
- La pérdida del perfil del navegador: sin la clave de dispositivo los datos locales no se recuperan.

La demo de desarrollo queda fuera del cifrado porque son datos de ejemplo.

## Claves

| Elemento | Detalle |
|---|---|
| DEK | 32 bytes aleatorios; clave AES-256-GCM de los datos. |
| Clave de dispositivo | AES-GCM de 256 bits generada como `CryptoKey` no exportable y persistida en IndexedDB. |

La DEK se envuelve con AES-GCM usando la clave de dispositivo. Al arrancar se recupera esa clave y se desenvuelve la DEK sin pedir nada. AAD usado: `akari:vault:device:v1`.

Un vault antiguo con contraseña (versión 1) se descarta al abrir: no se migra, no se pide su contraseña y sus datos locales dejan de estar disponibles.

## Formato del vault

Fila `id: 'vault'` en la tabla `vault`:

```json
{
  "id": "vault",
  "format": "akari-vault",
  "version": 2,
  "device": { "iv": "…", "ciphertext": "…" },
  "deviceKey": "CryptoKey (no exportable, structured clone)",
  "createdAt": "…",
  "updatedAt": "…"
}
```

`deviceKey` no es JSON: IndexedDB la guarda mediante structured clone. El tag de AES-GCM detecta una clave o un vault manipulados.

Un vault de la versión 1 conserva `kdf`, `wrappedDek`, `recovery` y `autoLockMinutes`. La app lo detecta, borra el espacio local y crea un vault v2 limpio. Los datos locales antiguos no se recuperan; con Supabase se vuelven a descargar de la nube.

## Formato de fila

Las tablas con datos de la persona guardan:

```json
{
  "id": "mov-1",
  "accountId": "acc-1",
  "date": "2026-11-02",
  "recurrenceId": "rec-1",
  "__v": 1,
  "__enc": "v1.<iv-base64>.<ciphertext-base64>"
}
```

El JSON cifrado contiene la entidad completa. El AAD es `akari:row:v1:<tabla>:<id>`, así que mover un sobre a otra fila o tabla falla. Al abrir se comprueba que los campos índice en claro coinciden con los descifrados.

Campos que permanecen en claro (los únicos que las consultas indexadas necesitan):

| Tabla | Campos |
|---|---|
| `accounts` | `id` |
| `movements` | `id`, `accountId`, `date`, `recurrenceId` |
| `recurrences` | `id` |
| `installments` | `id`, `accountId` |
| `categoryBudgets` | `id` |
| `categories` | `id` |
| `groups` | `id` |
| `groupExpenses` | `id`, `groupId`, `date` |
| `transfers` | `id`, `groupId` |
| `settings` | `id` |

Se acepta la fuga de metadatos: se puede ver cuántas entidades hay, sus fechas y a qué cuenta o grupo pertenecen, pero no importes, conceptos, nombres ni repartos. `syncState` y `syncMeta` guardan solo claves e identificadores.

## Migración y rollback

1. La versión 7 de Dexie añade la tabla `vault` y reduce los índices; no cifra nada por sí sola.
2. Al abrir sin vault, la app crea la clave de datos y la clave de dispositivo, sella las filas y entra sin pedir contraseña. Si encuentra un vault v1, descarta el espacio local y crea uno nuevo.
3. `sealDatabase` calcula todos los sobres fuera de la transacción y luego los escribe de una vez; es idempotente y salta las filas que ya tienen `__enc`.
4. El vault se escribe al final. Si algo falla antes, las filas siguen en claro y la migración se puede reintentar en la siguiente apertura.
5. Rollback: una versión anterior no puede leer filas selladas ni un vault v2. Volver atrás exige restaurar una copia exportada desde la versión anterior.

Riesgo de despliegue: una pestaña con la versión antigua abierta durante la migración puede escribir filas en claro después. Hay que recargar todas las pestañas tras desplegar.

## Desbloqueo y bloqueo

- No hay contraseña local, clave de recuperación ni bloqueo por inactividad o manual.
- La clave de datos se desenvuelve en cada arranque con la clave de dispositivo.
- Si la clave de dispositivo no se puede leer, la app muestra el error de apertura y no borra los datos.
- No hay intentos fallidos ni espera creciente: no existe ninguna clave que introducir.

## Copias

La exportación pide la contraseña de la copia, deriva una clave con un salt nuevo y cifra el JSON con AES-GCM y AAD `akari:backup:v1`. Esa contraseña es independiente del vault del dispositivo y permite restaurar el archivo en otro navegador. El archivo no incluye la DEK ni el vault:

```json
{
  "app": "akari",
  "format": "akari-backup-v1",
  "schemaVersion": 7,
  "exportedAt": "…",
  "kdf": { "name": "PBKDF2", "hash": "SHA-256", "iterations": 600000, "salt": "…" },
  "iv": "…",
  "ciphertext": "…"
}
```
