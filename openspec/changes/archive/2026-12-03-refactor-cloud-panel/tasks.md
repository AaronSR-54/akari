# Tasks

> Todo el refactor vive en la rama `refactor`, junto al resto de changes.

## 1. Utilidades

- [x] 1.1 Crear `lib/cloud-session.ts` con intención, mensajes, clave de perfil y modo de conexión.
- [x] 1.2 Crear `lib/cloud-status.ts` con estado y última sincronización.
- [x] 1.3 Cablear `cloud-provider.tsx` a las utilidades sin cambiar comportamiento.

## 2. Componentes

- [x] 2.1 Extraer `cloud-auth-form.tsx`, `cloud-auth-dialog.tsx` y `cloud-account-card.tsx`.
- [x] 2.2 Dejar `account-panel.tsx` como barril de reexportación.

## 3. Cierre

- [x] 3.1 Añadir pruebas de `cloud-session` y `cloud-status`.
- [x] 3.2 Ejecutar `typecheck`, `lint`, `test` y `build`; revisar acceso y ajustes con datos de ejemplo.
