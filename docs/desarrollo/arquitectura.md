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
- `PlannedMovement`: gasto o ingreso previsto del planificador; no afecta al saldo hasta que se marca y entonces crea un movimiento con identificador `mov_planned_<id>`.
- `Recurrence`: suscripción o ingreso periódico; próxima fecha, fin opcional y `paused` para suspenderla sin borrar su historial.
- `InstallmentPlan`: plan de cuotas con progreso y estado; el alta puede derivar cuotas, total o fecha de fin desde los datos que la persona recuerde y admite cuotas ya pagadas. `finishedAt` marca un plan finalizado sin borrarlo: deja de contar en próximos pagos y avisos, pero conserva sus cuotas y movimientos.
- `CategoryBudget`: techo de gasto por categoría y divisa, con periodo mensual, semanal o anual; su gasto y margen se calculan al leer a partir de los movimientos.
- `Group`, `GroupExpense`, `Transfer`: grupos, repartos y liquidaciones.
- `Category`: catálogo editable de categorías con su color; alimenta los selectores de movimientos y límites y el anillo del gasto.
- `Settings`: tema, shell, onboarding, datos de ejemplo y registro automático de pagos.

El esquema Dexie está versionado en `packages/data/src/db.ts`; la versión 2 añade índices compuestos y normaliza ajustes, la versión 3 incorpora `bankId` en el índice de cuentas y el autor del movimiento, la versión 4 añade `syncState` y `syncMeta` para la nube, la versión 5 añade `categoryBudgets`, la versión 6 añade `categories` y la versión 7 añade `plannedMovements`. Las migraciones conservan los datos.

Supabase replica las entidades en tablas PostgreSQL con `user_id`, `updated_at` y `deleted_at`, protegidas con RLS. Cada cambio del esquema remoto vive en `supabase/migrations/` como un archivo SQL aplicable por separado; `20261128100500_recurrence_paused.sql` añade `paused` a las recurrencias, `20261129120000_installment_plan_finished.sql` añade `finished_at` a los planes y `20261130130000_planned_movements.sql` crea las partidas previstas con su RLS.

## Rutas

| Ruta | Pantalla | Flujo |
| --- | --- | --- |
| `/entrar` | formulario de acceso | 0 · Acceso: cuenta en la nube o sesión temporal |
| `/onboarding` | `M01`–`M04` adaptadas | 0 · Asistente de nombre, divisa, ingreso, bancos y nube |
| `/` | `W01` | E · Resumen |
| `/cuentas/[id]` | `W02` · panel de cuentas con selector | E · Detalle y cambio de cuenta |
| `/cuentas/[id]/editar` | `M06` edición | A · Edición y borrado |
| `/cuotas/[id]` | Detalle de pago a plazos | E · Progreso, finalización y borrado |
| `/pagos` | Panel global de pagos periódicos | E · Recurrentes y plazos |
| `/planificador` | Planificador mensual de caja | E · Partidas, previsión, historial y marcado |
| `/recurrentes/[id]` | Detalle de una recurrencia | E · Datos, edición, pausa y fin |
| `/movimientos` | `W03` + modal de alta y edición | B/E · Movimientos |
| `/grupos` | índice de grupos con alta en modal | C/F · Grupos |
| `/grupos/[id]` | `W04` + `M12` | C · Deuda pendiente, registro de gasto y liquidación |
| `/preguntas` | `W05` | D · Preguntas |
| `/ajustes` | `W06` | F · Datos |

Las rutas de la app (el grupo `(app)`: `/`, movimientos, cuentas, grupos, pagos, planificador, preguntas y ajustes) exigen un usuario de nube o una sesión temporal local. Sin ninguno, `AppShell` redirige a `/entrar`; la compuerta espera a que termine la comprobación de Supabase para no rebotar sesiones activas. `/entrar` y `/onboarding` quedan fuera de la compuerta, igual que el modo demo de desarrollo. «Continuar sin registrarte» y el final del onboarding sin cuenta crean una sesión temporal en `localStorage` (`akari:temporary-session`) que sobrevive a recargas, no se sincroniza y se descarta al conectar una cuenta. Al cerrar sesión o perder la sesión de Supabase se vuelve a `/entrar` conservando los datos locales.

