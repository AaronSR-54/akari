# Design

## Context

Ver `proposal.md` — Why. El vault v1 envuelve la clave de datos (DEK) con una clave derivada por PBKDF2 de una contraseña local y guarda una segunda envoltura con una clave de recuperación. El códec de datos solo descifra en modo `unlocked`; el proveedor pide la contraseña en `VaultGate` y bloquea por inactividad.

## Alcance combinado

Este change absorbe también las correcciones de avisos (limpieza persistente, sin enlace de salida y con disco de icono hundido), la separación única cabecera-contenido, el subtítulo del hero de Pagos, el gesto horizontal del trackpad en los carruseles, el tamaño único del logo de carga y la unificación de calendarios y columnas de detalle. Sus deltas viven en `specs/producto/{avisos,componentes,dashboard-hero,estadisticas,shell-web}` y el código llega en los mismos commits.

## Ajustes por secciones

Ajustes se reorganiza en tarjetas con `SectionHeader`: Perfil y cuenta, Apariencia, Pagos, Almacenamiento, Datos y copia y Privacidad. La caja de identidad reúne perfil y estado de cuenta con una acción de sesión; el tema vuelve a `SelectPill`; la exportación, la importación, los datos de ejemplo, el modo demo y el borrado viven solo en Datos y copia, con la zona de riesgo separada. La copia conserva su contraseña propia y el aviso de privacidad describe el cifrado automático con clave de dispositivo y la nube en claro. El escritorio usa siempre la barra lateral y la migración v7 devuelve `shellMode` a `sidebar`. El modo demo se resuelve en tiempo de ejecución desde el navegador, se puede activar y salir desde Ajustes y `--no-demo` mantiene la precedencia.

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

### Descarte de vaults v1

Si `readVault` devuelve un registro v1, el proveedor llama a `resetDatabase` (borra las tablas de datos y el vault, conserva el catálogo de categorías) y crea un vault v2 nuevo. No hay pantalla de migración ni se pide la contraseña antigua. La app sigue con onboarding o con la sesión de Supabase existente, que puede volver a descargar los datos remotos.

Alternativa descartada: migrar el vault pidiendo la contraseña una vez. La persona pidió expresamente que la única pantalla sea el login previo y acepta que los datos locales antiguos se descarten.

### Sin bloqueo ni cambio de contraseña

Se eliminan `useAutoLock`, el `BroadcastChannel` de bloqueo, `lock`, `changePasscode` y `setAutoLockMinutes`. El códec permanece `unlocked` mientras la pestaña vive; al recargar se vuelve a abrir solo. La sesión de Supabase sigue expulsando a `/entrar` cuando corresponda.

### Copias de seguridad independientes

`encryptBackup`/`decryptBackup` ya derivan su clave del passcode de la copia; no se tocan. Solo cambian las etiquetas de la UI de «contraseña local» a «contraseña de la copia». Así el archivo sigue siendo portable a otro dispositivo.

## Risks / Trade-offs

- **La clave de dispositivo vive en el mismo navegador** → el cifrado protege de la lectura directa de IndexedDB, no de un atacante con ejecución en el origen; se documenta en los límites del cifrado.
- **Borrar los datos del sitio deja el vault ilegible** → es el mismo resultado que perder la contraseña anterior; los usuarios con nube pueden volver a descargar sus datos.
- **Un vault v1 pierde sus datos locales al actualizar** → es una decisión explícita; con Supabase se recuperan desde la nube y sin nube se empieza de cero.
- **CryptoKey en IndexedDB** → soportado por los navegadores objetivo y por `fake-indexeddb` en las pruebas; si el navegador no puede persistirla, se muestra el error de apertura sin tocar los datos.

## Migration Plan

1. Desplegar el nuevo formato; no hay migración de esquema.
2. Al abrir, v2 se auto-desbloquea, v1 se descarta y los espacios sin vault se crean solos.
3. Revertir el código deja los vaults v2 ilegibles para la versión anterior; por eso la migración es irreversible y se avisa en la pantalla.

## Open Questions

Ninguna.
