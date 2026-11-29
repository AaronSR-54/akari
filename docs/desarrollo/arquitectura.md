# Arquitectura

Akari es un monorepo con una aplicación web local-first, con sincronización opcional a Supabase, y paquetes reutilizables. El código es la fuente de verdad para el comportamiento y para lo visual: la interfaz se mejora directamente en código. `design/` y `docs/diseno/` son referencia histórica y no bloquean los cambios; el contrato de comportamiento viviente está en `openspec/specs/producto/`.

## Estructura

```
akari/
├── apps/
│   └── web/                 Next.js (App Router), rutas y composición
├── packages/
│   ├── tokens/              fuente única de tokens → CSS, preset de Tailwind y tipos
│   ├── ui/                  componentes React presentacionales
│   ├── domain/              entidades, cálculos puros, puertos y casos de uso
│   └── data/                adaptadores IndexedDB y Supabase, sync, migraciones y copias
├── docs/
│   ├── diseno/              fuente de verdad visual (Figma/FigCraft)
│   └── desarrollo/          arquitectura, puesta en marcha y convenciones
├── design/                  archivos FigCraft/Figma
├── e2e/                     pruebas Playwright
└── openspec/                specs y cambios
```

## Reglas de dependencia

| Paquete | Puede importar | No puede importar |
| --- | --- | --- |
| `tokens` | nada de la app | React, Next, Dexie |
| `domain` | `date-fns` | React, Next, Dexie, `data` |
| `data` | `domain`, `dexie`, `@supabase/supabase-js` | React, Next, `ui` |
| `ui` | `domain` (solo tipos y formato), React | `data`, Next |
| `web` | todos los paquetes | — |

`packages/domain` es puro: los cálculos financieros se prueban sin navegador. `packages/data` implementa los puertos del dominio sobre Dexie. `packages/ui` no accede a datos. `apps/web` conecta todo con hooks headless.

## Flujo de datos

```
Componente de pantalla
  → hook headless (useAccounts, useOverview, useGroupSummary…)
    → caso de uso (createAccount, recordMovement, addGroupExpense…)
      → puerto (AccountRepository, MovementRepository…)
        → adaptador Dexie (IndexedDB)
```

Las mutaciones escriben con los casos de uso; `useLiveQuery` vuelve a leer y actualiza la pantalla. No hay estado global adicional: la base local es la fuente de verdad.

Con una cuenta conectada, los repositorios de `Providers` registran cada cambio en `syncState` y el `CloudProvider` empuja los pendientes a Supabase y descarga los remotos. La nube es una copia de continuidad: la lectura y la escritura siguen siendo locales. El detalle está en [Nube y sincronización](./nube-supabase.md).

## Tokens

`packages/tokens/src/tokens.ts` declara primitivos, semánticos claro/oscuro, escala de espaciado, radios, tamaños, bordes, movimiento, 49 estilos de texto, elevaciones y grids.

`npm run build -w @akari/tokens` genera:

- `packages/tokens/generated/tokens.css`: variables CSS y utilidades `.text-ui-*`, `.text-heading-*`, `.elevation-*`.
- `packages/tokens/generated/tailwind-preset.cjs`: colores semánticos, espaciado, radios, sombras y duraciones para Tailwind.
- `packages/tokens/generated/catalog.json`: catálogo para la prueba de paridad.

La app importa `@akari/tokens/css` y usa el preset en `apps/web/tailwind.config.mjs`. Una prueba compara el catálogo con `docs/diseno/fundamentos.md`.

## Modelo de datos

Los importes se guardan como enteros en la unidad menor de su divisa (`minor`). Nunca se usa coma flotante para dinero. Las entidades están en `packages/domain/src/types.ts`:

- `Account`: cuenta personal, conjunta o de depósito; saldo inicial, TAE e inclusión en el total. Su `bankId` es opcional y apunta al catálogo `bankCatalog` de `packages/domain/src/banks.ts`; los iconos se sirven desde `apps/web/public/banks/`.
- `Movement`: gasto o ingreso; puede enlazar una recurrencia, un plan de plazos o un gasto grupal, y guarda el miembro autor cuando la cuenta es conjunta.
- `Recurrence`: suscripción o ingreso periódico; próxima fecha, fin opcional y `paused` para suspenderla sin borrar su historial.
- `InstallmentPlan`: plan de cuotas con progreso y estado; el alta puede derivar cuotas, total o fecha de fin desde los datos que la persona recuerde y admite cuotas ya pagadas. `finishedAt` marca un plan finalizado sin borrarlo: deja de contar en próximos pagos y avisos, pero conserva sus cuotas y movimientos.
- `CategoryBudget`: techo de gasto por categoría y divisa, con periodo mensual, semanal o anual; su gasto y margen se calculan al leer a partir de los movimientos.
- `Group`, `GroupExpense`, `Transfer`: grupos, repartos y liquidaciones.
- `Category`: catálogo editable de categorías con su color; alimenta los selectores de movimientos y límites y el anillo del gasto.
- `Settings`: tema, shell, onboarding y datos de ejemplo.

