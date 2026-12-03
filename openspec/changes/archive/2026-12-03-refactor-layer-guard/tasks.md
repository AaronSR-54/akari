# Tasks

> **Modo de trabajo:** una tarea por entrega. Al terminar cada tarea se resume qué
> se tocó y qué se verificó, y se detiene la implementación hasta recibir un OK
> explícito para continuar con la siguiente.

## 1. Documento de convenciones

- [x] 1.1 Crear `docs/desarrollo/convenciones-componentes.md` con la regla de componente presentacional (qué puede y qué no puede contener), la tabla de propiedad por capa, la dirección de dependencias, la regla de variantes y la lista de contratos que nunca se mueven (`aria-*`, `role`, `data-testid`, `id`, orden de providers).
- [x] 1.2 Enlazar el documento desde `docs/desarrollo/arquitectura.md` (sección de reglas de dependencia) y `docs/desarrollo/convenciones.md` (sección de componentes); añadir el test de arquitectura a la lista de comprobación previa a una PR.

## 2. Guard de arquitectura

- [x] 2.1 Añadir `tests/**/*.test.mjs` al `include` de `vitest.config.ts` sin alterar el resto de patrones.
- [x] 2.2 Crear `tests/architecture-layers.test.mjs` con un escáner de imports estáticos que normalice rutas a POSIX, elimine comentarios y compare especificadores contra las reglas de cada capa:
  - `packages/domain`: prohibido `react`, `react-dom`, `next`, `next/*`, `dexie`, `dexie-react-hooks`, `@supabase/supabase-js`, `@akari/data`, `@akari/ui` y `@akari/tokens`.
  - `packages/data`: prohibido `react`, `react-dom`, `next`, `next/*`, `@akari/ui` y `@akari/tokens`.
  - `packages/ui`: prohibido `@akari/data`, `dexie`, `dexie-react-hooks`, `@supabase/supabase-js`, `next` y `next/*`.
  - `packages/tokens`: prohibido cualquier `@akari/*`, React, Next y Dexie.
  - Ningún paquete importa desde `apps/` ni usa rutas profundas `@akari/<paquete>/src/...`.
  - `apps/web/src/components/**` (excluyendo `*.test.*`) no importa `@akari/data`, `dexie`, `dexie-react-hooks` ni `@supabase/supabase-js`, salvo la lista base.
- [x] 2.3 Declarar `COMPONENT_IO_BASELINE` exactamente con las seis entradas actuales (`providers.tsx`, `cloud-provider.tsx`, `hooks.ts`, `pages/settings.tsx`, `pages/login.tsx`, `pages/onboarding.tsx`) y comparar el conjunto observado con el declarado en ambos sentidos: import nuevo fuera de la lista y entrada obsoleta dentro de la lista deben fallar.
- [x] 2.4 Añadir al propio test una comprobación de que la lista base no contiene archivos inexistentes, para que una mudanza de archivo no deje una excepción fantasma.

## 3. Verificación del guard

- [x] 3.1 Ejecutar `npm test` y confirmar que el guard pasa con el árbol actual y que no deja fuera ningún archivo `.ts`/`.tsx` del ámbito.
- [x] 3.2 Hacer una prueba negativa: añadir temporalmente un import prohibido (por ejemplo `import { db } from '@akari/data'` en un componente), comprobar que el test falla con un mensaje que nombra archivo e import, y revertir el cambio.
- [x] 3.3 Ejecutar `npm run typecheck`, `npm run lint` y `npm run build`.

## 4. Cierre

- [x] 4.1 Revisar el diff y confirmar que no se toca código de producción, `docs/diseno/`, `design/` ni `openspec/specs/diseno/*`.
- [x] 4.2 Anotar en el resumen del change que `refactor-web-screens` y `refactor-ui-primitives` quedan como siguientes pasos y que el E2E se ejecutará cuando se pida.
