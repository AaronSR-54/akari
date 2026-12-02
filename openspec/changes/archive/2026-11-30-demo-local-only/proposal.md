# Proposal

## Why

La demo de ejemplo es contenido local para probar la aplicación, pero al crear una cuenta en la nube el alta vincula el espacio IndexedDB y marca todo lo existente como pendiente de subir. Como consecuencia, la cuenta nueva aparece con las cuentas, movimientos y grupos del seed, y esos datos de prueba quedan guardados como si fueran reales. Además, la demo y el catálogo de categorías de fábrica hacen que un dispositivo recién restablecido se detecte como «con datos locales» y pida sincronizar cuando no hay nada propio que subir. Para poder revisar la app con datos de ejemplo sin cerrar sesión, hace falta un modo demo de desarrollo que viva en un espacio aparte y no toque la cuenta.

## What Changes

- La demo pasa a ser contenido exclusivamente local y de desarrollo: nunca se marca para subir ni se descarga de la nube.
- Al vincular un dispositivo con la demo cargada a una cuenta (alta, inicio de sesión o reapertura de la misma cuenta), se descarta el contenido de ejemplo antes de sincronizar y se conservan las entidades propias que se hayan podido crear sin cuenta.
- `hasLocalData` deja de contar las entidades `demo-*` y las categorías de fábrica, de modo que solo los datos propios activan el aviso de datos locales sin sincronizar.
- El motor de sincronización ignora las entidades de demo en la subida y en la descarga, limpia marcas pendientes antiguas y elimina de la cuenta las filas `demo-*` que ya estuvieran subidas.
- Se mantiene el botón y el seed de datos de ejemplo para desarrollar y revisar la app en local.
- Se añade un modo demo de desarrollo activado por `NEXT_PUBLIC_AKARI_DEMO_MODE=1` en `apps/web/.env.local`: usa una IndexedDB aparte (`akari-demo`), carga el seed y desactiva Supabase.
- `npm run dev -- --no-demo` y `npm run dev:worktree -- --no-demo` fuerzan el modo demo a apagado aunque el `.env.local` lo tenga activado.
- Los worktrees arrancan en modo demo por defecto con `dev:worktree` y `preview:worktree`, sin depender de `.env.local`; el checkout principal lo activa con la variable.
- El modo demo solo existe con `next dev`; en build, start y E2E queda desactivado.

## Capabilities

### New Capabilities

- `desarrollo/modo-demo`: modo de desarrollo aislado con datos de ejemplo, base local separada, nube desactivada y sobrescritura por línea de comandos.

### Modified Capabilities

- `producto/datos-locales`: la demo no se marca como cambio pendiente, se descarta al vincular una cuenta y no cuenta como dato local propio.
- `producto/nube-supabase`: la sincronización excluye la demo, el alta con demo empieza con el espacio limpio y el aviso de datos locales solo aparece con datos propios.

## Impact

- `packages/data`: helpers de demo, `lifecycle`, `sync/state`, `sync/engine`, exportaciones y pruebas.
- `apps/web`: `Providers` elige `akari-demo` y siembra la demo en modo de desarrollo; `CloudProvider` desactiva Supabase y expone el modo demo; Ajustes y la tarjeta de cuenta lo indican.
- `scripts/dev.mjs`, `scripts/worktree-ports.mjs` y `package.json`: flag `--no-demo` y arranque de desarrollo.
- Sin cambios en el esquema remoto ni migraciones SQL: la demo nunca llega a la nube y las filas antiguas con identificadores `demo-*` se eliminan al leerlas.