El alta de movimientos vive en un compositor global montado en el shell: el resumen, la barra móvil, el detalle de cuenta, las preguntas rápidas y el listado abren el mismo modal sobre la pantalla actual, con la cuenta preseleccionada cuando el acceso lo permite. Al guardar no se cambia de URL. El detalle de un movimiento reutiliza el formulario en modo lectura y ofrece «Editar» para activarlo; la edición conserva el borrado con deshacer. El alta de cuenta (`M06`) no tiene ruta propia: se abre en un modal desde el resumen, el selector de cuentas y los avisos de «sin cuentas». No existe una ruta de listado `/cuentas`: el destino «Cuentas» de la navegación principal enlaza directamente al detalle de la primera cuenta activa (la más antigua por `createdAt`, sin contar las archivadas) y cae al resumen si no hay ninguna. El detalle de `/cuotas/[id]` y el bloque de plazos del detalle de cuenta comparten los cálculos de `installmentProgress`, `installmentStatus` y `nextInstallment`; el detalle de cuenta enlaza cada plan a `/cuotas/[id]`, donde se consulta su progreso y su calendario; el registro de cuotas es automático por defecto y, si se desactiva, se hace desde los avisos de pago.

`/pagos` reúne los dos tipos de pago periódico de todas las cuentas activas en una sola lista agrupada por mes donde cada cobro aparece en el mes en el que se pasa: las cuotas de un plan se repiten mes a mes y las recurrencias se proyectan doce meses, con el orden por fecha dentro del mes y el total del mes en su cabecera. Al entrar, la página usa el mismo contenido a sangre que el resumen y el detalle de cuenta (`flushContent`), para que la columna fija llegue al borde inferior del scroll sin desplazarse al final. La columna izquierda queda fija al hacer scroll —como el panel lateral de movimientos— y contiene el compromiso mensual —sin ingresos y sin pausadas—, el filtro «Todo / Recurrentes / A plazos», las altas y un calendario con todos los pagos recurrentes y a plazos, pasados y futuros, marcados con los mismos fondos que el detalle; al cambiar de filtro, el importe se desliza cifra a cifra con una animación de ticker y la lista y el calendario se actualizan. El filtro usa el mismo selector deslizante que el acceso a la cuenta. La derecha es la que avanza al hacer scroll y muestra los grupos de mes —con el número de pagos y su total en dinero a la derecha del encabezado—, y debajo las pausadas, los planes completados y los finalizados. El calendario muestra el importe con su divisa y sin céntimos nulos, deja aire entre días consecutivos y, al pasar el ratón sobre un día con pagos, despliega un resumen pequeño y no interactivo con cada cobro; la etiqueta accesible del día conserva el total exacto. La vista de lista de `PaymentCalendar` muestra cada pago como una tarjeta blanca separada, como la lista de movimientos: icono, concepto, fecha y estado en la línea secundaria, e importe a la derecha. Muestra solo los pagos pendientes desde hoy, en orden cronológico y de cinco en cinco; los pagos pasados se consultan en el calendario, que conserva los realizados y los vencidos. Así el detalle no repite historial ni fuerza scroll en escritorio. Cada fila es un enlace completo a su detalle —`/recurrentes/<id>` o `/cuotas/<id>`—, indica su tipo, la cuenta y la fecha de ese cobro, y no muestra acciones propias. En el detalle de la recurrencia se editan los datos, se pausa o reanuda y se finaliza; el plan se puede finalizar o reactivar sin perder su historial y su borrado exige escribir «eliminar» en una confirmación. Las altas se abren en modal con selector de cuenta y llaman a `createRecurrence` o `createInstallmentPlan`; el plan resuelve en `resolveInstallmentPlanInput` las combinaciones de importe total, número de cuotas o fecha de fin, e importe de cada cuota, y acepta cuotas ya pagadas. El panel y el detalle de cuenta comparten los cálculos de progreso y los formularios. La tarjeta «Próximas cuotas» del resumen lista solo los cuatro planes con la cuota más cercana y ofrece «Ver todos los pagos» hacia `/pagos`, para que el dashboard no crezca con el número de planes.

