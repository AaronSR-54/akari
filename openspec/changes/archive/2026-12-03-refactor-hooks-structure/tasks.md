# Tasks

> Todo el cambio vive en la rama `refactor`.

## 1. Estructura

- [x] 1.1 Crear `src/hooks/{data,cloud,forms,layout,screens}` y mover los hooks de `components/hooks` y los dos que quedaban fuera.
- [x] 1.2 Mover `use-carousel`, `use-fit-count` y `use-min-width` de `lib/` a `hooks/layout/`.
- [x] 1.3 Crear `hooks/index.ts` como barrel de datos y `hooks/data/index.ts` con los exports actuales.
- [x] 1.4 Mover `use-csv-import` y `use-auto-register-payments` a `hooks/screens/`.

## 2. Imports y guard

- [x] 2.1 Recalcular imports relativos de los archivos movidos y de sus consumidores.
- [x] 2.2 Actualizar el guard de capas y la documentación de convenciones.
- [x] 2.3 Mover las pruebas de hooks al espejo `test/apps/web/src/hooks/{screens,layout}/`.

## 3. Cierre

- [x] 3.1 Ejecutar `typecheck`, `lint`, `test` y `build`.
- [x] 3.2 Revisar que `components/` solo contiene vistas y que el servidor sigue arrancando.
