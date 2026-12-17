# Convenciones de componentes

Reglas de organización del código de Akari. Nacen del change
`refactor-layer-guard` y son la base de los dos changes siguientes:
`refactor-web-screens` (sacar lógica de las pantallas) y
`refactor-ui-primitives` (consolidar formas repetidas con variantes).

La regla se puede resumir así: **un componente presenta; el cálculo, el estado y
la comunicación con el exterior viven en otra capa.**

## Qué puede contener un archivo de componente

Sí:

- La interfaz de props que declara el propio componente.
- Lecturas de contexto y llamadas a sus propios hooks.
- JSX y el paso directo de props a primitivas.
- Valores derivados triviales de una sola línea, sin ramas ni formato.

No:

- Manejadores de eventos con ramas, flujos asíncronos, validación o formateo.
- Cálculo de fechas, geometría, totales, agrupaciones o proyecciones.
- Mapas, enums, listas de constantes o catálogos a nivel de módulo.
- Cuerpos de `useEffect` que vayan más allá de enlazar una primitiva.
- Grupos de `useState` que funcionen como una máquina de estados.
- Llamadas directas a IndexedDB, Supabase, red o almacenamiento.

Tres preguntas resuelven cualquier duda:

1. ¿Podría llamarse a esta función con `node --test` si se exportara y no toca
   red, IndexedDB, Web Audio ni eventos del navegador? Entonces es **lógica
   pura** y va a `packages/domain/src` o `apps/web/src/lib`.
2. ¿Habla con el exterior (IndexedDB, Supabase, almacenamiento, red)? Entonces
   es **I/O** y va a `packages/data/src` o a un adaptador de
   `apps/web/src/lib`.
3. ¿Necesita estado, refs, efectos o ciclo de vida de React? Entonces es un
   **hook** y va a `apps/web/src/hooks/`.

## Dirección de dependencias

```
tokens ← domain ← data ← web
           ↑
          ui ← web
```

Cada capa puede importar solo hacia la izquierda; nunca al contrario. `web`
puede importar todos los paquetes porque es la capa de composición.

| Paquete | Puede importar | No puede importar |
| --- | --- | --- |
| `packages/tokens` | nada de la app | React, Next, Dexie, otros `@akari/*` |
| `packages/domain` | `date-fns` | React, Next, Dexie, Supabase, `data`, `ui`, `tokens` |
| `packages/data` | `domain`, Dexie, Supabase | React, Next, `ui`, `tokens` |
| `packages/ui` | `domain` (tipos y formato), React | `data`, Next, Dexie, Supabase |
| `apps/web` | todos | — |

Además:

- Ningún paquete importa desde `apps/`.
- Se importa por la raíz pública del paquete (`@akari/domain`), nunca por una
  ruta profunda (`@akari/domain/src/...`).
- `test/architecture-layers.test.mjs` comprueba mecánicamente estas reglas. Si
  una regla cambia, se actualizan el test y este documento en el mismo commit.

## Dónde va cada cosa

| Qué necesita el código | Dónde va |
| --- | --- |
| Cálculo puro, determinista, testeable | `packages/domain/src` (dominio) o `apps/web/src/lib` (solo web) |
| Comunicación externa: IndexedDB, Supabase, almacenamiento, red | `packages/data/src`; adaptadores web en `apps/web/src/lib` |
| Estado, refs, efectos, ciclo de vida | `apps/web/src/hooks/` (con `index.ts` como barrel) |
| Primitiva presentacional reutilizable | `packages/ui/src` |
| Composición de pantalla | `apps/web/src/components/pages` |
| Formulario de dominio | `apps/web/src/components/forms` |
| Tipo de dominio (entidad, unión, enum, borrador) | `packages/domain/src/types.ts` |
| Props del propio componente | Se quedan en el archivo del componente |

**Props del propio componente.** Se quedan con el componente: son su API
pública. Solo se mueven a `packages/domain/src/types.ts` los tipos de dominio
que consume más de un archivo.

**Datos frente a funciones.** Un tipo que describe datos va a `types.ts`; un
tipo que solo describe los argumentos de una función se queda junto a esa
función.

**Los componentes no importan I/O directamente.** Los componentes de
`apps/web/src/components` no importan `@akari/data`, `dexie`,
`dexie-react-hooks` ni `@supabase/supabase-js`. Ese acceso llega a través de
hooks o de las raíces de composición (`providers.tsx`, `cloud-provider.tsx`).
La carpeta `hooks/` queda fuera de esta regla: es la frontera
autorizada para el I/O y un hook puede importar `@akari/data` o Dexie porque no
es un componente. El guard mantiene una lista base exacta con las excepciones
actuales de componentes; solo puede encoger.

