# Design

## Context

Akari es un monorepo con cuatro paquetes y una app. Las reglas actuales están documentadas, pero no verificadas:

- `packages/domain` es puro (solo `date-fns`); `packages/data` implementa los puertos sobre Dexie y Supabase; `packages/ui` es presentacional; `apps/web` compone todo.
- `eslint.config.mjs` no tiene reglas de frontera y no hay ningún test de arquitectura.
- Hoy no existen violaciones entre paquetes: `domain`, `data`, `ui` y `tokens` respetan sus límites.
- Dentro de `apps/web`, cinco archivos de `src/components` importan I/O directamente:
  - `providers.tsx` y `cloud-provider.tsx` importan `@akari/data` (raíces de composición legítimas).
  - `hooks.ts` y `cloud-provider.tsx` importan `dexie-react-hooks`; `cloud-provider.tsx` importa además `@supabase/supabase-js`.
  - `pages/settings.tsx`, `pages/login.tsx` y `pages/onboarding.tsx` importan `@akari/data` (deuda que se resolverá en `refactor-web-screens`).
- La suite corre con Vitest sobre `packages/**`, `apps/**` y `scripts/**`; no hay un directorio raíz de tests.

## Goals / Non-Goals

**Goals:**

- Una regla escrita de qué puede contener un componente, aplicable como checklist de revisión.
- Un guard que falle en CI en cuanto se cruce una frontera de capa, sin añadir dependencias.
- Congelar la deuda actual de `apps/web` de forma explícita y que solo pueda encoger.
- Que el change sea revertible y no altere comportamiento observable.

**Non-Goals:**

- Extraer lógica de pantallas, mover `hooks.ts` a una carpeta o dividir hooks por dominio: eso es `refactor-web-screens`.
- Consolidar primitivas o variantes: eso es `refactor-ui-primitives`.
- Reescribir `docs/diseno/`, `design/` ni `openspec/specs/diseno/*`.
- Analizar imports dinámicos o `require` en runtime; el guard cubre imports estáticos, que es como se escribe el 100 % del código actual.
- Añadir `eslint-plugin-boundaries` u otra dependencia.

## Decisions

### D1. "Solo presentación" como regla, no como sensación

Un archivo de componente puede contener:

- La interfaz de props que declara.
- Lecturas de contexto y hooks propios.
- JSX y paso directo de props a primitivas.
- Valores derivados triviales de una línea.

No puede contener:

- Manejadores con ramas, flujos asíncronos, validación o formateo.
- Cálculo de fechas, geometría, totales o agrupaciones.
- Mapas, enums o listas de constantes a nivel de módulo.
- Cuerpos de `useEffect` que vayan más allá de un enlace con una primitiva.
- Grupos de `useState` que funcionen como máquina de estados.

La prueba de cumplimiento es la misma que en `thediary`: *¿podría llamarse a esta función con `node --test` si se exportara y no toca red, IndexedDB ni eventos del navegador?* Entonces es lógica pura. *¿Necesita estado, refs o ciclo de vida?* Entonces es un hook.

Se documenta en `docs/desarrollo/convenciones-componentes.md` y se aplica en las revisiones; el guard solo verifica las fronteras que se pueden comprobar mecánicamente.

### D2. Propiedad por capa, adaptada al monorepo

| Qué necesita el código | Dónde va |
| --- | --- |
| Cálculo puro, determinista, testeable | `packages/domain/src` (dominio) o `apps/web/src/lib` (solo web) |
| Comunicación externa: IndexedDB, Supabase, almacenamiento, red | `packages/data/src`; adaptadores de la web en `apps/web/src/lib` |
| Estado, refs, efectos, ciclo de vida | `apps/web/src/components/hooks/` (destino; hoy `hooks.ts`) |
| Primitiva presentacional reutilizable | `packages/ui/src` |
| Composición de pantalla | `apps/web/src/components/pages` |
| Formulario de dominio | `apps/web/src/components/forms` |
| Tipo de dominio | `packages/domain/src/types.ts` |
| Props del propio componente | Se quedan en el archivo del componente |

Dirección de dependencias:

```
tokens ← domain ← data ← web
           ↑
          ui ← web
```

`domain` no mira hacia arriba; `ui` solo puede importar `domain` y React; `web` puede importar todos. `packages/*` nunca importa desde `apps/`.

