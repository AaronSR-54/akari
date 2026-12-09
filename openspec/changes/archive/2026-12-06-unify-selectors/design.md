# Design

## Context

Ver `proposal.md` para la motivación y los deltas de `producto/componentes`, `producto/estadisticas` y `producto/finanzas-personales` para el comportamiento. El estado actual relevante:

- `packages/ui/src/segmented.tsx` exporta tres controles equivalentes: `SlidingTabs` (login, reparto de gasto y plan de cuotas), `SegmentedControl` (periodo de estadísticas, tipo de recurrencia, periodo de límites y elección de datos locales) y `TabSwitch` (tipo de movimiento, filtro de pagos, vistas de calendario y detalle). Los tres comparten estructura visual pero cambian píldora, medidas, roles y tamaño.
- `apps/web/src/components/account-menu.tsx` (selector de la cabecera del detalle de cuenta) y `account-picker.tsx` (formularios, grupos e importación) dibujan dos veces el mismo panel de tarjetas y la misma hoja inferior.
- `movements.tsx` usa una rejilla propia (`minmax(0,300px)` → `420px`) y `payments.tsx` usa `DetailColumns` (7/13). Los paneles de filtro también difieren: movimientos usa `Card data-filters-panel`; pagos deja el selector y las acciones sueltos en el aside.
- En tema oscuro `surface/sunken` y `surface/canvas` comparten valor (`#14110D`). El carril de `SlidingTabs`/`TabSwitch` usa `bg-surface-sunken`, así que se funde con el lienzo. Los tokens están atados por `test/packages/tokens/src/tokens.test.ts` a las tablas de `docs/diseno/fundamentos.md`, que es referencia histórica y no se edita en el flujo de changes.

## Goals / Non-Goals

**Goals:**

- Dejar un solo control segmentado y un solo selector de cuenta, con una única definición de panel, teclado, foco y hoja inferior.
- Corregir la visibilidad del carril en tema oscuro sin cambiar los valores de los tokens.
- Igualar la disposición de movimientos y pagos con el patrón de columnas y el panel de filtros compartido.
- Mantener intactos el dominio, los datos, las rutas y el comportamiento de negocio.

**Non-Goals:**

- No se rediseña la tarjeta de cuenta ni el contenido de los formularios.
- No se cambia el número ni el orden de los filtros de movimientos.
- No se añade búsqueda a pagos ni se convierte el filtro de pagos en una hoja inferior modal: pagos mantiene su filtro visible porque solo tiene tres opciones.
- No se modifican los tokens de color ni su documentación histórica.

## Decisions

### Un solo selector segmentado: se conserva `SlidingTabs`

Se mantiene `SlidingTabs` como única implementación porque es el control al que apunta la tarjeta («el selector que hay en login») y ya es el más completo: píldora deslizante, tooltips por opción y foco gestionado. Se amplía con `size: 'sm' | 'md' | 'lg'` (por defecto `md`) para absorber los tamaños de `SegmentedControl`, y se sustituye `compact` por `size="sm"`. `SegmentedControl` y `TabSwitch` se eliminan del paquete y de `index.ts`; todas las llamadas pasan a `SlidingTabs`.

*Alternativa descartada:* mantener los tres nombres como alias de una implementación común. Sigue habiendo tres puertas de entrada y la spec nueva exige un único componente exportado por comportamiento.

**Roles y pruebas.** `SlidingTabs` mantiene `role="tablist"`/`role="tab"` con `aria-selected`, igual que `TabSwitch`; por eso los E2E de pagos, calendario y formularios siguen funcionando. Los usos que hoy son `SegmentedControl` (periodo de estadísticas, tipo de recurrencia, periodo de límites y datos locales) pasan de `button` + `aria-pressed` a `tab`; esos E2E y la prueba de accesibilidad se actualizan.

**Carril visible en oscuro.** El carril añade `border border-border-subtle` y conserva `bg-surface-sunken`, de modo que en claro mantiene el fondo hundido y en oscuro el borde lo separa del lienzo. No se cambia `surface/sunken.dark` porque los valores semánticos están sincronizados con `docs/diseno/fundamentos.md`, que el flujo de changes no edita. La misma corrección se aplica a los controles hundidos del panel de filtros de movimientos (buscador y selectores), quitando los overrides `!border-0` que los dejaban sin límite en oscuro.

### Un solo selector de cuenta: `AccountPicker` evoluciona a `AccountSelect`

Se renombra `account-picker.tsx` a `account-select.tsx` y absorbe `AccountMenu` con una nueva variante `heading`:

