# Tasks

> Todo el refactor vive en la rama `refactor`, junto al resto de changes.

## 1. Acceso y demo

- [x] 1.1 Crear `useHasLocalData` y usarlo en `login.tsx`; la pantalla deja de importar `@akari/data`.
- [x] 1.2 Crear `useDemoDataLoader` y usarlo en `onboarding.tsx`; mover `storageErrorMessage` a `lib/storage-error.ts`.

## 2. Ajustes

- [x] 2.1 Crear `useSettingsStorage` con estado, exportación, importación, demo y reseteo.
- [x] 2.2 Mover `formatBytes` a `lib/format.ts`, la URL de desviaciones a `lib/external-links.ts` y la descarga a `lib/download.ts`; cablear `settings.tsx`.
- [x] 2.3 Conservar toasts, navegación, confirmaciones y el `finally` que limpia el input.

## 3. Guard y cierre

- [x] 3.1 Retirar `login`, `onboarding` y `settings` de la lista base del guard y actualizar la deuda congelada a dos excepciones.
- [x] 3.2 Añadir prueba de `formatBytes`; ejecutar `typecheck`, `lint`, `test` y `build`; revisar acceso y ajustes con datos de ejemplo.