### D3. El guard es un test, no una regla de ESLint

Se usa un test de fuente (`tests/architecture-layers.test.mjs`) porque:

- No añade dependencias ni configuración nueva de lint.
- Reproduce el mecanismo ya probado en `thediary` (`tests/architecture-layers.test.mjs`).
- Permite comparar la lista base exacta de excepciones, algo que una regla de lint con `overrides` no expresa con la misma claridad.

Alternativa descartada: `eslint-plugin-boundaries`. Añade dependencia y una configuración que el proyecto no tiene; además, el equipo ya usa tests para contratos estructurales (tokens, diseño).

### D4. Lista base exacta y bidireccional

Las excepciones de `apps/web` se declaran como un objeto en el test:

```js
const COMPONENT_IO_BASELINE = {
  'apps/web/src/components/providers.tsx': ['@akari/data'],
  'apps/web/src/components/cloud-provider.tsx': ['@akari/data', 'dexie-react-hooks', '@supabase/supabase-js'],
  'apps/web/src/components/hooks.ts': ['dexie-react-hooks'],
  'apps/web/src/components/pages/settings.tsx': ['@akari/data'],
  'apps/web/src/components/pages/login.tsx': ['@akari/data'],
  'apps/web/src/components/pages/onboarding.tsx': ['@akari/data'],
};
```

El test compara el conjunto observado con el declarado:

- Un import nuevo que no está en la lista → falla.
- Una entrada de la lista que ya no se produce → falla (excepción obsoleta).

Así la lista no puede crecer y obliga a retirar entradas al corregirlas. `providers.tsx` y `cloud-provider.tsx` son raíces de composición y probablemente permanezcan; las tres páginas son deuda que se paga en `refactor-web-screens`.

### D5. Contratos que no se mueven

El change no toca código de producción, así que los contratos quedan intactos por construcción. Se deja escrito en las convenciones que `aria-*`, `role`, `data-testid`, `id`, el orden de providers y la hidratación son contrato: cualquier extracción futura los conserva en el mismo elemento renderizado.

### D6. Verificación

Tras crear el documento y el test:

1. `npm test` debe pasar con el guard incluido.
2. Se comprueba que el guard **falla de verdad**: se añade temporalmente un import prohibido, se ejecuta el test, se confirma el fallo y se revierte.
3. `npm run typecheck`, `npm run lint` y `npm run build`.

El E2E no se ejecuta en este change: no hay cambio de comportamiento. Se deja para cuando la persona lo pida, según la preferencia del repositorio.

## Risks / Trade-offs

- **Falsos positivos del escaneo de texto** (un import mencionado en un comentario o en una cadena) → el test elimina comentarios antes de buscar y solo acepta la forma `from '…'` / `import '…'`.
- **La lista base se convierte en deuda permanente** → comparación bidireccional: retirar una excepción es obligatorio al corregirla; el test falla si queda obsoleta.
- **Sensación de seguridad incompleta**: no detecta imports dinámicos ni dependencias transitivas → se documenta el alcance (imports estáticos) y se revisa en las olas de `refactor-web-screens`.
- **Mantenimiento del test**: cada nuevo paquete requiere añadir su regla → la tabla del documento y las reglas del test se actualizan en el mismo commit.
- **Windows/macOS**: las rutas se normalizan a POSIX antes de comparar.

## Migration Plan

1. Crear `docs/desarrollo/convenciones-componentes.md` y enlazarlo desde `arquitectura.md` y `convenciones.md`.
2. Crear `tests/architecture-layers.test.mjs` y añadir `tests/**` al `include` de Vitest.
3. Ejecutar la suite; si el baseline no coincide exactamente, corregir la lista o el escaneo hasta que pase.
4. Probar el guard con una violación temporal y revertirla.
5. Verificar typecheck, lint, test y build.

Rollback: revertir el commit. No hay migración de datos ni cambio de comportamiento.

## Open Questions

- ¿Debe el guard exigir también que los hooks vivan en `components/hooks/`? Se aplaza a `refactor-web-screens`, que es donde se hace la mudanza.
- ¿Debe cubrir `apps/web/app` además de `apps/web/src`? Las rutas son finas hoy; se puede añadir en una ola posterior sin cambiar el diseño.
