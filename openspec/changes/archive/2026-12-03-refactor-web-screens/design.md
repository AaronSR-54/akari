# Design

## Context

La regla de componentes está escrita y el guard de capas ya existe (change `refactor-layer-guard`). Lo que falta es aplicarla a las pantallas. El estado actual:

- `apps/web/src/components/hooks.ts`: 309 líneas, 24 hooks, todos los dominios mezclados y `useLiveQuery` importado en el mismo archivo.
- `payments.tsx`: 663 líneas, 10 `useMemo`, `accountName` recreada en cada render y usada como dependencia de `scheduleEntries`, lo que invalida el memo de la proyección anual en cada render.
- `installment-plan-form.tsx` (601 líneas, 16 `useState`), `group-expense-form.tsx` (467, 14), `movement-form.tsx` (281, 13), `recurrence-form.tsx` (11) y `account-form.tsx` (10): estado, cálculos y validación dentro del componente.
- `account-panel.tsx`: 702 líneas, 11 `useState` para la máquina de auth y varios flujos asíncronos.
- `cloud-provider.tsx`: 650 líneas, 11 `useState`, polling y sincronización dentro del provider.
- Medición base: `/pagos` LCP 456 ms (escritorio) / 462 ms (móvil) y tarea larga de 226 / 265 ms; el resto de rutas 200–324 ms sin tareas largas. Bundle compartido de 348–357 kB de JS.

## Goals / Non-Goals

**Goals:**

- Aplicar la regla de componente presentacional pantalla a pantalla, sin cambiar lo que se ve.
- Empezar por `/pagos`, que es el único punto caliente medido.
- Dejar cada ola en un estado verde e independiente: se puede parar en cualquier punto.
- Que la lógica extraída quede probada con Vitest, no solo movida.
- Reducir la deuda congelada del guard (las tres páginas que importan `@akari/data`).

**Non-Goals:**

- Cambiar copy, rutas, estilos, markup, `aria-*`, `data-*` ni el orden de providers.
- Optimizar la capa de datos o el bundle; se medirá y decidirá en changes aparte.
- Tocar `packages/ui` (es `refactor-ui-primitives`).
- Introducir una librería de formularios o de estado.
- Reorganizar providers o cambiar la hidratación.

## Decisions

### D1. Olas independientes, pagos primero

1. Fundación: dividir `hooks.ts` y conservar las rutas de importación.
2. Pagos: extraer proyección, crear hook de pantalla y medir.
3. Formularios: plan de cuotas, gasto de grupo, movimiento, recurrencia y cuenta.
4. Auth y nube: `account-panel` y `cloud-provider`.
5. Detalles: cuenta, movimiento, cuota, recurrencia, grupo y resumen.
6. Verificación y comparación de rendimiento.

Cada ola termina con `typecheck` + `test`; `build` en las fronteras (fundación, pagos, auth y cierre). El orden pone primero lo que la medición justifica y deja lo mecánico para después.

### D2. Cada pieza en la capa que ya existe

Se aplica `docs/desarrollo/convenciones-componentes.md`:

- Cálculo puro y testeable → `apps/web/src/lib/<dominio>.ts`.
- Estado, refs, efectos y ciclo de vida → `apps/web/src/components/hooks/use<Cosa>.ts`.
- Tipos de dominio compartidos → `packages/domain/src/types.ts`; los tipos de vista web se quedan junto a la función que los construye.
- El componente conserva su interfaz de props, las lecturas de contexto, el JSX y el cableado.

### D3. Rutas de importación estables con un barrel

`hooks.ts` se convierte en `hooks/index.ts` y módulos por dominio. Los imports existentes (`../hooks`) siguen funcionando porque el barrel reexporta todo. Solo cambia el archivo físico, no los llamadores. El guard actualiza su lista base al nuevo dueño de `dexie-react-hooks`.

Alternativa descartada: renombrar los imports en todos los llamadores a la vez. Añade ruido y hace el diff más difícil de revisar sin beneficio.

### D4. Pagos: primero estabilidad, después diferir si hace falta

La extracción busca cuatro cosas concretas:

1. `accountName` deja de recrearse en cada render; se resuelve con un `Map` memoizado por `accounts`.
2. La proyección, la agrupación y el compromiso mensual pasan a funciones puras con pruebas.
3. Los `useMemo` dependen de valores estables y no de funciones inline.
4. El efecto de la columna fija vive en un hook propio.

Si tras medir la tarea larga sigue en ~226 ms, el coste está en construir el DOM de doce meses, no en el cálculo. En ese caso se difiere la lista con `useDeferredValue` o `startTransition`: el contenido final es el mismo, solo se pinta después de la primera respuesta visual. Es la única optimización permitida en esta ola y se valida con la misma medición.