El esquema Dexie está versionado en `packages/data/src/db.ts`; la versión 2 añade índices compuestos y normaliza ajustes, la versión 3 incorpora `bankId` en el índice de cuentas y el autor del movimiento, la versión 4 añade `syncState` y `syncMeta` para la nube, la versión 5 añade `categoryBudgets` y la versión 6 añade `categories`. Las migraciones conservan los datos.

Supabase replica las entidades en tablas PostgreSQL con `user_id`, `updated_at` y `deleted_at`, protegidas con RLS. Cada cambio del esquema remoto vive en `supabase/migrations/` como un archivo SQL aplicable por separado; `20261128100500_recurrence_paused.sql` añade `paused` a las recurrencias y `20261129120000_installment_plan_finished.sql` añade `finished_at` a los planes.

## Rutas

| Ruta | Pantalla | Flujo |
| --- | --- | --- |
| `/onboarding` | `M01`–`M04` adaptadas | 0 · Asistente de nombre, divisa, ingreso, bancos y nube |
| `/entrar` | formulario de acceso | 0/F · Cuenta en la nube (acceso y alta) |
| `/` | `W01` | E · Resumen |
| `/cuentas/[id]` | `W02` · panel de cuentas con selector | E · Detalle y cambio de cuenta |
| `/cuentas/[id]/editar` | `M06` edición | A · Edición y borrado |
| `/cuotas/[id]` | Detalle de pago a plazos | E · Progreso, finalización y borrado |
| `/pagos` | Panel global de pagos periódicos | E · Recurrentes y plazos |
| `/recurrentes/[id]` | Detalle de una recurrencia | E · Datos, edición, pausa y fin |
| `/movimientos` | `W03` + modal de alta y edición | B/E · Movimientos |
| `/grupos` | índice de grupos | C/F · Grupos |
| `/grupos/[id]` | `W04` + `M12` | C · Gasto y liquidación |
| `/preguntas` | `W05` | D · Preguntas |
| `/ajustes` | `W06` | F · Datos |

El alta de movimientos vive en un compositor global montado en el shell: el resumen, la barra móvil, el detalle de cuenta, las preguntas rápidas y el listado abren el mismo modal sobre la pantalla actual, con la cuenta preseleccionada cuando el acceso lo permite. Al guardar no se cambia de URL. El detalle de un movimiento reutiliza el formulario en modo lectura y ofrece «Editar» para activarlo; la edición conserva el borrado con deshacer. El alta de cuenta (`M06`) no tiene ruta propia: se abre en un modal desde el resumen, el selector de cuentas y los avisos de «sin cuentas». El detalle de `/cuotas/[id]` y el bloque de plazos del detalle de cuenta comparten los cálculos de `installmentProgress`, `installmentStatus` y `nextInstallment`; el detalle de cuenta enlaza cada plan a `/cuotas/[id]`. La tarjeta de progreso del detalle no repite el nombre del plan —ya está en el título— ni el número de cuotas en cada bloque: la barra, los importes pagado y pendiente y la fecha de la próxima cuota bastan. El registro de cuotas vive en los avisos de pago. El detalle concentra una sola acción de cabecera, «Editar», que abre la modal del plan: allí se cambian concepto, cuenta, importe total, cuotas, primera cuota y frecuencia, y al final están «Finalizar plan» y «Eliminar plan» con su confirmación escrita. Un plan finalizado añade «Reactivar» en la cabecera. La edición conserva las cuotas pagadas y rechaza bajar de ese número.

