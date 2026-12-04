# Design

## Context

Ver `proposal.md` para la motivación. El estado actual que condiciona el diseño:

- `packages/data/src/db.ts` abre Dexie con `SCHEMA_VERSION = 6` y diez tablas de datos más `syncState`/`syncMeta`.
- Todo el acceso pasa por `createRepositories` salvo cuatro consumidores directos: el motor de sincronización (`db.table(table).get/put/delete`), `lifecycle`, `backup` y el proveedor de nube (lectura de ajustes con `useLiveQuery`).
- Las consultas indexadas reales son pocas: `movements` por `date`, `[accountId+date]` y `recurrenceId`; `installments` por `accountId`; `groupExpenses` por `date` y `[groupId+date]`; `transfers` por `groupId`. El resto se lee completo y se ordena en memoria.
- IndexedDB no tiene cifrado nativo; el navegador ofrece WebCrypto (`crypto.subtle`) en contexto seguro.
- La demo usa otra base (`akari-demo`) y las pruebas corren en jsdom con `fake-indexeddb`.

## Goals / Non-Goals

**Goals:**

- Que una copia de IndexedDB sin desbloquear no revele importes, conceptos, notas, nombres ni repartos.
- Que el desbloqueo sea rápido y la migración de datos existente sea segura e idempotente.
- Mantener el comportamiento local-first, la sincronización y los flujos actuales sin cambios visibles más allá del desbloqueo.
- No añadir dependencias criptográficas.

**Non-Goals:**

- Cifrado de extremo a extremo o por campo en Supabase.
- Cifrar la demo de desarrollo, `syncState` o `syncMeta`.
- Cifrar la sesión de nube (la gestiona Supabase).
- Proteger frente a XSS mientras el espacio está desbloqueado; eso lo cubre la CSP.

## Decisions

### D1 · Sobre cifrado por fila en lugar de middleware de Dexie

Cada fila se guarda como `{ id, <campos índice>, __v: 1, __enc: "v1.<iv>.<ciphertext>" }`. El JSON cifrado contiene la entidad completa y se descifra al leer.

- **Por qué:** el límite entre lo indexable y lo cifrado queda explícito y probado; no dependemos de la introspección de esquema de un middleware ni de una librería externa; el formato es el mismo en navegador, pruebas y futura app móvil.
- **Alternativas descartadas:** `dexie-encrypted` (añade `tweetnacl`, su migración de datos existentes es manual y su detección de clave se apoya en una tabla propia); middleware DBCore a medida (las colecciones con `.filter()` ven el objeto almacenado y obligan a duplicar la lógica de descifrado en cada operación); cifrado campo a campo (multiplica las operaciones criptográficas por fila sin aportar más seguridad).
- **Coste:** hay que adaptar los cuatro consumidores directos de `db` y registrar en el código que `db.<tabla>` devuelve sobres, no entidades.

### D2 · Campos que permanecen en claro

Solo se indexan los campos que alguna consulta usa de verdad. `SCHEMA_VERSION` sube a 7 y las tablas reducen sus índices a:

| Tabla | Campos en claro |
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

Los índices que dejan de usarse se eliminan en la versión 7; Dexie los borra sin tocar las filas. Quedan legibles los identificadores, las fechas y las relaciones cuenta/grupo: se documenta como fuga de metadatos aceptada (revela cuántas entidades hay y cuándo, no cuánto ni qué).

### D3 · Jerarquía de claves

- **DEK:** 32 bytes aleatorios, clave AES-256-GCM de los datos.
- **KEK de contraseña:** PBKDF2-SHA-256, 600.000 iteraciones, salt de 16 bytes. La contraseña se normaliza a NFC y exige 8 caracteres como mínimo.
- **Envoltura:** AES-GCM de la DEK con la KEK, IV de 12 bytes y AAD `akari:vault:passcode:v1`.
- **Clave de recuperación:** 20 bytes aleatorios en base32 de Crockford (32 caracteres en 8 grupos), sin dependencias tipo BIP39. Su clave se deriva con HKDF-SHA-256 (`info: akari:vault:recovery:v1`) porque ya tiene 160 bits de entropía, y envuelve la misma DEK con AAD `akari:vault:recovery:v1`.
- **Vault:** fila `id: 'vault'` en tabla propia sin cifrar, con `version`, `kdf`, `wrappedDek`, `recovery`, `autoLockMinutes` y fechas. No contiene secretos en claro; el tag de AES-GCM detecta la contraseña incorrecta.

Con esto, cambiar la contraseña solo reenvuelve la DEK y no recifra filas.

### D4 · Formato de fila y detección de manipulación

`__enc = "v1." + base64(iv) + "." + base64(ciphertext)`. El AAD es `akari:row:v1:<tabla>:<id>`: impide mover un sobre a otra tabla o a otra fila. Al abrir se comprueba que los campos índice en claro coinciden con los descifrados; si no, se lanza un error de integridad y no se devuelve la entidad.

### D5 · Migración a nivel de aplicación, no en `upgrade` de Dexie

La versión 7 solo añade la tabla `vault` y ajusta índices. El cifrado de las filas existentes ocurre después, cuando ya existe la contraseña, en `sealDatabase(db, dek)`:

