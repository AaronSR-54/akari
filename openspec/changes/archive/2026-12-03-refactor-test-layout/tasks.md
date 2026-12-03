# Tasks

> **Modo de trabajo:** una tarea por entrega. Al terminar cada tarea se resume qué
> se movió, qué rutas se reescribieron y qué se verificó, y se detiene hasta
> recibir un OK explícito.
>
> **Criterio:** todo test nuevo vive en `test/` con la misma estructura que `src`
> y usa los alias; no se debilita ninguna aserción.

## 1. Infraestructura

- [x] 1.1 Añadir los alias `@web`, `@domain`, `@data`, `@ui`, `@tokens`, `@scripts` y `@test` a `vitest.config.ts` y a `test/tsconfig.json`; cambiar el `include` de Vitest a `test/**/*.{test,spec}.{ts,tsx,mjs}`; crear `test/helpers/paths.ts`; añadir `tsc -p test/tsconfig.json --noEmit` al `typecheck` de la raíz.
- [x] 1.2 Mover `tests/architecture-layers.test.mjs` a `test/architecture-layers.test.mjs`, comprobar que su `ROOT` sigue apuntando a la raíz del repo y que el guard pasa; eliminar `tests/`.

## 2. Domain y tokens

- [x] 2.1 Mover los 9 tests de `packages/domain/src` a `test/packages/domain/src`, reescribir imports relativos a `@domain/*` y ejecutar esos tests + typecheck del proyecto de tests.
- [x] 2.2 Mover `packages/tokens/src/tokens.test.ts` a `test/packages/tokens/src` y cambiar las lecturas de `docs/diseno/fundamentos.md` y `generated/tokens.css` a `REPO_ROOT`/`TOKENS_SRC`; ejecutar el test.

## 3. Data

- [x] 3.1 Mover los 8 tests de `packages/data/src` (incluido `sync/`) a `test/packages/data/src`, reescribir imports relativos a `@data/*` y ejecutar esos tests + typecheck.

## 4. UI

- [x] 4.1 Mover los 15 tests de `packages/ui/src` a `test/packages/ui/src`, reescribir imports y mocks a `@ui/*`, y corregir las rutas de `dates.test.ts` y `layout.test.tsx` para que lean `UI_SRC`; ejecutar esos tests + typecheck.

## 5. Web: lib y raíz

- [x] 5.1 Mover los 7 tests de `apps/web/src/lib` y los 2 de la raíz (`design-system`, `favicon`) a `test/apps/web/src`; reescribir imports a `@web/*` y cambiar las rutas de sistema de archivos a `REPO_ROOT`/`WEB_SRC`/`WEB_APP`; ejecutar esos tests + typecheck.

## 6. Web: componentes

- [x] 6.1 Mover los 11 tests de `apps/web/src/components` a `test/apps/web/src/components`, reescribir imports y `vi.mock` relativos a `@web/*`, y ejecutar esos tests + typecheck.

## 7. Web: páginas, formularios y shell

- [x] 7.1 Mover los tests de `pages` (7), `forms` (5) y `shell` (3) a `test/apps/web/src/components/...`, reescribir imports y mocks a `@web/*`, y ejecutar esos tests + typecheck.

## 8. Scripts

- [x] 8.1 Mover los 5 tests de `scripts` a `test/scripts`, reescribir imports a `@scripts/*` y ejecutar esos tests + typecheck.

## 9. Limpieza y verificación

- [x] 9.1 Confirmar que no queda ningún `*.test.*` fuera de `test/` (salvo `e2e/`), retirar los `include` de tests de los `tsconfig` de workspace que hayan quedado redundantes y actualizar `docs/desarrollo/arquitectura.md` y `convenciones.md` con la nueva ubicación.
- [x] 9.2 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build`; comprobar que el proyecto de tests detecta un error de tipo provocado a propósito y revertirlo.