El registro de pagos periódicos es automático por defecto. `useAutoRegisterPayments`, montado en el shell, llama a `registerDuePayments` al arrancar, al volver a la pestaña, al quedar la nube inactiva y al cambiar el día. El caso de uso materializa cada recurrencia y cuota vencida con su fecha real, recupera atrasos, avanza `nextDate` o `paidInstallments` en una transacción y usa identificadores deterministas (`mov_recurrence_…` y `mov_installment_…`) para no duplicar entre reintentos, pestañas o dispositivos. Omite recurrencias pausadas, planes finalizados o completados y cuentas archivadas. El ajuste `Settings.autoRegisterPayments` —activo si falta, local y no sincronizado— permite desactivarlo desde Ajustes; en ese modo el aviso de pago sigue registrando el pago a mano. Con el registro automático activo, el aviso también puede usarse para pagar por adelantado y desaparece en cuanto la ocurrencia queda registrada.

`/planificador` es una pantalla independiente de `/pagos` para planificar la caja por meses. El mes seleccionado vive en `?mes=YYYY-MM`; sin parámetro o con un valor inválido o fuera de rango se cae al mes actual. El rango navegable va desde el primer mes con datos —partidas, movimientos vinculados, primera cuota o creación de una recurrencia— hasta doce meses después del mes actual. La pantalla se alimenta del selector puro `buildPlannerMonth`, que recibe cuentas, recurrencias, planes, partidas previstas, movimientos y la fecha de hoy. Cada partida manual se añade con `PlannedMovementDialog` y `PlannedMovementForm` (tipo, cuenta, importe, concepto, categoría, fecha y nota); no crea movimiento al guardarse y se puede editar o eliminar mientras esté pendiente. Al marcarla, `settlePlannedMovement` crea un movimiento con la fecha real del marcado e identificador determinista `mov_planned_<id>`; desmarcarla con `unsettlePlannedMovement` borra ese movimiento y la partida vuelve a pendiente. Una partida pagada no se puede eliminar hasta desmarcarla. El plan combina partidas, recurrencias y cuotas; en meses pasados muestra los movimientos vinculados, las cuotas pagadas y las partidas, y solo proyecta la siguiente ocurrencia pendiente. No se proyecta hacia atrás: al reanudar una recurrencia la próxima fecha salta al siguiente periodo y el modelo no guarda el hueco de la pausa. La cabecera del mes actual y los futuros calcula por divisa el saldo al empezar el mes, los cobros y pagos pendientes y el resultado, arrastrando los pendientes de los meses intermedios desde el saldo de las cuentas incluidas; muestra «Te falta» o «Te quedan», señala los ingresos ya cobrados en el mes —como la nómina— que ya están dentro del saldo y no se vuelven a sumar, y no convierte divisas. En meses pasados muestra el resultado real. La pantalla reutiliza la composición de `/pagos`: una columna izquierda fija con el hero de caja —cifra grande y desglose—, el alta de partida y una tarjeta con la previsión del mes siguiente, y una columna derecha con la navegación de mes y la lista de partidas y ocurrencias. Cada fila sigue el patrón de Pagos —círculo de estado a la izquierda, concepto, cuenta y detalle, importe y fecha a la derecha y chevron cuando enlaza a un detalle— y el círculo funciona como casilla: gris mientras está pendiente, verde al marcarla y roja si vence. La casilla marca y desmarca las partidas manuales, y solo la ocurrencia pendiente más antigua de cada recurrencia o plan se puede marcar, reutilizando `payRecurrence` —con la fecha real del marcado— o `registerInstallment`. Cada pago o partida con movimiento vinculado enlaza a `/movimientos?movimiento=<id>`; el listado de movimientos abre ese detalle al cargar y conserva la lista normal si el identificador no existe. El planificador se abre desde la cabecera de `/pagos` y desde el resumen, y no ocupa un quinto destino de la navegación principal.