### D5. Un hook por formulario, validación pura aparte

Cada formulario conserva sus inputs controlados y su markup, pero:

- El estado y los valores derivados viven en `use<Formulario>Form`.
- La validación y los cálculos (cuotas, intereses, reparto, importes) viven en `lib/<formulario>.ts` y se prueban sin React.
- El componente se queda con el JSX y el cableado de props.

No se introduce `react-hook-form` ni ninguna dependencia: el proyecto es deliberadamente pequeño y los formularios ya funcionan.

### D6. Providers y autenticación sin tocar el shell

`providers.tsx` y `cloud-provider.tsx` son raíces de composición. Se extraen hooks y funciones puras, pero no se divide ni se reordena el provider, ni se cambia el momento de hidratación o el montaje de `CloudAutoSyncHost`. El estado de auth de `CloudAuthForm` sí se extrae a un hook porque es un formulario, no un provider.

### D7. Contratos que no se mueven

Cualquier extracción conserva en el mismo elemento renderizado:

- `data-hero`, `data-payments-aside`, `data-payments-calendar`, `data-month-total`, `data-recurrence`, `data-installment-plan`.
- `aria-label`, `aria-describedby`, `role`, `id` y los textos visibles.
- El comportamiento de los diálogos y el foco.
- Las URLs y las rutas.

Si una extracción obliga a mover un atributo de elemento, la extracción está mal planteada.

### D8. Pruebas

- Las funciones puras nuevas se prueban en `apps/web/src/lib/*.test.ts` con fixtures de dominio.
- Las pruebas de componente existentes se mantienen; si una aserción depende del archivo que se mueve, se re-apunta al nuevo dueño sin debilitarla.
- No se añaden pruebas de detalle de implementación (nombres de hooks, orden de `useMemo`); se prueba el resultado.

### D9. Verificación y medición

- `npm run typecheck` y `npm test` tras cada tarea.
- `npm run lint` y `npm run build` en cada frontera de ola.
- `npm run perf:baseline` antes y después de la ola de pagos, con las mismas flags y comparando medianas.
- El E2E se actualiza si cambia una pantalla, pero se ejecuta solo cuando la persona lo pida.

## Risks / Trade-offs

- **Regresión silenciosa de comportamiento al mover lógica** → el markup y los contratos se quedan; las pruebas de componente y el E2E son la red; cada tarea se revisa por separado.
- **Closures obsoletos y orden de efectos al extraer hooks** → se mueven refs, dependencias y limpieza tal cual; los flujos con tiempo (auth, cloud, timer) se revisan a mano.
- **Re-renders nuevos por hooks que devuelven objetos** → se memoice el valor devuelto cuando lo consume un componente memoizado; no se añaden `useMemo` preventivos sin medir.
- **Diff grande** → olas y tareas pequeñas, cada una verde; se puede parar después de cualquiera.
- **Conflictos con las PRs abiertas** (#48, #49, #53 tocan `arquitectura.md` y pantallas) → se rebasa al mergear y se resuelven conservando ambos cambios; el refactor no toca sus archivos hasta que estén mergeados o se acuerde.
- **La extracción no mejora `/pagos`** → se mide; si el coste es el DOM, se difiere la lista y se vuelve a medir. Si aun así no baja, se documenta y se busca otra causa en un change aparte.
- **Sobre-extracción en pantallas pequeñas** → solo se extrae lo que la regla pide (ramas, async, cálculo, constantes); un componente de 40 líneas con JSX no se trocea.

## Migration Plan

1. Fundación de hooks: mover `hooks.ts` a `hooks/`, barrel, actualizar baseline y docs; verificar.
2. Pagos: funciones puras + pruebas, hook de pantalla, componente; medir antes/después.
3. Formularios por orden de tamaño y riesgo: plan de cuotas, gasto de grupo, movimiento, recurrencia y cuenta.
4. Auth y nube: hook de auth, validación pura, hooks de sincronización sin tocar el provider.
5. Detalles y resumen: extraer datos derivados.
6. Cierre: gates completos, comparación de rendimiento y nota de resultados.

Rollback: revertir la tarea u ola. No hay migración de datos ni cambio de comportamiento.

## Open Questions

- ¿La lista de pagos debe diferirse con `useDeferredValue` o basta con estabilizar los memos? Se decide con la medición de la ola 2.
- ¿El resumen se divide en subcomponentes o solo se le extrae la lógica? Se decide al llegar a la ola 5; el objetivo es lógica, no trocear JSX.
