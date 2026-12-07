# Design

## Context

Ver `proposal.md` — Why. El vault v1 envuelve la clave de datos (DEK) con una clave derivada por PBKDF2 de una contraseña local y guarda una segunda envoltura con una clave de recuperación. El códec de datos solo descifra en modo `unlocked`; el proveedor pide la contraseña en `VaultGate` y bloquea por inactividad.

## Goals / Non-Goals

**Goals:**

- Cifrado en reposo sin ninguna clave que recordar.
- Un único formato de vault nuevo, con migración de los existentes.
- Supabase como única puerta de sesión.

**Non-Goals:**

- No se cambia el cifrado de las filas (`sealed.ts`) ni el motor de sincronización.
- No se elimina el cifrado de las copias JSON: mantiene su propia contraseña.
- No hay cambios de esquema Dexie ni SQL.

## Decisions

### Vault v2 con clave de dispositivo

El registro pasa a `version: 2` y guarda `device` (DEK envuelta con AES-GCM) y `deviceKey`, una `CryptoKey` AES-GCM **no exportable** persistida en IndexedDB mediante structured clone. Al arrancar se lee la clave de dispositivo y se desenvuelve la DEK sin interacción. `isVaultRecord` acepta v1 para poder migrar.

Alternativas descartadas:

- **Guardar la DEK en claro**: rompe la propiedad de que IndexedDB no contiene la clave directamente y no aporta nada frente a la clave de dispositivo.
- **Derivar la clave de la sesión de Supabase**: los tokens rotan y caducan; el vault quedaría ilegible tras un refresco o sin red, rompiendo el local-first.
- **Seguir pidiendo la contraseña una vez por sesión**: es exactamente la fricción que se quiere quitar.

### Migración única de vaults v1

Si `readVault` devuelve un registro v1, el proveedor entra en estado `migrate` y muestra una pantalla basada en la de desbloqueo actual, con passcode o clave de recuperación. Al validar, envuelve la DEK con una clave de dispositivo nueva, escribe el registro v2 (sin `kdf`, `wrappedDek`, `recovery` ni `autoLockMinutes`) y sigue con el arranque normal. Si falla, el registro v1 queda intacto.

### Sin bloqueo ni cambio de contraseña

Se eliminan `useAutoLock`, el `BroadcastChannel` de bloqueo, `lock`, `changePasscode` y `setAutoLockMinutes`. El códec permanece `unlocked` mientras la pestaña vive; al recargar se vuelve a abrir solo. La sesión de Supabase sigue expulsando a `/entrar` cuando corresponda.

### Copias de seguridad independientes

`encryptBackup`/`decryptBackup` ya derivan su clave del passcode de la copia; no se tocan. Solo cambian las etiquetas de la UI de «contraseña local» a «contraseña de la copia». Así el archivo sigue siendo portable a otro dispositivo.

## Risks / Trade-offs

- **La clave de dispositivo vive en el mismo navegador** → el cifrado protege de la lectura directa de IndexedDB, no de un atacante con ejecución en el origen; se documenta en los límites del cifrado.
- **Borrar los datos del sitio deja el vault ilegible** → es el mismo resultado que perder la contraseña anterior; los usuarios con nube pueden volver a descargar sus datos.
- **Un vault v1 sin contraseña ni clave de recuperación queda inaccesible** → se conserva la vía de recuperación solo en la pantalla de migración y los datos no se borran sin confirmación.
- **CryptoKey en IndexedDB** → soportado por los navegadores objetivo y por `fake-indexeddb` en las pruebas; si el navegador no puede persistirla, se muestra el error de apertura sin tocar los datos.

## Migration Plan

1. Desplegar el nuevo formato; no hay migración de esquema.
2. Al abrir, v2 se auto-desbloquea, v1 pasa por la pantalla única de migración y los espacios sin vault se crean solos.
3. Revertir el código deja los vaults v2 ilegibles para la versión anterior; por eso la migración es irreversible y se avisa en la pantalla.

## Open Questions

Ninguna.
