# Proposal

## Why

El espacio local cifrado pide demasiadas claves para un flujo que ya está protegido por la sesión de Supabase: crear contraseña, confirmarla, guardar una clave de recuperación, desbloquear al recargar y bloquear por inactividad. Esas pantallas interrumpen el uso normal y duplican una puerta que la persona ya ha cruzado al iniciar sesión.

## What Changes

- **Sin contraseña local**: el espacio cifrado se crea solo la primera vez y se abre automáticamente al arrancar. Desaparecen las pantallas de creación, desbloqueo, clave de recuperación, cambio de contraseña, bloqueo manual y bloqueo por inactividad.
- **Cifrado local intacto**: los datos siguen cifrados en IndexedDB. La clave de datos se envuelve con una clave de dispositivo no exportable guardada en IndexedDB, así que no hay clave que recordar.
- **Sin clave de recuperación**: no se genera ni se muestra para espacios nuevos. La clave de recuperación antigua solo se acepta, si existe, durante la migración de un espacio anterior.
- **Migración única**: un espacio creado con la versión anterior pide su contraseña una sola vez (o su clave de recuperación) para pasar la clave al dispositivo; después no vuelve a pedirla. Los datos se conservan.
- **Copias de seguridad**: la exportación e importación mantienen su propia contraseña de copia, porque el archivo sale del dispositivo y es independiente del vault local.
- **Reinicio**: reiniciar el espacio elimina el vault y su clave de dispositivo; la siguiente apertura crea uno nuevo sin pedir nada.

## Capabilities

### New Capabilities

<!-- Ninguna: se modifica el cifrado local existente. -->

### Modified Capabilities

- `producto/cifrado-local`: el vault se crea y desbloquea solo con una clave de dispositivo; se eliminan la contraseña local, la clave de recuperación, el bloqueo y el cambio de contraseña.
- `producto/acceso`: la compuerta ya no exige desbloquear el espacio local; la sesión de Supabase o la sesión temporal siguen siendo la única puerta.
- `producto/datos-locales`: el reinicio recrea el vault automáticamente y las copias usan una contraseña propia de la copia.

## Impact

- `packages/data`: nuevo formato de vault v2 con clave de dispositivo, creación y migración; se retiran `createVault`, `rewrapPasscode` y `updateAutoLock`.
- `apps/web`: proveedor y compuerta del vault, pantalla única de migración, ajustes sin bloqueo ni cambio de contraseña, textos de onboarding y almacenamiento.
- Pruebas de criptografía, proveedor, compuerta, ajustes y E2E de acceso.
- Sin cambios en Supabase, SQL, Dexie, copias JSON ni grupos.
