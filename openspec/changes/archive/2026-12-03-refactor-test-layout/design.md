# Design

## Context

- 74 archivos de test: 35 en `apps/web/src`, 8 en `packages/data/src`, 9 en `packages/domain/src`, 15 en `packages/ui/src`, 1 en `packages/tokens/src`, 5 en `scripts/` y 1 en `tests/`.
- Los tests se typechequean hoy porque cada workspace los incluye en su `tsconfig` (`include: ["src", "**/*.test.ts"]`). Al moverlos fuera, esa garantía se pierde si no se crea un proyecto de TypeScript específico.
- Vitest incluye `packages/**`, `apps/**` y `scripts/**`; no hay alias para el código de `apps/web`, así que los tests usan rutas relativas.
- Algunos tests leen archivos fuente o documentación con `__dirname`, `import.meta.url` o `process.cwd()`; moverlos sin tocar esas rutas los rompe aunque el import principal funcione.
- Varios tests mockean módulos por ruta relativa (`vi.mock('../hooks')`, `vi.mock('./providers')`), no solo imports.

## Goals / Non-Goals

**Goals:**

- Una única raíz `test/` que replique la estructura de `src` de cada workspace.
- Imports y mocks legibles con alias, sin `../../../../`.
- Mantener el typecheck de los tests y todas las aserciones intactas.
- Dejar `e2e/` como está (otro runner, otro ciclo).

**Non-Goals:**

- Cambiar qué se prueba, añadir cobertura nueva o reescribir aserciones.
- Unificar Vitest y Playwright en una sola carpeta.
- Cambiar el comportamiento de la app.
- Introducir una librería de tests nueva.

## Decisions

### D1. Layout: `test/` espeja el árbol de `src`

| Origen | Destino |
| --- | --- |
| `apps/web/src/lib/payments.test.ts` | `test/apps/web/src/lib/payments.test.ts` |
| `apps/web/src/components/pages/payments.test.tsx` | `test/apps/web/src/components/pages/payments.test.tsx` |
| `packages/domain/src/services.test.ts` | `test/packages/domain/src/services.test.ts` |
| `packages/ui/src/buttons.test.tsx` | `test/packages/ui/src/buttons.test.tsx` |
| `packages/data/src/sync/engine.test.ts` | `test/packages/data/src/sync/engine.test.ts` |
| `packages/tokens/src/tokens.test.ts` | `test/packages/tokens/src/tokens.test.ts` |
| `scripts/kan-sync.test.mjs` | `test/scripts/kan-sync.test.mjs` |
| `tests/architecture-layers.test.mjs` | `test/architecture-layers.test.mjs` |

`e2e/` no se mueve. La carpeta `tests/` desaparece.

### D2. Alias en lugar de rutas relativas profundas

Se añaden a `vitest.config.ts` y a `test/tsconfig.json`:

```ts
'@web':      'apps/web/src'
'@domain':   'packages/domain/src'
'@data':     'packages/data/src'
'@ui':       'packages/ui/src'
'@tokens':   'packages/tokens/src'
'@scripts':  'scripts'
'@test':     'test'
```

Los alias `@akari/*` se mantienen para la API pública de los paquetes. Un test importa `@web/lib/payments`, no `../../../../../apps/web/src/lib/payments`.

Un codemod temporal (script de Node, no se commitea) resuelve cada especificador relativo contra la ubicación antigua y lo reescribe al alias correspondiente. También reescribe los argumentos de `vi.mock`, `vi.doMock`, `vi.importActual` y `vi.importMock`, que no son imports.

### D3. Typecheck de los tests como proyecto propio

Nuevo `test/tsconfig.json` que extiende `tsconfig.base.json`, declara los mismos `paths` y incluye el árbol de tests más las declaraciones de matchers (`apps/web/src/testing.d.ts`, `packages/ui/src/testing.d.ts`).

`package.json`:

```json
"typecheck": "npm run typecheck --workspaces --if-present && tsc -p test/tsconfig.json --noEmit"
```

Así el typecheck de los workspaces sigue siendo el del código y el de la raíz cubre los tests. Sin esto, Vitest los ejecutaría sin comprobar tipos.

### D4. Tests que leen archivos: inventario y arreglo explícito

Estos tests no se arreglan con alias de import; hay que cambiar la ruta del sistema de archivos:

| Test | Qué lee | Arreglo |
| --- | --- | --- |
| `apps/web/src/design-system.test.ts` | `apps/web/src` y `packages/ui/src` | `REPO_ROOT` + `WEB_SRC` + `UI_SRC` |
| `apps/web/src/components/bank-icon.test.tsx` | `process.cwd()/apps/web/public/banks` y docs | `REPO_ROOT` + `WEB_APP` |
| `apps/web/src/favicon.test.ts` | `../app/icon.svg` desde `src` | `WEB_APP/app/icon.svg` |
| `packages/ui/src/dates.test.ts` | `./dates.ts` desde el test | `UI_SRC/dates.ts` |
| `packages/ui/src/layout.test.tsx` | archivos de `packages/ui/src` | `UI_SRC` |
| `packages/tokens/src/tokens.test.ts` | `docs/diseno/fundamentos.md` y `generated/tokens.css` | `REPO_ROOT` + `TOKENS_SRC` |
| `test/architecture-layers.test.mjs` | raíz del repo | `ROOT = un nivel arriba de test/`, igual que hoy |