`/pagos` reúne los dos tipos de pago periódico de todas las cuentas activas en una sola lista agrupada por mes donde cada cobro aparece en el mes en el que se pasa: las cuotas de un plan se repiten mes a mes y las recurrencias se proyectan doce meses, con el orden por fecha dentro del mes y el total del mes en su cabecera. Al entrar, la página usa el mismo contenido a sangre que el resumen y el detalle de cuenta (`flushContent`), para que la columna fija llegue al borde inferior del scroll sin desplazarse al final. La columna izquierda queda fija al hacer scroll —como el panel lateral de movimientos— y contiene el compromiso mensual —sin ingresos y sin pausadas—, el filtro «Todo / Recurrentes / A plazos», las altas y un calendario con todos los pagos recurrentes y a plazos, pasados y futuros, marcados con los mismos fondos que el detalle; al cambiar de filtro, el importe se desliza cifra a cifra con una animación de ticker y la lista y el calendario se actualizan. El filtro usa el mismo selector deslizante que el acceso a la cuenta. La derecha es la que avanza al hacer scroll y muestra los grupos de mes —con el número de pagos y su total en dinero a la derecha del encabezado—, y debajo las pausadas, los planes completados y los finalizados. El calendario muestra el importe con su divisa y sin céntimos nulos, deja aire entre días consecutivos y, al pasar el ratón sobre un día con pagos, despliega un resumen pequeño y no interactivo con cada cobro; la etiqueta accesible del día conserva el total exacto. La vista de lista de `PaymentCalendar` muestra cada pago como una tarjeta blanca separada, como la lista de movimientos: icono, concepto, fecha y estado en la línea secundaria, e importe a la derecha. Muestra solo los pagos pendientes desde hoy, en orden cronológico y de cinco en cinco; los pagos pasados se consultan en el calendario, que conserva los realizados y los vencidos. Así el detalle no repite historial ni fuerza scroll en escritorio. Cada fila es un enlace completo a su detalle —`/recurrentes/<id>` o `/cuotas/<id>`—, indica su tipo, la cuenta y la fecha de ese cobro, y no muestra acciones propias. En el detalle de la recurrencia se editan los datos, se pausa o reanuda y se finaliza; el plan se puede finalizar o reactivar sin perder su historial y su borrado exige escribir «eliminar» en una confirmación. Las altas se abren en modal con selector de cuenta y llaman a `createRecurrence` o `createInstallmentPlan`; el plan resuelve en `resolveInstallmentPlanInput` las combinaciones de importe total, número de cuotas o fecha de fin, e importe de cada cuota, y acepta cuotas ya pagadas. El panel y el detalle de cuenta comparten los cálculos de progreso y los formularios. La tarjeta «Próximas cuotas» del resumen lista solo los cuatro planes con la cuota más cercana y ofrece «Ver todos los pagos» hacia `/pagos`, para que el dashboard no crezca con el número de planes.

Los dos detalles comparten la misma composición —importe grande alineado bajo la cabecera como en el resumen y el detalle de cuenta, acciones a la derecha, calendario compacto a la izquierda y tarjeta de datos o progreso a la derecha—, pensada para no requerir scroll en escritorio; en móvil y pantallas pequeñas la página fluye en vertical. Las dos tarjetas del cuerpo se estiran a la misma altura. El calendario compartido es `PaymentCalendar`: vista de calendario por defecto y lista paginada que empieza por las pendientes y deja el historial para las páginas siguientes, con un selector deslizante como el del acceso a la cuenta. Cada día con pago lleva su importe y un fondo por estado: verde para los pagados, acento para los pendientes y rojo para los vencidos. «Cambiar fecha» edita la fecha base (`nextDate` de la recurrencia o `firstDueDate` del plan) y recalcula el calendario sin tocar los movimientos ya registrados.

El detalle de cuenta ocupa la pantalla bajo la cabecera, sin padding superior ni scroll propio en la columna derecha, y usa el scroll de la raíz de la aplicación (`main`): el saldo y la columna izquierda (gráfica, balance y detalles) quedan siempre fijos con `position: sticky` y solo avanza la columna derecha (movimientos, próximas cuotas y recurrentes), que empieza debajo del saldo y sube hasta el borde superior pasando difuminada por detrás de la cabecera fija (translúcida con `backdrop-blur`); su borde inferior se funde con una máscara de degradado de 20 px como la del panel de avisos. Al final del scroll, el último panel de la derecha queda a la altura del último de la izquierda. La gráfica se ajusta al alto disponible sin superar su máximo y reserva margen arriba para que el punto de hover del valor máximo no se recorte. El nombre de la cuenta de la cabecera lleva un chevron que abre `AccountMenu`, que reutiliza `AccountCard` del resumen en una versión reducida (con el tipo en la esquina superior), en un panel de una columna en escritorio y en una hoja inferior en móvil; no hay breadcrumb ni barra de tipo, divisa o actualización.