1. Leer todas las filas y cifrar las que aún no tengan `__enc`.
2. Escribirlas en una transacción `rw` sobre todas las tablas.
3. Escribir la fila `vault` al final: es la marca de que la migración terminó.

Es idempotente: una fila ya sellada se salta y un fallo a mitad deja las filas en claro intactas. No se usa `upgrade` porque Dexie lo ejecuta al abrir y la clave aún no existe.

### D6 · Ciclo de vida del desbloqueo

- `VaultProvider` sustituye el arranque directo de datos: abre la base, lee el vault y expone `locked | setup | unlocked`.
- `VaultGate` envuelve las rutas con datos (`(app)` y `/onboarding`). En `/entrar` no se exige desbloqueo porque no muestra datos financieros; el modo demo lo omite.
- La DEK se guarda en una `CryptoKey` en memoria; nunca en `localStorage`, IndexedDB ni cookies.
- Bloqueo por inactividad con temporizador de 15 minutos configurable en el vault, botón «Bloquear ahora» y `BroadcastChannel('akari-vault')` para bloquear todas las pestañas.
- Los intentos fallidos se cuentan en `localStorage` con espera exponencial (30 s, 1 min, 2 min, 4 min, máximo 5 min). No frena a quien ataque el archivo offline; se documenta.

### D7 · Copias cifradas con la contraseña

La exportación pide la contraseña local, deriva una clave nueva con PBKDF2 y un salt nuevo, y cifra el JSON completo con AES-GCM y AAD `akari:backup:v1`. El archivo lleva `{ app, format: 'akari-backup-v1', schemaVersion, exportedAt, kdf, iv, ciphertext }` y **no** incluye la DEK envuelta ni parámetros del vault.

- **Por qué:** el archivo sigue siendo portable a otro dispositivo con solo la contraseña, no permite reutilizar el vault del dispositivo y evita guardar material de clave en la copia.
- **Contrapartida:** si se cambia la contraseña, una copia antigua sigue pidiendo la contraseña con la que se exportó; se avisa en la UI.
- La importación detecta `format`, pide la contraseña y valida el contenido antes de sustituir. El JSON legado se acepta solo tras confirmación explícita.

### D8 · Sincronización y nube sin cambios

El motor de sincronización seguirá leyendo y escribiendo entidades completas: `openStoredRow` antes de `toRemoteRow` y `sealEntity` antes de `put`. Supabase recibe filas en claro y no se toca el esquema ni RLS. Mientras el espacio está bloqueado no hay sincronización porque la app no está montada.

### D9 · WebCrypto nativa y pruebas en jsdom

No se añade ninguna dependencia: `crypto.subtle` cubre PBKDF2, HKDF, AES-GCM y SHA-256. `vitest.setup.ts` gana un puente a `node:crypto.webcrypto` si jsdom no expone `subtle`, para que las pruebas de criptografía y las de repositorios funcionen igual que en el navegador.

## Risks / Trade-offs

- **Coste de descifrar fila a fila** en tablas grandes → el resumen ya carga todos los movimientos; se medirá con datos de ejemplo y, si supera el umbral perceptible, se añadirá una caché en memoria por consulta. Se acepta una primera versión sin caché.
- **Fuga de metadatos** (ids, fechas, tipo de relación) → documentada en el modelo de amenaza; no se promete anonimato.
- **Pérdida de contraseña y clave de recuperación** → irrecuperable por diseño; la UI lo explica antes de crear la contraseña y obliga a confirmar la clave.
- **Migración interrumpida** → idempotente y con el vault escrito al final; si falla, los datos siguen en claro y se puede reintentar.
- **Contraseña débil** → mínimo 8 caracteres y PBKDF2 600k; no se fuerza complejidad para no expulsar a la persona. Se documenta que una contraseña larga es la defensa real.
- **Pestañas abiertas antes del despliegue** → una pestaña con la versión anterior puede escribir en claro tras la migración; el aviso de recarga de la app y el cierre de la base al bloquear lo mitigan. Se documenta como riesgo de despliegue.
- **Conflicto documental con `security-hardening`** → ese change introduce `docs/desarrollo/cifrado-local.md`; si se mergea primero, esta rama lo reescribe con el diseño final. Hay que mergear en serie.
- **Copias antiguas** → quien tenga JSON legado deberá confirmar el aviso; no se pierde compatibilidad de lectura.

## Migration Plan

1. Publicar la versión 7: tabla `vault`, índices reducidos y gate de desbloqueo inactivo si no hay vault.
2. En la primera apertura, detectar filas sin `__enc`: pedir contraseña y clave de recuperación, sellar todo y escribir el vault.
3. Si la migración falla, no escribir el vault y mostrar un estado recuperable con reintento.
4. Rollback: una versión anterior no puede leer filas selladas. Antes de desplegar se documenta que volver atrás exige restaurar una copia exportada con la versión anterior.
5. La demo y las instalaciones nuevas no pasan por migración: crean el vault antes del primer dato.

## Open Questions

Ninguna que cambie el alcance o el desglose de tareas. El tiempo exacto de autobloqueo configurable y la caché de descifrado se decidirán al medir durante la implementación.