## Variantes en lugar de copias

Los componentes compartidos reciben uniones cerradas (`variant`, `size`,
`tone`, `padding`, `as`) y conservan un `className` de paso para composición.

- Una variante solo se añade cuando al menos **dos** usos la necesitan. Si no,
  el uso conserva su `className`.
- Una variante solo es aceptable si reproduce **exactamente** las clases de
  token que sustituye. Si el HTML o las clases renderizadas cambian, la
  migración es incorrecta.
- Las primitivas de `packages/ui` se documentan con su conjunto cerrado de
  variantes; no se añaden clases sueltas cuando una variante existente ya cubre
  el caso.
- Las pantallas no redibujan botones, campos, tarjetas, filas o diálogos
  equivalentes a los de `packages/ui`. Si la forma se repite, se promueve a
  primitiva antes de copiarla.
- No se fuerza una primitiva sobre formas que solo se parecen: dos usos reales
  son el mínimo, no una excusa para un componente genérico.

## Contratos que no se mueven

Cualquier extracción conserva estos contratos en el mismo elemento renderizado:

- `aria-*`, `role`, `aria-labelledby`/`aria-describedby` y los `id` que
  referencian.
- `data-testid` y cualquier `data-*` que usen las pruebas o el shell.
- El orden de los providers y el momento de hidratación.
- El comportamiento de los overlays: cierre con Escape, botón o scrim, bloqueo
  de scroll y devolución del foco al control de origen.
- Los objetivos táctiles de 44 × 44 px y el foco visible.

Un cambio que mueva uno de estos contratos no es un refactor: es un cambio de
comportamiento y necesita su spec.

## Verificación

- `npm run typecheck` y `npm test` tras cada tarea.
- Los tests nuevos viven en `test/` espejando la ruta de `src` y usan los alias del proyecto; no se dejan tests junto al código.
- `npm run lint` y `npm run build` en cada frontera de ola o cuando cambie una
  frontera servidor/cliente.
- `test/architecture-layers.test.mjs` es el guard de las capas; no se debilita
  para que pase una extracción.
- Si cambia una pantalla o un flujo, se añade o actualiza su E2E. Durante el
  desarrollo solo se ejecutan los specs E2E potencialmente afectados; la suite
  E2E completa se reserva para cuando se dé el desarrollo por terminado y se
  vaya a abrir la PR (la CI también la ejecuta entonces).
- Toda extracción de lógica nueva lleva su prueba: el momento de sacar una
  función pura es el momento en que se puede probar.

## Código nuevo

Esta regla no vale solo para el refactor: **todo archivo, función, hook o
componente que se cree a partir de ahora nace cumpliéndola**, desde el primer
commit.

- Un componente nuevo nace presentacional. Si necesita cálculo, estado o I/O,
  nacen con él su función pura y su hook; no se deja la lógica «para luego».
- La lógica nueva se escribe primero como función pura en `packages/domain/src`
  o `apps/web/src/lib`, con su prueba. El hook solo envuelve estado, refs y
  efectos.
- Los hooks viven en `apps/web/src/hooks/<sección>` (`data`, `cloud`, `forms`,
  `layout` o `screens`); en la raíz de `hooks/` solo queda `index.ts`. El guard
  lo comprueba, igual que el espejo de `test/` sobre `src`.
- No se añaden excepciones a la lista base del guard: un import nuevo de I/O en
  un componente se resuelve con un hook o un adaptador, nunca ampliando la
  lista.
- Una variante nueva de `packages/ui` cumple la regla de dos usos y la paridad
  exacta de clases de token.
- Los contratos (`aria-*`, `role`, `data-*`, `id`) se declaran desde el primer
  render, no se añaden después.
- Si el código nuevo toca una pantalla existente, la deja un poco más cerca de
  la regla, no un poco más lejos.

## Deuda congelada

El guard congela dos excepciones actuales de `apps/web`:

- `providers.tsx` y `cloud-provider.tsx`: raíces de composición, previsiblemente
  permanentes.

La lista es bidireccional: no puede crecer y falla si una entrada deja de ser
necesaria. El refactor retiró `pages/settings.tsx`, `pages/login.tsx` y
`pages/onboarding.tsx` moviendo su I/O a hooks de `apps/web/src/hooks/`; las
copias visuales se redujeron en `refactor-ui-primitives`.
