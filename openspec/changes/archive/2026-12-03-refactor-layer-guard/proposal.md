# Proposal

## Why

Akari ya separa `domain`, `data`, `ui` y `web`, pero esa frontera solo vive en prosa dentro de `docs/desarrollo/arquitectura.md` y `convenciones.md`: nada la comprueba. A la vez, las pantallas de `apps/web` concentran cada vez más lógica (la máquina de auth de `account-panel.tsx`, los cálculos de `payments.tsx`, los formularios de 16 `useState`) y no existe una regla escrita que diga qué puede contener un componente. Sin un guard mecánico, la separación se erosiona con cada pantalla nueva.

Este es el primero de tres changes secuenciales para portar a Akari la metodología del refactor de `thediary`:

1. **`refactor-layer-guard`** (este): reglas escritas y guard de arquitectura.
2. **`refactor-web-screens`**: extraer lógica de pantallas a hooks y módulos puros por olas.
3. **`refactor-ui-primitives`**: consolidar formas repetidas en `packages/ui` con variantes.

## What Changes

- Nuevo `docs/desarrollo/convenciones-componentes.md` con la regla de **componente presentacional**, la tabla de propiedad por capa adaptada al monorepo y la dirección de dependencias. Se enlaza desde `arquitectura.md` y `convenciones.md`.
- Nuevo test de arquitectura `tests/architecture-layers.test.mjs`, incluido en el `include` de Vitest, que lee los imports estáticos y verifica:
  - `packages/domain` no importa React, Next, Dexie, Supabase ni otros paquetes de la app.
  - `packages/data` no importa React, Next ni `ui`.
  - `packages/ui` no importa `data`, Dexie, Supabase ni Next.
  - `packages/tokens` no importa código de la app.
  - Ningún paquete importa desde `apps/` ni usa rutas profundas `@akari/<paquete>/src/...`.
  - Los componentes de `apps/web` no importan I/O (`@akari/data`, `dexie`, `dexie-react-hooks`, `@supabase/supabase-js`) salvo una **lista base exacta** de excepciones actuales.
- La lista base es cerrada y solo puede encoger: si se corrige una excepción, el test falla hasta que se retira de la lista; si aparece una nueva, falla en el acto.
- **Sin cambios de comportamiento**: no se toca copy, rutas, estilos, contratos ARIA ni código de producción. Las cinco excepciones de `apps/web` se congelan, no se corrigen aquí.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

Ninguna. Es un refactor estructural y de tooling que preserva el comportamiento; por eso `.openspec.yaml` declara `skip_specs: true`.

## Impact

- **Documentación**: `docs/desarrollo/convenciones-componentes.md` (nuevo), `arquitectura.md` y `convenciones.md` (enlaces y referencia al guard).
- **Pruebas y configuración**: `tests/architecture-layers.test.mjs` (nuevo) y el `include` de `vitest.config.ts`.
- **Código de producción**: ninguno.
- **Dependencias**: ninguna añadida ni eliminada.
- **Fuera de alcance**: `refactor-web-screens` y `refactor-ui-primitives`, que se planifican y ejecutan después.