El detalle de cuenta ocupa la pantalla bajo la cabecera, sin padding superior ni scroll propio en la columna derecha, y usa el scroll de la raíz de la aplicación (`main`): el saldo y la columna izquierda (gráfica, balance y detalles) quedan siempre fijos con `position: sticky` y solo avanza la columna derecha (movimientos, próximas cuotas y recurrentes), que empieza debajo del saldo y sube hasta el borde superior pasando difuminada por detrás de la cabecera fija (translúcida con `backdrop-blur`); su borde inferior se funde con una máscara de degradado de 20 px como la del panel de avisos. Al final del scroll, el último panel de la derecha queda a la altura del último de la izquierda. La gráfica se ajusta al alto disponible sin superar su máximo y reserva margen arriba para que el punto de hover del valor máximo no se recorte. El nombre de la cuenta de la cabecera lleva delante el distintivo del banco y, junto a él, un chevron; el logo y el nombre forman un botón que abre `AccountMenu` (igual que el chevron) al pulsar sobre toda la zona, con fondo de hover; el nombre se muestra siempre completo y puede ocupar varias líneas, también en las tarjetas del selector, y reutiliza `AccountCard` del resumen en una versión reducida (con el tipo en la esquina superior), en un panel de una columna en escritorio y en una hoja inferior en móvil; no hay breadcrumb ni barra de tipo, divisa o actualización. El panel «Últimos movimientos» del detalle no repite el distintivo del banco en cada fila: el logo de la cuenta queda en la cabecera y en el selector.

El detalle de grupo sigue la misma jerarquía: la cifra pendiente de liquidar abre la pantalla como dato protagonista, arriba a la izquierda y con las acciones a la derecha, sin ruta ni línea de miembros, divisa y cuenta de cobro, y debajo el formulario de gasto ocupa una tarjeta a todo el ancho con los campos reagrupados y el resumen. Después, los gastos y la liquidación comparten la primera fila, cada uno con su encabezado y sus grupos, y los miembros ocupan una fila completa debajo, repartidos en bloques. «Gastos del grupo» se lista en una sola tarjeta, sin separar por fecha, y cada fila abre un modal de edición con el gasto precargado; «Liquidación» muestra las pendientes en una tarjeta sin cabecera y el historial con su recuento. Ambas usan el patrón de filas de Pagos: icono o avatar en círculo, datos a la izquierda e importe, fecha o «Marcar saldada» a la derecha. La cuenta de cobro se mantiene como dato informativo en cada transferencia. En móvil el formulario va antes de la liquidación y la liquidación antes que los gastos. Cada miembro puede vincularse a una cuenta de la app: su ingreso mensual se calcula desde la recurrencia de ingreso principal de esa cuenta. Los miembros externos declaran el ingreso a mano. «Cuenta de origen» y la cuenta vinculada de cada miembro abren el mismo desplegable de cuentas que el cambio de cuenta del detalle de cuenta (`AccountPicker`), con nombre, tipo y saldo. El reparto del gasto admite el modo «Según ingresos», que reparte en proporción a esos ingresos. El alta de grupo usa `GroupDialog` con el patrón de modal del resto de altas.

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
- La navegación principal tiene cuatro destinos en todas las variantes: Resumen, Movimientos, Cuentas y Grupos. «Cuentas» comparte el enlace resuelto en `AppShellInner` (`/cuentas/{id}` de la primera cuenta activa o `/` si no hay ninguna) y se marca activo en toda la sección de cuentas (`/cuentas/{id}` y `/cuentas/{id}/editar`). La barra inferior móvil reparte los cuatro destinos en dos columnas a cada lado del botón central de alta de movimiento.
- La campana del shell despliega un panel de avisos alimentado por `useNotifications`, que llama al selector puro `buildNotifications` y se refresca con `useLiveQuery`. Al abrirse, el panel difumina el fondo de la página con el mismo desenfoque ligero que las modales y usa una superficie translúcida; muestra en una única lista ordenada por fecha los pagos próximos o vencidos (con saldo de la cuenta y cobertura), la actividad de cuentas conjuntas (con el autor del movimiento) y las liquidaciones pendientes o recibidas del perfil «Marta». Los movimientos de cuentas conjuntas guardan `memberId`; al abrir el panel se marcan los avisos como vistos en `Settings.seenNotificationIds` y la campana solo cuenta los no vistos. Pulsar un pago registra el movimiento o la cuota de forma anticipada; pulsar una cuenta o liquidación navega a su detalle.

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