- `variant="heading"`: disparador con el título de la cuenta, icono del banco y chevron; conserva el botón «Nueva cuenta». Sustituye a `AccountMenu` en el detalle de cuenta.
- `variant="pill"`: disparador compacto para el filtro de movimientos, con `allowEmpty` y «Todas las cuentas».
- `variant="field"`: campo con `FieldShell`, para los formularios.

El panel de escritorio reutiliza `useAnchoredSelect`/`useFloatingPanel` y el móvil usa `Modal` (que ya se presenta como hoja inferior en móvil). Se mantienen `data-account` en las tarjetas y los nombres accesibles de los E2E: listbox «Cuentas» y hoja «Cambiar de cuenta» para la variante de cabecera.

`AccountCard` gana `showBalance` (por defecto `true`). Los formularios que no reciben un mapa de saldos muestran banco, nombre, divisa y tipo sin inventar un saldo; los puntos que ya tienen `balancesByAccount` (detalle, grupos, filtro de movimientos) muestran el saldo real.

*Alternativa descartada:* dejar `AccountMenu` como envoltorio de `AccountPicker`. Mantiene dos archivos y dos APIs para el mismo panel; la spec exige un único patrón y el panel es el 90 % del componente.

### Columnas y panel de filtros compartidos

**Movimientos** pasa a usar `DetailColumns` con la misma proporción 7/13 que pagos y admite `asideClassName`, `mainClassName` y los refs necesarios para el saldo compacto. Se eliminan la rejilla propia y los márgenes ópticos `mt-[23px]`, `mt-[31px]` y `mt-[41px]` (y sus entradas de la allowlist si dejan de usarse).

**Pagos** agrupa el filtro Todo/Recurrentes/A plazos y las acciones «Añadir recurrente»/«Añadir a plazos» dentro de un `Card data-filters-panel padding="sm"`, como el panel de movimientos, usando `SlidingTabs` y los mismos controles hundidos. El calendario sigue en su tarjeta independiente. En móvil, el panel se apila y se mantiene visible; no se añade un modal de filtros porque solo contiene tres opciones y dos acciones.

### Sin cambios de datos ni de rutas

Todo el trabajo es de presentación. No hay entidades, migraciones, SQL, cambios en Dexie ni rutas nuevas. El seed demo no cambia salvo que una prueba E2E necesite un dato adicional.

### Documentación y catálogo

`docs/desarrollo/ui-design-system.md` se actualiza en el mismo change: se retiran `SegmentedControl` y `TabSwitch` del catálogo de primitivos, se documenta `SlidingTabs` como único control segmentado (con `size`) y se añade una decisión de diseño sobre el selector único y el contraste del carril. `docs/diseno/`, `design/` y `openspec/specs/diseno/*` no se tocan.

## Risks / Trade-offs

- **Cambio de rol en los filtros de estadísticas** → los E2E que buscan `button` con `aria-pressed` fallarán; se actualizan a `tab` y se añade una prueba de teclado. Mitigación: correr `npm run e2e` antes de la PR.
- **Regresión visual en cabeceras** → `SlidingTabs` ocupa todo el ancho de su contenedor; en la cabecera de estadísticas y en formularios puede crecer más que los chips actuales. Mitigación: revisar con `preview:worktree` en escritorio y móvil y acotar el ancho cuando la composición lo pida.
- **Saldo ausente en formularios** → mostrar tarjetas sin saldo puede parecer incompleto. Mitigación: `showBalance` oculta el importe y destaca banco, nombre, divisa y tipo; los contextos con saldo lo muestran.
- **Duplicación de `AccountCard` en el selector** → el panel ya existía dos veces; la fusión puede romper el foco o el scroll en móvil. Mitigación: reutilizar el `Modal` y el foco ya probados en `AccountPicker`, y mantener los E2E del panel de cuenta.
- **Eliminación de exports públicos** → `SegmentedControl` y `TabSwitch` dejan de existir en `@akari/ui`. Mitigación: son de uso interno del monorepo; se actualizan todos los imports y el catálogo en el mismo change.

## Migration Plan

- No hay migración de datos ni de esquema.
- Orden seguro: primero el selector segmentado y sus usos, después el selector de cuenta, y al final la disposición de movimientos/pagos. Cada paso se puede revertir con la rama del change.
- Rollback: revertir el commit del change; no quedan datos ni formatos nuevos.

## Open Questions

Ninguna que cambie el alcance, el enfoque o el desglose de tareas.