Nuevo `test/helpers/paths.ts`:

```ts
export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const WEB_SRC = path.join(REPO_ROOT, 'apps/web/src');
export const WEB_APP = path.join(REPO_ROOT, 'apps/web');
export const DOMAIN_SRC = path.join(REPO_ROOT, 'packages/domain/src');
export const DATA_SRC = path.join(REPO_ROOT, 'packages/data/src');
export const UI_SRC = path.join(REPO_ROOT, 'packages/ui/src');
export const TOKENS_SRC = path.join(REPO_ROOT, 'packages/tokens/src');
```

### D5. Mocks y contratos de módulo

Los `vi.mock` se reescriben al alias del módulo real. Ejemplos:

- `vi.mock('../hooks')` → `vi.mock('@web/components/hooks')`.
- `vi.mock('../providers')` → `vi.mock('@web/components/providers')`.
- `vi.mock('./category-budget-dialog')` → `vi.mock('@web/components/category-budget-dialog')`.

No se cambia el contenido de los mocks ni lo que devuelven. Si un mock deja de aplicar, el test falla y se corrige la ruta, no la aserción.

### D6. Sin cambios de aserciones

El change mueve archivos y reescribe rutas. Cualquier aserción que haya que tocar es señal de que la mudanza cambió el sujeto de la prueba y debe revisarse, no relajarse.

### D7. Orden de la mudanza

1. Infraestructura: alias, `vitest.config.ts`, `test/tsconfig.json`, script de typecheck, `test/helpers/paths.ts`, mover el guard de arquitectura.
2. `packages/domain` + `packages/tokens`.
3. `packages/data` (incluye `sync/`).
4. `packages/ui` (incluye `dates` y `layout`).
5. `apps/web/src/lib` + tests de raíz (`design-system`, `favicon`).
6. `apps/web/src/components` (sin páginas).
7. `apps/web/src/components/pages`, `forms` y `shell`.
8. `scripts`.
9. Limpieza (`tests/`), documentación y verificación completa.

Cada paso ejecuta sus tests + `tsc -p test/tsconfig.json --noEmit`; el paso 9 ejecuta la suite completa y el build.

### D8. Configuración de Vitest

```ts
test: {
  include: ['test/**/*.{test,spec}.{ts,tsx,mjs}'],
  // el resto igual
}
```

Se eliminan los patrones `packages/**`, `apps/**` y `scripts/**` cuando ya no queden tests allí. La cobertura sigue apuntando a `packages/*/src`.

## Risks / Trade-offs

- **Mocks que dejan de aplicar** → inventario de `vi.mock` relativo y tests por workspace; el fallo es visible en la ejecución, no en el typecheck.
- **Rutas de sistema de archivos olvidadas** → inventario D4 y ejecución real de esos tests.
- **Typecheck ciego** → `test/tsconfig.json` + script de raíz; se comprueba que un error de tipo en un test falla el comando.
- **Diferencias de resolución entre Vite y `tsc`** (imports con `.js` sobre archivos `.ts`) → los alias y `moduleResolution: Bundler` ya funcionan hoy en los paquetes; se valida con la suite.
- **`process.cwd()` en tests** → Vitest corre desde la raíz; se sustituye por `REPO_ROOT` donde sea posible para no depender del cwd.
- **Diff enorme y difícil de revisar** → mudanza por workspace, con cada paso verde y revisable.
- **CI** → el comando `npm test` sigue siendo el mismo; solo cambia el `include`. El `typecheck` de la raíz añade el proyecto de tests.

## Migration Plan

1. Crear la infraestructura y mover el guard; comprobar que `test/architecture-layers.test.mjs` sigue pasando.
2. Mover y arreglar cada workspace, ejecutando sus tests.
3. Eliminar `tests/` y los `include` de tests de los tsconfigs de workspace si quedan redundantes.
4. Actualizar documentación y ejecutar `typecheck`, `lint`, `test` y `build`.
5. Rollback: revertir la tarea o el change; no hay migración de datos.

## Open Questions

- ¿Los tests de `scripts/` deben vivir en `test/scripts` o quedarse junto a las herramientas? Se mueven a `test/scripts` para que la regla «todo test está en `test/`» no tenga excepciones.
- ¿Se mantiene `tests/` como alias de compatibilidad? No: se elimina para no dejar dos raíces.
