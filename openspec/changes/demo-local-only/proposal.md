# Proposal

## Why

La demo de ejemplo es contenido local para probar la aplicación, pero al crear una cuenta en la nube el alta vincula el espacio IndexedDB y marca todo lo existente como pendiente de subir. Como consecuencia, la cuenta nueva aparece con las cuentas, movimientos y grupos del seed, y esos datos de prueba quedan guardados como si fueran reales. Además, la demo y el catálogo de categorías de fábrica hacen que un dispositivo recién restablecido se detecte como «con datos locales» y pida sincronizar cuando no hay nada propio que subir.

## What Changes

- La demo pasa a ser contenido exclusivamente local y de desarrollo: nunca se marca para subir ni se descarga de la nube.
- Al vincular un dispositivo con la demo cargada a una cuenta (alta, inicio de sesión o reapertura de la misma cuenta), se descarta el contenido de ejemplo antes de sincronizar y se conservan las entidades propias que se hayan podido crear sin cuenta.
- `hasLocalData` deja de contar las entidades `demo-*` y las categorías de fábrica, de modo que solo los datos propios activan el aviso de datos locales sin sincronizar.
- El motor de sincronización ignora las entidades de demo en la subida y en la descarga, y limpia marcas pendientes antiguas de la demo.
- Se mantiene el botón y el seed de datos de ejemplo para desarrollar y revisar la app en local.

## Capabilities

### New Capabilities

<!-- Ninguna. -->

### Modified Capabilities

- `producto/datos-locales`: la demo no se marca como cambio pendiente, se descarta al vincular una cuenta y no cuenta como dato local propio.
- `producto/nube-supabase`: la sincronización excluye la demo, el alta con demo empieza con el espacio limpio y el aviso de datos locales solo aparece con datos propios.

## Impact

- `packages/data`: helpers de demo, `lifecycle`, `sync/state`, `sync/engine`, exportaciones y pruebas.
- `apps/web`: `CloudProvider` descarta la demo al vincular una cuenta y al descargar una cuenta existente.
- Sin cambios en el esquema remoto ni migraciones SQL: la demo nunca llega a la nube y las filas antiguas con identificadores `demo-*` se ignoran al leer.
