# Cifrado local

El espacio local de Akari se cifra en reposo con una contraseña que solo conoce la persona. Este documento describe el modelo de amenaza, el formato y los límites; la implementación vive en `packages/data/src/crypto/`.

## Alcance

Protege:

- IndexedDB leída desde el perfil del navegador sin desbloquear.
- Copias exportadas y perdidas.
- Robo del dispositivo con la sesión cerrada.

No protege:

- Malware o keylogger con el espacio desbloqueado.
- XSS mientras la app está abierta (lo mitiga la CSP).
- El administrador de Supabase ni la base remota: la nube sigue recibiendo filas en claro.
- La pérdida de la contraseña y de la clave de recuperación: sin ambas, los datos no se recuperan.

La demo de desarrollo queda fuera del cifrado porque son datos de ejemplo.

## Claves

| Elemento | Detalle |
|---|---|
| DEK | 32 bytes aleatorios; clave AES-256-GCM de los datos. |
| KEK de contraseña | PBKDF2-SHA-256, 600.000 iteraciones, salt de 16 bytes. |
| Clave de recuperación | 20 bytes aleatorios en base32 de Crockford (160 bits), agrupada en bloques de 4. |
| KEK de recuperación | HKDF-SHA-256 sobre la clave de recuperación con salt propio; no necesita estirar porque ya tiene 160 bits. |

La DEK se envuelve dos veces con AES-GCM: una con la contraseña y otra con la clave de recuperación. Cambiar la contraseña solo vuelve a envolver la DEK; las filas no se recifran.

AAD usados:

- `akari:vault:passcode:v1`
- `akari:vault:recovery:v1`

## Formato del vault

Fila `id: 'vault'` en la tabla `vault`, sin cifrar porque no contiene secretos en claro:

```json
{
  "id": "vault",
  "format": "akari-vault",
  "version": 1,
  "kdf": { "name": "PBKDF2", "hash": "SHA-256", "iterations": 600000, "salt": "…" },
  "wrappedDek": { "iv": "…", "ciphertext": "…" },
  "recovery": { "salt": "…", "iv": "…", "ciphertext": "…" },
  "autoLockMinutes": 15,
  "createdAt": "…",
  "updatedAt": "…"
}
```

El tag de AES-GCM detecta una contraseña incorrecta; cualquier fallo se traduce al mismo error para no distinguir causas.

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
2. Al abrir sin vault, la app pide crear la contraseña y la clave de recuperación.
3. `sealDatabase` calcula todos los sobres fuera de la transacción y luego los escribe de una vez; es idempotente y salta las filas que ya tienen `__enc`.
4. El vault se escribe al final. Si algo falla antes, las filas siguen en claro y la migración se puede reintentar.
5. Rollback: una versión anterior no puede leer filas selladas. Volver atrás exige restaurar una copia exportada desde la versión anterior.

Riesgo de despliegue: una pestaña con la versión antigua abierta durante la migración puede escribir filas en claro después. Hay que recargar todas las pestañas tras desplegar.

## Bloqueo

- La clave vive solo en memoria; recargar bloquea.
- Bloqueo por inactividad a los 15 minutos (configurable en el vault) y botón «Bloquear ahora».
- `BroadcastChannel('akari-vault')` propaga el bloqueo y los cambios de contraseña al resto de pestañas.
- Los intentos fallidos se cuentan en `localStorage` con espera creciente (30 s, 1 min, 2 min, 4 min, máximo 5 min). Esto frena el intento casual en la interfaz, no un ataque offline al archivo.

## Copias

La exportación pide la contraseña, deriva una clave con un salt nuevo y cifra el JSON con AES-GCM y AAD `akari:backup:v1`. El archivo no incluye la DEK ni el vault:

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

Si se cambia la contraseña, una copia antigua sigue pidiendo la contraseña con la que se exportó. La importación acepta el JSON legado solo después de un aviso explícito y vuelve a cifrar las filas con la DEK actual.

## Sincronización

El motor descifra la entidad en memoria antes de `toRemoteRow` y cifra la fila al aplicarla desde la nube. Supabase no cambia: recibe y devuelve filas en claro. Mientras el espacio está bloqueado no se sincroniza porque la aplicación no está montada.

## Rendimiento

El sobre se descifra fila a fila; con los datos de ejemplo el resumen carga en unos 2,4 s incluyendo el arranque completo (medido en el E2E de escritorio y móvil). Dentro de una transacción de Dexie las lecturas se hacen en serie porque varios `waitFor` concurrentes dejaban la transacción esperando indefinidamente; por eso `registerDuePayments` también lee sus tablas una detrás de otra.

## Mapas de código

- `crypto/encoding.ts`: base64, base32 de Crockford y bytes aleatorios.
- `crypto/keys.ts`: PBKDF2, HKDF, envoltura AES-GCM y constantes.
- `crypto/vault.ts`: formato del vault, creación, desbloqueo y cambio de contraseña.
- `crypto/sealed.ts`: sobre por fila y comprobación de integridad.
- `crypto/seal-database.ts`: migración idempotente.
- `crypto/codec.ts`: modo `plain`, `locked` o `unlocked` que usan repositorios y sincronización.
- `vault-store.ts`: lectura y escritura de la fila del vault.