El resumen comparte ese arranque a sangre bajo la cabecera en escritorio. Su bloque de saldo replica la composición del detalle de cuenta —importe primero y etiqueta «Saldo total · fecha» debajo— y mide lo mismo, de modo que al pasar del resumen al detalle el saldo no salta de posición.

El dashboard compone bajo Cuentas una sección de categorías con dos piezas: el desglose circular del gasto del mes (`categoryTotals` + `CategoryDonut`) y el panel de límites (`useCategoryBudgets`, `categoryBudgetStatus` y `budgetSummary`), que también admite una variante compacta para otras pantallas. El modal `CategoryBudgetDialog` crea, edita y elimina los límites sin salir del resumen.

`W07` se verifica como comportamiento responsive y `W08` con el modo `header` del mismo shell.

## Shell y responsive

- `≥ 1024 px`: sidebar compacta (76 px) que se expande con hover, foco o click; o header superior si el modo es `header`.
- La navegación principal tiene cuatro destinos —Resumen, Movimientos, Grupos y Pagos—; en móvil, la barra inferior reparte dos a cada lado del botón central de alta.- `768–1023 px`: barra superior de tablet.
- `< 768 px`: barra superior móvil y navegación inferior; una columna.
- El panel expandido de la sidebar flota sobre el contenido y no desplaza el layout.
- La navegación principal permanece fija al hacer scroll. En la variante sidebar, la sidebar se pega a 16 px y la barra de acciones (buscador y avisos) es fija, translúcida y con desenfoque de fondo: el contenido se desplaza difuminado por detrás y la columna derecha del detalle de cuenta sube hasta el borde superior. En la variante `header`, `HeaderNav` es la única barra superior y también ocupa el borde superior desde el reposo.
- No hay animaciones de ocultación o aparición ligadas al scroll. El overscroll elástico del documento se contiene desde 768 px (`overscroll-behavior-y: none` en la raíz); en móvil se conserva el comportamiento nativo.
- Las barras fijas usan superficies opacas de los tokens (`surface/canvas` en escritorio y `surface/default` en la navegación inferior móvil). No se usan modificadores de opacidad sobre los tokens de color.
- La cabecera de la variante sidebar muestra el título de la sección como único H1 visible en escritorio y, debajo, su subtítulo (`meta`/`description`); el encabezado del contenido no repite ninguno en `lg`. `actions` y `breadcrumbs` siguen en el contenido. La identidad de la persona se muestra una sola vez, en el pie de la sidebar o en `HeaderNav`; la cabecera no repite el avatar y conserva el buscador y el botón de avisos.
- El `main` añade 24 px de padding superior (`pt-6`) en todos los breakpoints para separar el primer bloque del contenido del borde inferior de la cabecera.
- La campana del shell despliega un panel de avisos alimentado por `useNotifications`, que llama al selector puro `buildNotifications` y se refresca con `useLiveQuery`. Al abrirse, el panel difumina el fondo de la página con el mismo desenfoque ligero que las modales y usa una superficie translúcida; muestra en una única lista ordenada por fecha los pagos próximos (con saldo de la cuenta y cobertura), la actividad de cuentas conjuntas (con el autor del movimiento) y las liquidaciones pendientes o recibidas del perfil «Marta». Los movimientos de cuentas conjuntas guardan `memberId`; al abrir el panel se marcan los avisos como vistos en `Settings.seenNotificationIds` y la campana solo cuenta los no vistos. Pulsar un pago registra el movimiento o la cuota; pulsar una cuenta o liquidación navega a su detalle.

## Pruebas

| Capa | Herramienta | Dónde |
| --- | --- | --- |
| Dominio, datos y componentes | Vitest + Testing Library + jest-axe | `packages/**/*.test.ts(x)` |
| Flujos completos, responsive y accesibilidad | Playwright + axe | `e2e/*.spec.ts` |
| Paridad de tokens | Vitest contra `docs/diseno/fundamentos.md` | `packages/tokens/src/tokens.test.ts` |

## Documentos relacionados

- [Nube y sincronización](./nube-supabase.md)
- [Iconos de bancos](./iconos-bancos.md)
- [Puesta en marcha](./puesta-en-marcha.md)
- [Convenciones](./convenciones.md)
- [Mapa diseño → código](./mapa-diseno-codigo.md)
- [Desviaciones y alcance diferido](./desviaciones.md)
