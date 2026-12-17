# Guía de UI de akari (referencia para agentes de IA)

> **Lectura obligatoria** antes de implementar o modificar cualquier interfaz. Este documento es la fuente única para tokens, jerarquía de componentes, decisiones de diseño/funcionalidad y reglas de uso. Si una decisión o un componente no está aquí, se añade aquí en el mismo cambio que lo introduce.

Relacionado: `docs/desarrollo/mapa-diseno-codigo.md` (mapa pantalla → código), `docs/desarrollo/convenciones.md` (convenciones generales), `docs/desarrollo/desviaciones.md` (divergencias respecto al diseño histórico).

---

## 1. Cómo usar este documento

1. Lee las secciones 2 (tokens) y 3 (jerarquía) antes de tocar UI.
2. Busca el componente en la sección 4 (catálogo) por nivel; si no existe, créalo en el nivel correcto (sección 3.1) y añádelo al catálogo en el mismo cambio.
3. Contrasta la decisión que vas a tomar con la sección 5; si no está, añádela con justificación.
4. Al terminar, pasa el checklist de la sección 9.
5. Mantén este archivo sincronizado: cualquier cambio de token, componente o decisión actualiza este documento en el mismo PR.

---

## 2. Tokens

Fuente única: `packages/tokens/src/tokens.ts`. Generados (no editar a mano): `packages/tokens/generated/tokens.css`, `packages/tokens/generated/tailwind-preset.cjs`, `packages/tokens/generated/catalog.json`. Consumo en código vía clases de Tailwind generadas y variables CSS; nunca valores literales en componentes ni pantallas.

> **Regla de oro:** si un color, espacio, tamaño, radio, sombra, tracking o breakpoint no está en tokens, se añade a `tokens.ts` y se regenera. No se escribe el valor a mano en el componente. `test/packages/tokens/src/no-arbitrary.test.ts` falla ante un `-[Npx]`, `#hex` o `rgb()` no justificado (y `test/packages/ui/catalog.test.ts` exige documentar cada componente exportado).

### 2.1 Colores

- **Primitivos**: `color/paper-*`, `color/ink-*`, `color/amber-*`, `color/positive-*`, `color/danger-*`, `color/info-*`, `color/night-*`, `color/dark-*` (ver `primitiveColors`).
- **Semánticos** (usar siempre en UI): `surface/*`, `text/*`, `border/*`, `accent/*`, `status/*`, `focus/ring`, `overlay/scrim`, `data/*`, `chart/*` (ver `semanticColors`). Cada uno tiene valor claro y oscuro.

Regla: la UI consume **semánticos**, no primitivos, salvo componentes base del design system.

### 2.2 Espaciado, radios, tamaños, bordes

- `space/*`: escala de 4 px (`space/1`=4 … `space/24`=96). Admite medios pasos (`0.75`=3, `4.5`=18, `5.5`=22).
- `radius/*`: `none` 0, `sm` 6, `md` 10, `lg` 14, `xl` 20, `full` 999.
- `size/*`: `icon-sm` 16, `icon-md` 20, `icon-lg` 24, `touch-min` 44, `control-sm` 36, `control-md` 44, `control-lg` 52, `control-xs` 34, `control-tight` 38, `avatar-xs` 30, `hairline` 5, `row-relaxed` 58, `top-expense-min` 174, `installments-panel` 404, `sidebar-collapsed` 76, `sidebar-expanded` 240, `header` 72, `content-offset` 108, `content-offset-expanded` 272.
- Utilidades semánticas: `h-header`, `w-sidebar-collapsed`, `w-sidebar-expanded`, `h-avatar-xs`, `h-control-xs`, `h-control-tight`, `h-hairline`, `h-row-relaxed`, `min-h-top-expense-min`, `min-h-installments-panel`, `left-content-offset`, `left-content-offset-expanded`.
- `border/width-*`: 1, 2.

### 2.3 Tipografía

- Familia: `fontFamily` = `'Inter Variable', Inter, system-ui, -apple-system, sans-serif`.
- Dos escalas: editorial (`Display/*`, `Heading/*`, `Body/*`, `Label/*`, `Caption`, `Numeric/*`) y UI compacta (`UI/8` … `UI/52 Bold`). Importes monetarios usan `Numeric/*` con cifras tabulares.
- Utilidades de tamaño con `line-height`/peso exactos: `text-ui-13-semibold-tall`, `text-ui-13-bold-tall`, `text-ui-40-bold-tight`, `text-ui-52-bold-tight`, `text-ui-40-bold-tall`, `text-ui-52-bold-tall`; escala del logo: `text-brand-logo-s|m|l|xl|xxl`.
- Regla: no usar tamaños sueltos; siempre un estilo de `textStyles` o una utilidad publicada.

### 2.4 Movimiento

- `motion/fast` 120 ms, `motion/base` 180 ms, `motion/slow` 280 ms.
- Solo animar opacidad y transformaciones. Respetar `prefers-reduced-motion` (duración cero, cambio perceptible por color/texto/posición final).

### 2.5 Elevación e iconos

- `Elevation/1` (reposo), `Elevation/2` (activa/popover), `Elevation/3` (modal/sheet/menú).
- Iconos: set de trazo coherente en `packages/ui/src/icons.tsx` en tamaños tokenizados (16/20/24). Iconos con significado requieren etiqueta textual o `aria-label`.

### 2.6 Grids, tracking y breakpoints

- `Grid/Mobile 4col`: 4 columnas, gutter 16, margin 24.
- `Grid/Web 12col`: 12 columnas, gutter 24, margin 72.
- Contenido de escritorio centrado con ancho máximo; no estirar más allá.
- `tracking/overline` 0.14em → `tracking-overline`; `tracking/overline-wide` 0.16em → `tracking-overline-wide`.
- `screen/xs` 360 px → `xs:`; `screen/xxs` 390 px → `xxs:`.
- Escala de marca: `brandSizes.logo` (texto, círculo, gap y caja) para no repartir números en `logo.tsx`.

---

## 3. Jerarquía de componentes y reglas de composición

### 3.1 Niveles

De menor a mayor abstracción:

1. **Primitivos**: piezas atómicas sin lógica de dominio ni datos. No importan entidades de dominio. Ejemplos: `Button`, `IconButton`, `Fab`, `Icon`, `Avatar`, `Badge`, `Card`, `Skeleton`, `Checkbox`, `Switch`, campos de formulario, `Modal`, `BottomSheet`, `FloatingScrim`, `Banner`, controles de navegación (`SlidingTabs`), layout (`Grid`, `Stack`, `Inline`, `FormActions`, `PageContainer`), `Link`, `Logo`, `CategoryDot`, visualización de datos (`Amount`, `ChartArea`, `ChartBars`, `ChartSparkline`, `CategoryDonut`).
2. **Compuestos**: combinan primitivos para un propósito reutilizable y autocontenido. Ejemplos: `Calendar`, `MonthDayPicker`, `DateRangeField`, `StatePage`, `Toast` (provider + toast), `Modal` con scrim.
3. **Patrones**: bloques de UI recurrentes ligados a un dominio o flujo. Ejemplos: `AccountCard`, `BalanceCard`, `BalanceSummary`, `Budget*`, `MovementList`, `MovementRow`, `MonthBalance`, `StatCard`, `TopExpenseList`, `InfoRow`, `DetailField`, `DetailColumns`, `SectionHeader`, `PageHeader`, `SettingRow`, `CategoryBreakdown`, y en `apps/web`: `AccountPanel`, `StatsPanel`, `BalanceMovementsWidget`, `TopExpensesView`, `UpcomingInstallments`, `ProgressInstallments`, `LoadingScreen`.
4. **Plantillas**: estructuras de página completas. Ejemplos: `AppShell`, `StatePage` (layout `page`/`panel`), layouts de dashboard y detalle en `apps/web/src/components/pages/*`.

### 3.2 Reglas de composición

- Un nivel solo consume niveles iguales o inferiores.
- No se redibuja un primitivo dentro de un compuesto, patrón o plantilla: se reutiliza el publicado.
- Los patrones no duplican la lógica de presentación de los compuestos; la delegan.
- Las plantillas no contienen lógica de dominio; componen patrones y compuestos.
- Si un componente no encaja en ningún nivel o duplica uno existente, se consolida en el nivel más bajo aplicable (ver anti-patrones).

### 3.3 Prohibiciones

- No declarar colores, espaciados, radios, sombras ni tamaños literales en componentes ni pantallas.
- No crear variantes equivalentes con nombres distintos.
- No sobrescribir colores o tipografía con valores ajenos a los tokens desde una pantalla.
- No usar el desplegable nativo del navegador para selección única (`SelectField`/`SelectPill` con panel propio).
- No usar el selector de fecha nativo (`DateField`/`DateRangeField` con calendario propio).

---

## 4. Catálogo de componentes

### 4.1 Primitivos (`packages/ui`)

| Componente | Propósito | Estados/Variantes clave | Cuándo usar / no usar |
| --- | --- | --- | --- |
| `Button` | Acción principal/secundaria | default, hover, focus, pressed, disabled, loading | Acciones; no para navegación (usar `Link`). |
| `IconButton` | Acción con solo icono | apariencias `plain` (por defecto) y `surface` (fondo y borde para acciones secundarias compactas); tamaños `sm` (32) / `md` (40) / `lg` (44) | Acciones compactas con icono; siempre `aria-label`. |
| `Fab` | Acción flotante primaria | — | Alta global de movimiento; una por pantalla. |
| `Icon` | Icono tokenizado | tamaños sm/md/lg | Siempre con etiqueta si tiene significado. |
| `Avatar` | Identidad de persona/cuenta | tamaños, tonos | Miembros, cuentas. |
| `Badge` | Etiqueta de estado/categoría | tonos | Estados y metadatos; no para acciones. |
| `Card` | Superficie elevada | — | Contenedor de contenido; no anidar `Card` en `Card`. |
| `Skeleton` | Placeholder de carga | tipos | Carga; combinar con estado vacío. |
| `Checkbox`, `Switch` | Booleano | checked, disabled | Formularios y ajustes; la ayuda de `Switch` pasa a tooltip dentro de una modal. |
| `TextField`, `TextareaField` | Texto libre | error, disabled, ayuda | Formularios. |
| `AmountField` | Importe monetario | — | Solo importes; valida con `money`. |
| `DateField`, `DateRangeField` | Fecha/periodo | — | Usar siempre; nunca `<input type="date">`. |
| `SelectField`, `SelectPill`, `SelectInline`, `SelectLabel` | Selección única con panel propio | open, focus, disabled | Nunca el desplegable nativo. |
| `SearchField` | Búsqueda | — | Filtros y búsqueda. |
| `FieldShell` | Envoltura de campo (label, ayuda, error) | — | Reutilizar en campos nuevos; dentro de una modal la ayuda se muestra como tooltip junto a la etiqueta. |
| `Modal`, `BottomSheet`, `FloatingScrim` | Overlay | — | Usar `Modal`/`BottomSheet`; scrim y bloqueo de scroll incluidos. Las modales de contenido animan el cambio de alto, las hojas ancladas abajo se cierran arrastrando el asa o la cabecera en móvil y los overlays se ajustan al viewport visual cuando el teclado virtual está abierto. |
| `Banner` | Mensaje contextual | tonos | Avisos inline; no para feedback transitorio (usar Toast). |
| `SlidingTabs` | Selección de vista y filtros segmentados | activo, tamaños sm/md/lg, teclado | Filtros y vistas dentro de una pantalla; único control segmentado. |
| `Grid`, `Stack`, `Inline` | Layout | — | Espaciado por tokens; no `style` con px. |
| `FormActions` | Barra de acciones de un formulario | `padded` | Cierre de formularios; alinea a la derecha y separa las acciones del último campo. |
| `PageContainer` | Ancho máximo y centrado | — | Raíz de página. |
| `Link` | Navegación | — | Enlaces; no botones. |
| `Logo` | Marca | formatos/tamaños | Cabeceras y onboarding. |
| `CategoryDot` | Punto de color de categoría | — | Listas de categorías. |
| `DateTile` | Ficha de fecha (día y mes) de una fila | — | Listas de pagos, agendas y resúmenes. |
| `Amount` | Importe formateado | signo, alineación derecha | Siempre para dinero. |
| `ChartArea`, `ChartBars`, `ChartSparkline`, `CategoryDonut` | Visualización de datos | series por color + segundo canal | Gráficos accesibles. |
| `Calendar`, `MonthDayPicker` | Calendario mensual propio | navegación por mes/año, «Hoy», mes controlado opcional (`month`/`onMonthChange`), mes mínimo opcional (`minMonth`), modo `compact` para widgets y `fill` para estirar la rejilla al alto del contenedor, celdas de día cuadradas que ocupan el ancho del panel, etiqueta de día acotada con truncado, cabecera `h-6` con las iniciales de la semana en `text-text-secondary` | Selección de fecha; nunca nativo. |

**Iconos exportados:** `Icon` (base) y `IconAdd`, `IconArrows`, `IconBell`, `IconCalendar`, `IconCamera`, `IconCheck`, `IconChevronDown`, `IconChevronLeft`, `IconClock`, `IconClose`, `IconDownload`, `IconHome`, `IconIncome`, `IconInfo`, `IconInsights`, `IconList`, `IconPause`, `IconPencil`, `IconPlay`, `IconQr`, `IconRepeat`, `IconSearch`, `IconSliders`, `IconTrash`, `IconUpload`, `IconUsers`, `IconWallet`, `IconWarning`. Todos usan el mismo trazo y tamaños tokenizados.

### 4.2 Compuestos (`packages/ui`)

| Componente | Propósito | Cuándo usar |
| --- | --- | --- |
| `AnchoredSelectProvider` / `useAnchoredSelect` | Anclaje de panel de selector al documento | Selectores complejos. |
| `CalendarPanel` | Superficie hundida, con padding, para calendarios embebidos | Calendarios de movimientos, pagos y detalle de movimiento; sin borde ni cabecera propia. |
| `MonthDayPicker` | Selector de día con calendario | Fechas únicas. |
| `StatePage` (layout `page`/`panel`) | Estado vacío/error/carga de pantalla | Pantallas y paneles sin datos. |
| `Toast` (vía `ToastProvider`/`useToast`) | Feedback transitorio con duración | Confirmaciones y avisos breves. |
| `ThemeProvider` | Proveedor de tema claro/oscuro/sistema | Raíz de la app; no anidar. |

### 4.3 Patrones (`packages/ui` y `apps/web`)

| Componente | Propósito |
| --- | --- |
| `AccountCard`, `BalanceCard`, `BalanceSummary`, `StatCard` | Tarjetas de cuenta/saldo. |
| `BudgetCategoryBar`, `BudgetFocusCard`, `BudgetMeter`, `BudgetRow`, `BudgetStateChips`, `BudgetStrip`, `BudgetSummary` | Presupuestos y límites. |
| `MovementList`, `MovementRow` | Listados de movimientos. |
| `MonthBalance` | Gráfica de saldo mensual. |
| `TopExpenseList` | Ranking de gastos. |
| `InfoRow`, `DetailField`, `DetailColumns` | Filas de detalle. |
| `DetailTabs`, `DetailRow`, `Metric` (`apps/web`) | Selector de contenido con altura animada, filas planas etiqueta-valor y cajas de cifras destacadas; se usan en los detalles de movimiento, recurrencia y plazos. |
| `SectionHeader`, `PageHeader`, `SettingRow` | Cabeceras y filas de ajustes. |
| `BackLink` (`apps/web`) | Vuelta de una subpágina a su ruta padre: ocupa el hueco de la marca en la barra móvil y va delante del título en la cabecera de escritorio. Mide 48 px en los dos estados, así que al hacer scroll en móvil solo aparece el fondo de burbuja, con el tratamiento de la píldora de acciones, sin mover el chevron. |
| `CategoryBreakdown` | Desglose por categoría. |
| `AccountPanel`, `StatsPanel` (`apps/web`) | Paneles de cuenta y estadísticas. |
| `PagosTabs`, `PagosPageShell`, `PagosLayout` (`apps/web`) | Selector «Programados / Planificación» centrado en la cabecera de escritorio (bajo el título en móvil) y marco persistente de Pagos; la planificación vive en una subruta, la píldora se desliza y el contenido entra desde el lado de la vista destino. El destino Pagos sigue activo. |
| `PlannerScreen` (`apps/web`) | Planificación de caja: cierre, punto más bajo, calendario de caja y lista agrupada por días con recuento y neto, como los meses de Pagos. |
| `AccountSelect` (`apps/web`) | Selector de cuenta único: panel de tarjetas en escritorio y hoja inferior en móvil, con disparadores de encabezado, pastilla, subtítulo o campo. |
| `BalanceMovementsWidget`, `TopExpensesView` (`apps/web`) | Widgets del dashboard. |
| `UpcomingInstallments` (`apps/web`), `ProgressInstallments`, `ProgressInline` (`packages/ui`) | Próximas cuotas y progreso de plazos: apilado en detalles con barra de pista fuerte, compacto en resúmenes y variante `pill` con barra corta para igualar la cápsula de las recurrentes. |
| `GroupSettlement`, `GroupExpenseList` (`apps/web`) | Bloques del detalle de grupo repartidos entre Resumen y Gastos, cada uno en su caja blanca con cabecera y filas planas al estilo de Movimientos y Pagos. |
| `GroupTile`, `GroupTotals`, `GroupDetailPositionCard` (`apps/web`) | Gramática compartida por la lista de grupos, el detalle y el widget: tarjeta de posición con «Debes»/«Te deben», balance por divisa y columna lateral del detalle. |
| `GroupActivityCard` (`apps/web`) | Tarjeta del rail con total gastado, gastos y media por gasto, más los accesos «Gestionar miembros» y «Añadir miembro». |
| `GroupAddMemberDialog`, `ContactInvitePanel`, `ContactQrPreview` (`apps/web`) | Alta de miembro con el QR y el código propios y la libreta de contactos guardados; `ContactInvitePanel` es el detalle compartido con el diálogo de Contactos y con el modal abierto desde la tarjeta de perfil, y `ContactQrPreview` pinta solo el QR clicable de esa tarjeta. |
| `GroupsWidget` (`apps/web`) | Widget del dashboard con mini-tarjetas por grupo pendiente y los importes «Debes» y «Te deben» por separado. |
| `GroupMembersDialog` (`apps/web`) | Gestión de roles, cuentas e ingresos de los miembros de un grupo. |
| `GroupIncomeStep`, `GroupIncomeDialog` (`apps/web`) | Paso «Selecciona los ingresos»: un bloque por miembro con su ingreso mensual resultante; solo la persona del perfil puede marcar las casillas de su cuenta o editar su valor manual, y el resto se muestra en solo lectura. Se abre al crear el grupo y desde «Editar ingresos» en el detalle. |
| `MemberIncomeField` (`apps/web`) | Campo en línea del ingreso manual de un miembro externo en «Miembros y roles». |
| `ContactsDialog` (`apps/web`) | Libreta local de contactos con dos apartados: invitación propia (QR/código) y alta por código o cámara. |
| `SettingsIdentityCard` (`apps/web`) | Tarjeta «Perfil» de Ajustes en composición vertical: identidad con badge de estado de cuenta/sync y detalle de cambios o última sync, QR centrado con `ContactQrPreview`, divisa principal, día de ingreso principal y correo (si hay cuenta conectada). Vive en la columna lateral fija de Ajustes. |
| `SettingsInstallCard` (`apps/web`) | Tarjeta «Aplicación» de Ajustes: botón de instalación con `beforeinstallprompt`, instrucciones de iOS, estado instalado o nativo y explicación del menú del navegador. |
| `LoadingScreen` (`apps/web`) | Pantalla de carga de marca; la variante a pantalla completa se fija al viewport y bloquea el scroll del documento. |

### 4.4 Plantillas (`packages/ui` y `apps/web`)

| Componente | Propósito |
| --- | --- |
| `PageContainer` | Ancho máximo y centrado. |
| `StatePage` (layout `page`) | Plantilla de estado de página. |
| `AppShell` (`apps/web`) | Shell principal (sidebar/header, móvil). |
| Páginas en `apps/web/src/components/pages/*` | Plantillas de pantalla (dashboard, movimientos, detalle, etc.). |

---

## 5. Decisiones de diseño y funcionalidad

| ID | Decisión | Justificación | Implementación | Fecha |
| --- | --- | --- | --- | --- |
| UI-001 | Tokens como fuente única; sin valores literales en UI | Cambio global sin editar componentes; consistencia | `packages/tokens`, `packages/ui`, `apps/web` | 2026-03 |
| UI-002 | Tema claro/oscuro vía tokens semánticos | Adaptación sin reescribir estilos; contraste AA | `theme.tsx`, `theme-script.ts`, CSS generado | 2026-03 |
| UI-003 | Inter con escala editorial + UI compacta; cifras tabulares en importes | Jerarquía tipográfica y estabilidad de importes | `tokens.ts` (`textStyles`), `@fontsource-variable/inter` | 2026-03 |
| UI-004 | Espaciado de 4 px, radios por función, layout con ancho máximo | Ritmo visual y responsive | `space`, `radius`, `grids` | 2026-03 |
| UI-005 | Animar opacidad y transformaciones; el alto de las modales es la excepción medida para evitar saltos; respetar movimiento reducido | Rendimiento, continuidad visual y accesibilidad | `motion/*`, `Modal`, `prefers-reduced-motion` | 2026-03 |
| UI-006 | Iconos de trazo coherente en tamaños tokenizados | Consistencia visual | `icons.tsx`, `size/icon-*` | 2026-03 |
| UI-007 | Paleta de gráficos con color + segundo canal (patrón/marcador/etiqueta) | Accesibilidad en claro/oscuro | `chart/*`, `data/*` | 2026-03 |
| UI-008 | Selectores con panel propio, sin desplegable nativo | Control total de UX y accesibilidad | `SelectField`, `SelectPill` | 2026-03 |
| UI-009 | Campo de fecha con calendario propio | UX consistente y accesible | `DateField`, `DateRangeField` | 2026-03 |
| UI-010 | Overlays con scrim, blur de fondo y bloqueo de scroll | Foco y contexto | `FloatingScrim`, `Modal`, `BottomSheet` | 2026-03 |
| UI-011 | Barra de scroll teñida y auto-ocultable | Coherencia visual | CSS global, `no-scrollbar` | 2026-03 |
| UI-012 | Importes: cifras tabulares, signo explícito, alineación derecha, ancho fijo | Legibilidad de dinero | `Amount`, `data-display.tsx` | 2026-03 |
| UI-013 | Estados vacíos de pantalla con panel propio (`StatePage layout="panel"`) | Consistencia en listas/detalle | `states.tsx`, `StatePage` | 2026-03 |
| UI-014 | Objetivo táctil mínimo 44×44 px en móvil; foco visible en web | Accesibilidad | `size/touch-min`, `focus/ring` | 2026-03 |
| UI-015 | Logo: círculo ámbar a la derecha del glifo, apoyado en línea base | Identidad de marca | `logo.tsx` | 2026-03 |
| UI-016 | Favicon = icono compacto (trazo «ı» + círculo), no monograma «a» | Identidad de marca | `apps/web` (favicon) | 2026-03 |
| UI-017 | Cuatro niveles de componentes con reglas de composición | Evitar duplicación y clarificar uso | Sección 3 de este documento | 2026-12 |
| UI-018 | Referencia única AI-readable en `docs/desarrollo/ui-design-system.md` | Fuente consultable por agentes | Este archivo | 2026-12 |
| UI-019 | Un único selector segmentado (`SlidingTabs`) para vistas y filtros | Evitar tres variantes equivalentes y unificar aspecto y teclado | `packages/ui/src/segmented.tsx` | 2026-12 |
| UI-020 | Carril segmentado con borde semántico y controles hundidos con límite visible en ambos temas | En oscuro `surface/sunken` coincide con el lienzo y el control desaparecía | `SlidingTabs`, panel de filtros | 2026-12 |
| UI-021 | Un único selector de cuenta (`AccountSelect`) con tarjetas, panel anclado y hoja inferior, y disparadores `heading`/`pill`/`subtitle`/`field`; en campos el panel iguala el ancho del disparador | Evitar `AccountMenu`/`AccountPicker` duplicados y unificar el aspecto en detalle, filtros y formularios | `apps/web/src/components/account-select.tsx` | 2026-12 |
| UI-022 | Movimientos y pagos comparten `DetailColumns` (7/13) y el panel `data-filters-panel` en tarjeta; en pagos el calendario vive dentro de esa tarjeta | Un solo patrón de dos columnas y de filtros para ambas pantallas, con el calendario integrado | `movements.tsx`, `payments.tsx` | 2026-12 |
| UI-023 | Los calendarios embebidos usan `CalendarPanel` (superficie hundida y padding común), sin borde, sin cabecera propia y con la misma densidad | Evitar que movimientos y pagos muestren el mismo calendario con padding, altura de celda y encabezados distintos | `packages/ui/src/calendar.tsx`, `movements.tsx`, `payments.tsx`, `movement-detail.tsx` | 2026-12 |
| UI-024 | Las superficies hundidas no llevan borde: el contraste de `surface/sunken` las delimita | Evitar dobles contornos y unificar el aspecto del hundido | `Card` variante `sunken`, `CalendarPanel` | 2026-12 |
| UI-025 | Modales: cierre único con ✕ de 44 px, alto adaptable hasta 90dvh y selectores anclados dentro de modales | Evitar capas apiladas y botones de cierre duplicados | `Modal`, `AnchoredSelectProvider`, `DateField`, `SelectField` | 2026-12 |
| UI-026 | Avisos: la bandeja se limpia con un botón de cabecera y la limpieza persiste; el disco del icono usa el fondo hundido | Coherencia con el panel y control explícito de la bandeja | `useClearNotifications`, `dismissedNotificationIds`, `bg-surface-sunken` | 2026-12 |
| UI-027 | Todas las pantallas comparten la separación cabecera-contenido del Resumen y los carruseles de escritorio paginan con el gesto horizontal del trackpad, una página por gesto aunque el impulso siga llegando | Consistencia del shell y scroll vertical natural de la página | `app-shell.tsx`, `useCarousel`, `wheelDelta` | 2026-12 |
| UI-028 | El panel de pagos anima el cambio entre calendario y lista con una transición de altura; con `prefers-reduced-motion` la transición desaparece | Evitar saltos bruscos en el detalle y respetar la preferencia de movimiento | `useAnimatedHeight`, `payment-calendar.tsx` | 2026-12 |
| UI-029 | El widget de balance muestra tres movimientos y alterna el saldo estimado entre total, cambio previsto, media diaria y variación con un control «Cambiar»; la vista de balance cierra con el resumen de ingresos, gastos y neto del mes para ocupar el alto de la tarjeta | Presentar el mismo dato del mes sin añadir otra tarjeta ni dejar hueco vacío | `balance-movements-widget.tsx` (`BALANCE_MOVEMENT_LIMIT`) | 2026-12 |
| UI-030 | «Próximos pagos» muestra cuatro pagos por página en escritorio y pagina todos los activos, sin tope total | Que ningún pago quede fuera del resumen | `UpcomingInstallments` (`DASHBOARD_DESKTOP_PAGE_SIZE`) | 2026-12 |
| UI-031 | Contactos en un modal con dos apartados —«Tu invitación» y «Añadir contacto»—, QR y código numérico de 8 dígitos | Un único flujo para Grupos y Ajustes, invitar y añadir sin mezclar acciones y código fácil de dictar | `contacts-dialog.tsx` (`SlidingTabs`) | 2026-12 |
| UI-032 | El alta de movimiento elige entre individual y grupal; el gasto grupal se registra en modal | Un único punto de entrada y la página del grupo queda informativa | `movement-composer.tsx`, `group-expense-dialog.tsx`, `group-detail.tsx` | 2026-12 |
| UI-033 | ~~La lista y el detalle de grupos muestran la posición personal con un punto de estado; el detalle se divide en Resumen/Gastos/Miembros con un selector de pestañas de fondo propio y borde, y la gestión de miembros vive en un modal~~ Sustituida por UI-043: el detalle tiene dos pestañas (Resumen y Gastos) y la gestión de miembros vive en la tarjeta de actividad del rail | Saber de un vistazo si te deben o debes, reducir la densidad del detalle y separar la información de la administración | `groups.tsx`, `group-detail.tsx`, `group-settlement.tsx`, `group-members-dialog.tsx`, `group-position.ts`, `SlidingTabs` | 2026-12 |
| UI-034 | El dashboard incorpora un widget de grupos junto a estadísticas: resumen de lo que debes y te deben por divisa, avatares de los miembros y hasta tres grupos pendientes ordenados por urgencia, con posición personal, contraparte, importe y «Ver todos» | Llevar las liquidaciones al resumen sin abrir la pestaña de Grupos ni agregar importes de divisas distintas | `groups-widget.tsx`, `useGroupsOverview`, `group-position.ts` | 2026-12 |
| UI-035 | Las modales animan los cambios de alto con una altura explícita mientras están abiertas; `prefers-reduced-motion` desactiva la animación | Evitar saltos al cambiar de pestaña o mostrar errores sin romper el comportamiento de las hojas | `Modal`, `modal-height.ts`, `duration-base` | 2026-12 |
| UI-037 | «Próximos pagos» usa una fila de agenda con ficha de fecha (día y mes) a la izquierda, concepto e importe de la próxima cuota y, debajo, el estado. Los planes muestran `ProgressInline` con «x de y»; las recurrencias, una cápsula de cadencia con `IconRepeat`. El enlace cubre la fila y el control de progreso vive fuera de él. El contador de activos se oculta en móvil | Igualar el ritmo de la lista con la fecha como ancla, sin perder la barra ni el control de detalle, y evitar que la cabecera se parta en pantallas estrechas | `upcoming-installments.tsx`, `ProgressInline`, `IconRepeat` | 2026-12 |
| UI-038 | La lista de `/pagos` reutiliza `DateTile`, `ProgressInline` y la cápsula de cadencia de «Próximos pagos»: ficha de fecha, concepto con las etiquetas de estado, la barra de la cuota o la cápsula —de cadencia en gastos y «Ingreso» en tono positivo en ingresos—, la categoría de la recurrencia separada de la cuenta por una regla vertical, y el importe a la derecha; la ficha pasa a `surface-raised` al hacer hover | Una sola gramática de fila entre el resumen y la lista de pagos, sin perder de vista qué pago es recurrente, cuál a plazos y cuál un cobro | `payment-list.tsx`, `payments.ts`, `DateTile`, `ProgressInline` | 2026-12 |
| UI-039 | Los días con marcador del calendario llevan un borde de 1 px en el tono fuerte de su estado sobre el fondo suave | En claro, el ámbar y el rosa suaves se confundían con la superficie hundida; el borde distingue las fechas sin cargar el mes | `calendar.tsx` (`badgeBorder`) | 2026-12 |
| UI-040 | Pagos comparte un marco persistente (`app/(app)/pagos/layout.tsx`): el selector de vistas vive centrado en la cabecera de escritorio a partir de `xl` (por debajo, bajo el título) y la cabecera no se remonta al cambiar de pestaña; la píldora se desliza y el contenido entra desde el lado de la vista destino, con `prefers-reduced-motion` desactivado | Que cambiar de vista no se sienta como una recarga de ruta, separar el selector de las acciones globales del shell y evitar que choque con la búsqueda en pantallas medianas | `pagos-layout.tsx`, `pagos-page-shell.tsx`, `pagos-tabs.tsx`, `desktop-header.tsx`, `pagos-view-next/prev` | 2026-12 |
| UI-041 | La lista del plan agrupa las partidas por día con una cabecera de recuento y neto por divisa, como las secciones de mes de Pagos; la fila deja de repetir la fecha | Leer el mes por jornadas y mantener una sola gramática de sección entre Pagos y Planificación | `planner.tsx`, `plannerTotals` | 2026-12 |
| UI-036 | En móvil, Pagos abre una cabecera compacta cuando el calendario grande sale por arriba: mes visible, total del mes con ticker y carril semanal. El día activo es el primer pago visible; solo los días con pagos son seleccionables y saltan a su primera fila. El resaltado se desliza entre días y la semana entra según la dirección del scroll, con `prefers-reduced-motion` desactivado | Mantener el contexto del mes sin tapar la lista y convertir el calendario en navegador coherente con el scroll | `payments.tsx`, `payments-week-strip.tsx`, `use-payments-scroll.ts`, `payment-list.tsx` | 2026-12 |
| UI-040 | La identidad en grupos es explícita: el creador se marca como «Tú» con `Member.isSelf`, la primera fila del alta no se puede quitar y los contactos guardados se añaden como miembros desde el alta y desde «Miembros y roles». Los nombres del perfil y de los contactos son de solo lectura; solo se editan los manuales. Todas las vistas resuelven primero por la marca y caen al nombre para los grupos anteriores | Que un grupo nuevo reconozca a su creador sin depender de escribir el nombre exacto, reutilizar la libreta sin compartir grupos y evitar renombrar identidades que no se gestionan en el grupo | `group-form.tsx`, `group-members-dialog.tsx`, `resolveCurrentMember`, `Member.isSelf` | 2026-12 |
| UI-041 | El widget de grupos del resumen pasa a tarjetas blancas por grupo dentro de un bloque hundido, separadas por aire y sin divisorias: nombre, miembros, avatares y dos cajas tintadas de importe —«Debes» en tono de aviso y «Te deben» en positivo—, ~~con «—» en el sentido sin deuda~~ y la contraparte debajo. El total global vive en dos cajas con fondo de color —«Debes en total» y «Te deben en total»—, sin línea divisoria bajo la cabecera, para distinguirlo de las cajas de cada grupo. Muestra una tarjeta por página, con los puntos al pie sobre el padding inferior para no alterar el alto, sin puntos si solo hay un grupo, mantiene el orden por urgencia, el límite de tres y oculta los saldados | Responder de un vistazo cuánto debes y cuánto te deben en cada grupo, separando el total del detalle sin añadir otra tarjeta ni líneas y encajando el alto con Estadísticas sin que cambie al paginar | `groups-widget.tsx` | 2026-12 |
| UI-042 | Las filas de «Mayores gastos» suben de 54 a 58 px y el widget de Grupos ajusta su padding interior para que los dos paneles de la última fila del resumen terminen a una altura similar. Los puntos de paginación viven al pie, dentro del padding, sin sumar altura | Alinear los paneles de la fila inferior sin cambiar su contenido ni añadir contenedores | `size/row-relaxed`, `TOP_EXPENSE_ROW_HEIGHT`, `groups-widget.tsx` | 2026-12 |
| UI-043 | La página de Grupos y el detalle comparten la gramática del widget: balance global por divisa en cajas hundidas y una tarjeta blanca por grupo sobre su bloque hundido, con avatares, dos cajas tintadas —«Debes» en aviso y «Te deben» en positivo—, ~~«—» en el sentido sin deuda y la contraparte debajo; los saldados sustituyen las cajas por una fila positiva «Saldado»~~ y la contraparte debajo. El detalle usa una columna lateral clara, con la misma anchura 7/13 que la columna de los calendarios, con la posición —importe neto, avatares, contraparte, las dos cajas y «Registrar gasto»— y una tarjeta de actividad con total gastado, gastos y media por gasto sobre los accesos «Gestionar miembros» y «Añadir miembro»; el contenido avanza a la derecha con dos pestañas —Resumen y Gastos— y cada bloque —liquidación, historial y últimos gastos— va en su propia caja blanca con filas planas separadas por finas líneas, sin paneles ni tarjetas anidadas. «Gestionar miembros» abre el diálogo de roles, cuentas e ingresos; «Añadir miembro» abre un diálogo con el QR propio y la libreta de contactos guardados | Que la lista y el detalle se lean como el mismo sistema que el resumen, con la deuda y las dos direcciones visibles de un vistazo, la actividad y la gestión de miembros al alcance y sin volver a la tarjeta plana con un punto de estado | `groups.tsx`, `group-detail.tsx`, `group-detail-position-card.tsx`, `group-activity-card.tsx`, `group-summary.tsx`, `group-settlement.tsx`, `group-expense-list.tsx`, `group-members-dialog.tsx`, `group-add-member-dialog.tsx`, `contact-invite-panel.tsx` | 2026-12 |
| UI-044 | Las cajas «Debes» y «Te deben» muestran siempre su importe, con 0 € atenuado sobre fondo hundido en el sentido sin deuda, en vez de «—»; los grupos saldados conservan las dos cajas a cero y cierran con una línea positiva «Saldado». Sin perfil reconocido no se pintan cajas y manda «Pendiente de liquidar» con el total. Las cabeceras de «Liquidación», «Historial de transferencias», «Últimos gastos» y «Gastos del grupo» pierden la línea divisoria con el contenido, como el resto de tarjetas de la app | Unificar la lectura de la deuda con el resto de la app: cero visible, estado saldado reconocible por la línea y misma estructura de tarjeta con y sin deuda, sin guiones ni cabeceras separadas | `group-summary.tsx`, `group-detail-position-card.tsx`, `group-detail.tsx`, `group-settlement.tsx`, `groups.tsx` | 2026-12 |
| UI-045 | El widget de grupos del resumen mantiene el mismo alto haya o no liquidaciones: muestra siempre los totales «Debes en total» y «Te deben en total» —a cero cuando todo está saldado— y hasta tres grupos, con los pendientes primero y los saldados al final en lugar de ocultarlos. Con todo al día la cabecera cambia el contador por la insignia positiva «Al día» | Evitar que el panel encoja y desaparezca el contenido cuando no hay deuda, y seguir teniendo los grupos a mano desde el resumen | `groups-widget.tsx`, `group-summary.tsx` (`sumGroupTotals`, `GroupTotals`) | 2026-12 |
| UI-046 | El resumen del mes del widget de balance —«Ingresos del mes», «Gastos del mes» y «Neto del mes»— vive en una caja hundida con padding en lugar de una lista separada por una línea de la cifra principal | Dar peso de bloque a los tres totales y sustituir la línea divisoria por la misma superficie hundida que el resto de paneles | `balance-movements-widget.tsx` | 2026-12 |
| UI-047 | «Próximos pagos» del resumen añade un control compacto «Calendario»/«Lista» en el hueco del antiguo contador, con «Ver todos los pagos» a la derecha, que alterna la vista sin ocupar una fila propia; el icono cambia entre `IconCalendar` e `IconList` según la vista activa. El calendario ocupa la izquierda con el mes en rejilla `compact` y `fill` —estira las semanas al alto del contenedor— y el importe de cada pago pendiente o vencido, sin leyenda ni total al pie; a la derecha, un panel hundido también a todo el alto muestra el próximo pago con los dos siguientes o, al seleccionar un día, los pagos de ese día. Ambas vistas comparten el alto mínimo `min-h-installments-panel` para que la tarjeta no cambie al alternar. La navegación de mes no retrocede antes del mes actual (`Calendar.minMonth`) y el encabezado pierde también el enlace «Planificar», que sigue en Pagos | Llevar el calendario al widget sin perder la lista ni el detalle de lo próximo, con un cambio de vista ligero que se reconoce por su icono, sin saltos de alto ni ruido de leyendas o contadores | `upcoming-installments.tsx`, `upcoming-calendar.tsx`, `dashboard.tsx`, `lib/upcoming.ts`, `Calendar` (`minMonth`, `compact`, `fill`), `IconList`, `size/installments-panel` | 2026-12 |
| UI-048 | Para igualar el peso de ambos tipos de pago, planes y recurrencias comparten la misma cápsula hundida neutra (`h-6`, `px-2`, `rounded-full`, mismo `gap` y cambio a `surface-raised` al hover): los planes llevan dentro la barra de progreso corta —`ProgressInline` variante `pill`— con la etiqueta «x de y»; las recurrencias, el icono de repetición y su frecuencia. La pista de la barra usa `border-strong`, en la cápsula y en el detalle del plan, para que se lea la parte no rellena. La barra conserva el color de estado (acento, peligro, positivo o apagado) | Que ninguna de las dos familias pese más que la otra, con la misma lectura de progreso en cápsulas y detalle, y que el hueco pendiente se distinga del fondo | `data-display.tsx` (`ProgressInstallments`, `ProgressInline` `pill`), `upcoming-installments.tsx`, `payment-list.tsx` | 2026-12 |

| UI-044 | Las subpáginas muestran una vuelta de 48 px: en móvil ocupa el hueco de la marca en la barra superior y en escritorio va delante del título de `DesktopHeader`. El logo solo aparece en las páginas principales y la vuelta enlaza a la ruta padre conocida, no al historial. Sin fondo ni borde en reposo, hover `surface-sunken`; no añade altura ni se oculta al hacer scroll. Al desplazar la página aparece una burbuja (`surface-raised/90`, `elevation-2` y desenfoque) sobre el mismo hueco, con el tratamiento de la píldora de buscar y avisos que sigue apareciendo al otro lado: el tamaño y la posición de la vuelta no cambian entre estados, solo el fondo | Volver sin desplazar el título ni añadir una fila, mantener el acceso visible en páginas largas, evitar que el chevron plano flote sobre el contenido al hacer scroll y que la burbuja dé un salto al aparecer, y no sacar de la app al abrir un enlace directo o recargar | `backTargetFor`, `BackLink` (`bubbled`), `MobileTopBar`, `DesktopHeader` | 2026-12 |
| UI-045 | La rejilla de días del calendario ocupa siempre el ancho disponible de su panel, sin tope ni márgenes artificiales, y las celdas de día son cuadradas: el calendario crece con la columna y mantiene la proporción 7 × 6 sin aplanarse. La cabecera sigue en 24 px | Evitar que el calendario se aplane en las columnas de escritorio y que quede pequeño y flotando en pantallas grandes, sin perder densidad ni el objetivo táctil | `packages/ui/src/calendar.tsx` | 2026-12 |

| UI-045 | En móvil, las acciones secundarias del hero de Movimientos («Importar movimientos» y «Exportar CSV») son `IconButton` compactos de 40 px con `appearance="surface"` (fondo y borde), alineados a la derecha del título y con el mismo tamaño que el control «Filtros», sin texto visible y con `aria-label` estable; en escritorio y tablet siguen como botones con texto junto al listado. Es una excepción consciente al mínimo táctil de 44 px de UI-014, justificada por la coherencia con el resto de controles de la pantalla | Devolver espacio vertical a la lista sin perder el comportamiento ni el objetivo táctil, y mantener los nombres accesibles que usan el composer y los E2E | `movements.tsx`, `IconButton`, `appearance="surface"` | 2026-12 |
| UI-045 | La cabecera fija de la variante sidebar es siempre transparente: sin fondo, desenfoque ni sombra. La separación la crea el contenido con `.content-fade-mask`: una `mask-image` que oculta lo que pasa bajo la cabecera y lo revela con un desvanecido de 16 px justo debajo de su borde inferior. Por eso el contenido arranca 16 px por debajo de la cabecera y nada queda atenuado en reposo. El título mantiene su sangrado con `content-offset`/`content-offset-expanded` y la sidebar sigue por encima | Quitar la banda, el desenfoque y la sombra; separar la cabecera con el propio contenido desvaneciéndose y no con una línea que cruce el hueco de la sidebar, donde no hay contenido que separar | `app-shell.tsx` (`contentScrolled`, `md:pt-22`, `lg:pt-18`), `desktop-header.tsx`, `globals.css` (`.content-fade-mask`), `size/header`, `size/content-offset`, `space-4` | 2026-12 |
| UI-046 | La cabecera móvil y la barra del header comparten un único centro vertical con sus controles. El logo usa el origen de escala `left` en móvil y en `HeaderNav` (la sidebar conserva `bottom-left`) y la píldora de scroll envuelve las acciones sin desplazarlas | Alinear la barra sin cambios ópticos ad hoc, mantener los objetivos táctiles y evitar saltos al pasar al estado desplazado | `mobile-top-bar.tsx`, `header-nav.tsx`, `nav-visuals.tsx` (`NavLogo`), `size/header` | 2026-12 |
| UI-047 | La gráfica «Saldo del mes» ajusta la escala vertical al rango real de la serie con aire arriba (8 %) y abajo (12 %), en lugar de anclar el cero o tocar los bordes, y dibuja cada día a su saldo real, con tramos rectos entre días y cada giro redondeado con el radio de `radius/sm`, para que todos los cambios de dirección —también el pico— tengan la misma curvatura; el trazo se calcula sobre la caja medida del bloque, con esquinas superiores redondeadas con `radius/lg` y base recta en el borde inferior, sin estirar el `viewBox` | Que la variación del mes se lea sin una línea plana ni transiciones cortadas contra el borde, y que el bloque se funda con la tarjeta que se apoya encima | `packages/ui/src/month-balance.tsx` (`ResizeObserver`, `--radius-lg`) | 2026-12 |
| UI-048 | La fila de chips de límites no envuelve: muestra tantas categorías como quepan en el ancho real medido de la fila, con etiquetas truncables, incluye siempre la enfocada y deja el chip «+N» fijo al final | Evitar que el panel crezca a una segunda línea sin perder el acceso a todos los límites y aprovechar el ancho disponible en cada pantalla | `packages/ui/src/budgets.tsx` (`BudgetStateChips`, `fitBudgetChips`) | 2026-12 |
| UI-047 | El tramo tablet (768–1023 px) usa la variante header del escritorio: `HeaderNav` con marca, los cuatro destinos, buscador, avisos y avatar, en flujo sobre el contenido. La sidebar y la cabecera fija de escritorio se reservan a `≥ 1024 px`; en tablet el título de la página vive en el contenido (`PageHeader`, visible hasta `lg`) y el `main` arranca 24 px bajo la barra, sin máscara | Mantener una única barra de navegación completa sin apretar la sidebar de 76 px ni el título fijo de escritorio | `app-shell.tsx`, `header-nav.tsx`, `page-header-responsive.tsx`, `PageHeader` (`hideTitleAtLg`), `TABLET_MEDIA_QUERY` | 2026-12 |
| UI-045 | Ajustes cierra con la tarjeta «Aplicación»: un único estado visible —prompt, iOS, instalada, nativa o sin instalación directa— con botón solo cuando el navegador puede atenderlo. El shell instalado usa `safe-top` en la cabecera móvil y conserva `safe-bottom` en la barra inferior y las hojas | Explicar la instalación sin botones muertos y no tapar la navegación con el notch ni la barra de gestos | `settings-install-card.tsx`, `hooks/screens/use-install-prompt.ts`, `globals.css` | 2026-12 |
| UI-054 | En móvil, las hojas ancladas al borde inferior se cierran arrastrando el asa o la cabecera hacia abajo. El asa tiene una zona de agarre de ancho completo y 20 px de alto; el panel sigue al puntero (`translateY`) y al soltar se cierra si el recorrido supera el 25 % de la altura o la velocidad descendente alcanza 0,5 px/ms; si no, vuelve con `duration-base`. Mientras se arrastra, el cuerpo y los controles de la cabecera ignoran el puntero para que no se queden en estado hover. El gesto no arranca desde controles de la cabecera, no se activa al arrastrar el cuerpo desplazable, no aplica a diálogos centrados ni a escritorio, y con `prefers-reduced-motion` cierra sin animación | Reproducir el cierre nativo de las hojas en la PWA sin romper el scroll del cuerpo ni los cierres existentes (✕, Escape y scrim) | `Modal`, `sheet-drag.ts`, `media.ts`, `duration-base` | 2026-12 |
| UI-055 | Los detalles de movimiento, recurrencia y pago a plazos comparten estructura: importe único en la cabecera, columna izquierda fija con el calendario y la acción Editar en su cabecera, y columna derecha con scroll propio. Dentro de la tarjeta, ancla en `accent/soft`, selector `DetailTabs` con Resumen, Historial y Ese día cuando aplica, identidad en bloques sin título ni tipo dentro de Resumen y filas planas para datos e historial. La fecha se edita desde la modal de edición; borrar, pausar/reanudar y finalizar viven en esa modal. En móvil las columnas se apilan y el scroll vuelve a la página. | Dejar siempre visible el importe y el calendario, reducir la duplicación de datos y acciones entre las tres pantallas, y que la fecha y las acciones de estado tengan un único sitio coherente | `movement-detail.tsx`, `recurrence-detail.tsx`, `installment-detail.tsx`, `payment-calendar.tsx`, `movement-dialog.tsx`, `recurrence-dialog.tsx`, `detail-tabs.tsx`, `detail-row.tsx`, `metric.tsx` | 2026-12 |

| UI-048 | En móvil, la card compacta de Movimientos no hereda la `mask-image` del contenedor de scroll y su contenido arranca bajo la píldora de buscar/avisos/avatar: el fondo sigue cubriendo la barra de estado y la zona de la píldora, pero la fecha, el importe, la cuenta y el buscador reservan el alto de la cabecera y no se solapan con los botones. Mientras la card está visible se desactiva también el desvanecido inferior; la barra flotante y el padding inferior cubren esa zona | Evitar que una capa fija se vea atenuada por la máscara del scroll y que los botones tapen los filtros, manteniendo la card full-width y el relevo al subir | `globals.css`, `movements.tsx`, `use-movements-scroll.ts` | 2026-12 |
| UI-049 | Las cabeceras compactas de Movimientos y Pagos comparten etiqueta, importe con «Filtros» alineado verticalmente a su derecha y carril semanal. Movimientos añade su selector de cuenta; ~~Pagos no muestra selector de cuenta para dejar el foco en el mes y el carril~~ (sustituido por UI-058: el selector de cuenta vive en la hoja «Filtros»). El buscador por concepto vive en la hoja «Filtros» de ambas. El carril de Pagos conserva sus puntos de estado y salto al pago; el de Movimientos marca la semana visible sin puntos. La búsqueda acota el listado y el compromiso, no el calendario | Unificar la lectura de ambas cabeceras tras el scroll y mantener el buscador dentro de la hoja de filtros | `globals.css`, `movements.tsx`, `payments.tsx`, `use-payments-screen.ts`, `payments.ts`, `payments-week-strip.tsx` | 2026-12 |
| UI-050 | En móvil, las cabeceras compactas muestran el título de la pantalla («Movimientos» o «Pagos») en la franja superior de la píldora de acciones, alineado con ella. Las cifras usan el ticker por dígito de Pagos también en Movimientos: el saldo del hero y el de la card compacta ruedan al cambiar de cuenta o de día | Dar contexto de pantalla en el header tras el scroll y que las cifras cambien con la misma transición en ambas pantallas | `movements.tsx`, `payments.tsx`, `data-display.tsx`, `ticker-number.tsx` | 2026-12 |
| UI-051 | En móvil, el `main` reserva al final del scroll el alto de la barra flotante más el salto del botón central y una separación (`size/mobile-nav-clearance`, 112 px) más el área segura inferior, así que el último bloque siempre queda por encima de la barra con aire. El marco del shell mide con `h-dvh` el alto visible del navegador en vez del `100vh`, que se extiende bajo la barra de herramientas | Poder leer entero el final de cualquier lista en el móvil, sin que la barra lo tape ni el `100vh` se coma la reserva | `app-shell.tsx` (`h-dvh`, `safe-bottom-content`), `globals.css`, `size/mobile-nav-clearance` | 2026-12 |
| UI-052 | En `/pagos`, la cuenta vive bajo el importe, alineada a la derecha: `BankIcon` de 16 px y el nombre en `text-ui-10` con truncado a 112 px. La línea bajo el concepto se reserva al tipo de pago, su cápsula de progreso y la categoría, así que el nombre de la cuenta nunca la trunca | Leer la cuenta y el importe como un mismo bloque a la derecha, sin quitarle sitio al progreso ni a la categoría en pantallas estrechas | `payment-list.tsx`, `BankIcon`, `lib/payments.ts` (`accountBankId`, `buildAccountBanks`) | 2026-12 |
| UI-053 | Los planes de plazos tienen categoría propia: campo `SelectField` junto al concepto en el alta y la edición, `Otros` por defecto, y columna `category` en `installment_plans` (migración aditiva). Las filas del panel de pagos muestran la categoría del plan como la de una recurrencia, y el movimiento que registra cada cuota la hereda en lugar de la etiqueta genérica «Plazos». Los planes anteriores sin categoría se leen como «Otros» | Que un plan se clasifique como cualquier otro gasto y que sus cuotas no caigan en una categoría técnica que nadie elige | `installment-plan-form.tsx`, `use-installment-plan-form`, `lib/installment-plan-form.ts`, `packages/domain/src/services.ts`, `packages/data/src/sync/mapping.ts`, `supabase/migrations/20261214120000_installment_plan_category.sql`, `seed.ts` | 2026-12 |
| UI-055 | En móvil, la cabecera compacta de Movimientos arranca justo bajo la fila del título y la píldora de acciones —sin la franja vacía que reservaba la altura de la cabecera de escritorio— y muestra la fecha completa del día visible (día de la semana, día, mes y año); el importe con «Filtros» y el carril semanal conservan su tamaño y su orden. El selector de cuenta deja de mostrarse en el saldo y en la cabecera compacta móviles y pasa a la hoja «Filtros» como campo; el saldo móvil recupera «Saldo Actual» con la fecha completa. La cabecera compacta de Pagos comparte el mismo recorte superior | Devolver espacio vertical a la lista sin quitar información ni cambiar el tamaño de controles y tipografía, y tener todos los filtros de móvil en la misma hoja | `movements.tsx`, `payments.tsx` | 2026-12 |
| UI-056 | La tarjeta del hero del resumen se titula «Pagos» en lugar de «Próximos pagos» | Título más corto y coherente con la sección Pagos a la que enlaza | `dashboard.tsx` | 2026-12 |
| UI-057 | La cabecera móvil sigue siendo transparente y superpuesta, pero crece a 72 px dentro de una fila interior bajo el área segura superior: el `safe-top` va en el padding del header y la píldora de acciones comparte la misma altura de 72 px, de modo que marca y acciones mantienen el centro vertical también con notch. Las cabeceras compactas de Movimientos y Pagos reservan esa misma franja de 72 px | Dar más aire a la barra respecto al borde superior sin cambiar el fondo transparente ni el desvanecido del contenido | `mobile-top-bar.tsx`, `movements.tsx`, `payments.tsx` | 2026-12 |
| UI-058 | En móvil, la cabecera compacta de Pagos muestra la fecha completa del día visible (día de la semana, día, mes y año), igual que Movimientos, y el filtro de cuenta vive en la hoja «Filtros» como campo; la página filtra recurrencias, planes, calendario y compromiso mensual por la cuenta elegida y el hero indica «Compromiso mensual de <cuenta>». En escritorio y tablet el selector ocupa el hero, bajo «Compromiso mensual», fuera del panel de filtros y calendario | Unificar la lectura de Pagos con Movimientos y poder acotar los pagos por cuenta desde el mismo filtro | `payments.tsx`, `use-payments-screen.ts`, `lib/format.ts` | 2026-12 |
| UI-059 | La pantalla de carga a pantalla completa se fija al viewport y bloquea el scroll del documento en ambos puntos de montaje. En pantallas estrechas o táctiles los campos de texto usan `size/control-text-min` (16 px) mediante `text-control-touch` para evitar el zoom automático al enfocar, sin bloquear el zoom del usuario. `ViewportSync` publica el viewport visual en variables CSS y `Modal`/`BottomSheet` anclan su overlay al viewport visible sin reducir el alto del panel: al abrirse el teclado la modal mantiene su tamaño y el cuerpo se desplaza para dejar visible el campo enfocado, con `interactive-widget=resizes-content` como complemento | Evitar scroll en la carga y que el foco del teclado quede perdido o ampliado en iOS/Android, sin encoger la modal | `LoadingScreen`, `ViewportSync`, `globals.css`, `layout.tsx`, `Modal`, `viewport-keyboard.ts`, `fields.tsx`, `size/control-text-min` | 2026-12 |
| UI-060 | En los calendarios, los días del rango se dibujan sin separación horizontal entre columnas para que la banda sea continua, y cada fila redondea sus cortes de semana —domingo a la derecha y lunes a la izquierda— también en rangos de más de dos semanas; las celdas de día son cuadradas con esquinas redondeadas incluso en el modo `fill`; las iniciales de la semana (L M X J V S D) usan `text-text-secondary`. El tooltip del gráfico «Saldo del mes» muestra la fecha completa («Jueves, 26 de noviembre de 2026»), no la forma abreviada | Leer el rango como una sola banda con los cortes de semana redondeados de forma coherente, mantener la proporción cuadrada en todos los calendarios y mostrar la fecha sin recortes en el detalle del gráfico | `packages/ui/src/calendar.tsx`, `packages/ui/src/month-balance.tsx`, `apps/web/src/lib/dashboard.ts`, `apps/web/src/lib/account-detail.ts` | 2026-12 |
| UI-061 | El grupo abre tras crearlo un paso «Selecciona los ingresos». Cada miembro tiene un bloque con avatar, nombre, cuenta e ingreso mensual resultante. Solo la persona del perfil (`resolveCurrentMember`) puede editar sus propios ingresos: si tiene cuenta de Akari, ve las recurrencias de ingreso como filas de `Checkbox` con concepto e importe resaltadas al marcar; si no tiene cuenta, ve un campo «Valor manual». El resto de miembros se muestra en solo lectura, sin casillas ni campos, y al guardar solo se actualiza el ingreso propio; el valor manual de un miembro sin cuenta puede añadirse desde el alta o «Miembros y roles». El mismo paso se reabre desde «Editar ingresos» en el detalle del grupo. El alta y «Miembros y roles» no muestran casillas. El reparto según ingresos usa el ingreso del mes de la fecha de cada gasto, las recurrencias guardan un histórico con mes de vigencia y los gastos ya guardados conservan sus partes | Separar la selección de ingresos del alta y de la gestión de miembros, permitir que cada persona gestione solo sus propios ingresos y que un grupo de varios meses use el ingreso vigente en cada mes sin recalcular gastos pasados | `GroupIncomeStep`, `GroupIncomeDialog`, `GroupDialog`, `group-detail.tsx`, `group-activity-card.tsx`, `use-group-income-form.ts`, `use-group-expense-form.ts`, `group.ts`, `services.ts`, `mapping.ts`, `20261216120000_recurrence_rate_history.sql` | 2026-12 |
| UI-064 | La tarjeta «Perfil» de Ajustes se rediseña como tarjeta de identidad en vertical: avatar sobre círculo hundido, nombre en `text-ui-22-bold`, badge de estado de cuenta/sincronización con detalle corto de cambios pendientes o última sync, acción de sesión y «Editar» con icono de lápiz en la cabecera, QR centrado con `ContactQrPreview` en bandeja hundida con borde, marco de papel elevado y hover en acento, y datos de divisa principal, día de ingreso principal y correo cuando hay cuenta conectada. Al pulsar el QR se abre el modal «Tu invitación» con el `ContactInvitePanel` ya usado en Contactos y «Añadir miembro» (QR grande, código de 8 dígitos y «Copiar código»). Comparte nombre visible y código estable a través de `useContactInvite`, que deduplica la generación con una sola promesa por repositorios. El nombre se sigue editando con «Editar» y el QR se actualiza al guardar sin regenerar el código | Tener la invitación y el estado de la cuenta a mano sin recargar la tarjeta ni duplicar estado o códigos, reutilizando el detalle existente y retirando el pie informativo y los bloques densos | `settings-identity-card.tsx`, `contact-invite-panel.tsx` (`ContactQrPreview`), `settings.tsx`, `use-contact-invite.ts`, `use-settings-screen.ts`, `use-contacts-manager.ts`, `cloud-status.ts` | 2026-12 |
| UI-065 | En los calendarios de pagos, la etiqueta visual de cada día compacta y redondea el importe desde mil unidades con notación `k`/`M`/`B` (`1,2k €`, `12k €`, `1,2M €`; sin divisa en el calendario compacto del resumen), mantiene la abreviatura actual por debajo de mil y conserva el importe exacto en la etiqueta accesible, el tooltip y el resumen del día. La etiqueta del día queda acotada al ancho de la celda con truncado | Evitar que los importes grandes sobresalgan del cuadrado o se corten de forma ilegible sin perder el valor exacto ni la divisa, con una única regla para todos los calendarios y divisas | `lib/payment-calendar.ts` (`compactCalendarAmount`, `paymentDayBadges`), `payment-calendar.tsx`, `upcoming-calendar.tsx`, `packages/ui/src/calendar.tsx` | 2026-12 |
| UI-066 | En escritorio, Ajustes usa la rejilla `DetailColumns` 7/13 con la tarjeta «Perfil» —incluido su QR— fija en la columna izquierda y todos los demás apartados apilados en una sola columna derecha con scroll propio (`overflow-y-auto`), sin que el scroll mueva el perfil. La tarjeta de perfil se compone en vertical para encajar en la columna lateral; en móvil ambas columnas se apilan y scrollea la página | Mantener la identidad y el QR siempre a la vista mientras se recorren los ajustes, con la misma gramática de columnas que Pagos, el detalle de cuenta y los detalles de pagos | `settings.tsx`, `settings-identity-card.tsx`, `DetailColumns` | 2026-12 |

Las decisiones obsoletas se marcan como ~~obsoleta~~ pero no se borran.

---

## 6. Patrones de pantalla y plantillas

- **Dashboard** (`apps/web/src/components/pages/dashboard.tsx`): hero sin contenedor, saldo diario del mes, gráfica de saldo, widget de balance/movimientos, panel «Pagos» (planes y recurrencias en filas de agenda), widget de grupos en mini-tarjetas con «Debes» y «Te deben» por grupo y panel de estadísticas.
- **Detalle de cuenta** (`account-detail.tsx`): panel con selector de cuentas, balance del mes, plazos y recurrentes.
- **Detalle de movimiento, recurrencia y pago a plazos** (`movement-detail.tsx`, `recurrence-detail.tsx`, `installment-detail.tsx`): importe único en la cabecera, columna izquierda fija con el calendario y Editar en su cabecera, y columna derecha con scroll propio. La tarjeta abre con un ancla en `accent/soft`; debajo, `DetailTabs` con Resumen, Historial y Ese día cuando hay otros movimientos o pagos. La identidad va en bloques dentro de Resumen (cuenta con `BankIcon`, fecha/categoría/frecuencia), las métricas en `Metric`, los datos e historial en `DetailRow` y el reparto del mes en barras por categoría. Editar abre la modal y concentra la fecha, el borrado, la pausa/reanudación y la finalización; «Cambiar fecha» y la confirmación de borrado en página desaparecen. En móvil las columnas se apilan y la identidad pasa a dos columnas.
- **Movimientos** (`movements.tsx`): barra de filtros en tarjeta con calendario hundido, tabla y alta en modal; en móvil el hero muestra el título y, a su derecha, «Importar» y «Exportar» como `IconButton` compactos solo-icono de 40 px con fondo y borde secundarios, del mismo tamaño que «Filtros»; el saldo muestra «Saldo Actual» o «Saldo Actual de <cuenta>» con la fecha completa; los filtros se apilan a ancho completo en la hoja inferior, con el buscador arriba y el selector de cuenta como campo; al hacer scroll, la card compacta de saldo queda fuera de la máscara del contenedor, arranca justo bajo la franja del título «Movimientos» y la píldora de acciones, muestra la fecha completa del día visible, comparte con Pagos la etiqueta, el importe con «Filtros» a la derecha y el carril semanal, y deja el selector de cuenta y el buscador en la hoja de filtros; las cifras del saldo (hero y compacta) usan el ticker de Pagos; mismas columnas que pagos.
- **Pagos** (`payments.tsx`): panel en tarjeta con tipo, altas y calendario hundido, y listas por mes. En móvil, al salir el calendario por arriba, aparece una cabecera compacta que arranca justo bajo la franja del título «Pagos» en la píldora, con la fecha completa del día visible, el total con «Filtros» a la derecha y el carril semanal sincronizado con el primer pago visible; no muestra selector de cuenta en la cabecera. El carril lleva al primer pago del día, el total rueda por dígito y el buscador por concepto, el tipo de pago y el selector de cuenta como campo viven en la hoja de filtros; en escritorio y tablet el selector de cuenta ocupa el hero, bajo «Compromiso mensual», fuera del panel de filtros y calendario, y sustituye a la mención de la cuenta en esa línea. Cada fila lleva la cuenta bajo el importe —distintivo del banco y nombre— y la línea del tipo se queda con el progreso y la categoría, que en los planes es la suya propia (UI-052, UI-053, UI-058).
- **Grupos** (`groups.tsx`, `group-detail.tsx`): la lista antepone un panel de balance por divisa y muestra cada grupo como tarjeta blanca sobre un bloque hundido, con avatares, «Debes» y «Te deben» y la contraparte; los saldados conservan las dos cajas a cero y cierran con una línea positiva «Saldado». «Contactos» queda como acción secundaria. El creador se marca como «Tú» (`Member.isSelf`) y la identidad se resuelve por esa marca antes que por nombre. El detalle usa una columna lateral clara con la posición —importe neto, avatares, contraparte, direcciones y «Registrar gasto»— y una tarjeta de actividad con los accesos «Gestionar miembros» y «Añadir miembro»; a la derecha viven las `SlidingTabs`: **Resumen** (liquidación con las transferencias propias primero, historial y últimos gastos, cada bloque en su caja) y **Gastos** (lista completa en una caja). `GroupMembersDialog` gestiona roles, cuentas y el ingreso manual externo y `GroupAddMemberDialog` abre el QR propio y la libreta de contactos. Tras crear el grupo se abre el paso «Selecciona los ingresos» (`GroupIncomeStep`) y desde el detalle se reabre con «Editar ingresos» (`GroupIncomeDialog`): un bloque por miembro con su ingreso mensual resultante; solo la persona del perfil edita sus propios ingresos con casillas de su cuenta o valor manual si no tiene cuenta, y el resto se muestra en solo lectura. El reparto según ingresos toma el ingreso del mes de la fecha del gasto (UI-061).
- **Contactos** (`contacts-dialog.tsx`): QR y código propio, alta por código o cámara, lista de pendientes; el QR de la tarjeta «Perfil» de Ajustes abre el mismo detalle de invitación.
- **Onboarding** (`onboarding.tsx`): flujo guiado, sin contraseña.
- **Ajustes** (`settings.tsx`): en escritorio se organiza en dos columnas con `DetailColumns`: la tarjeta «Perfil» —identidad, estado de cuenta/sync, divisa principal, ingreso principal, correo (si hay cuenta) y QR de contacto que abre el modal «Tu invitación»— queda fija a la izquierda. La columna derecha con scroll propio apila los apartados en este orden: **Apariencia**, **Pagos**, **Contactos**, **Privacidad**, **Almacenamiento**, **Datos y copia** y **Aplicación**. En móvil se apilan y scrollea la página.
- **Calendario de pagos** (`payment-calendar.tsx`, `upcoming-calendar.tsx`): las celdas compactan y redondean los importes desde mil unidades (`1,2k`, `12k`, `1,2M`) y contienen la etiqueta en el cuadrado; el valor exacto sigue en la etiqueta accesible, el tooltip y el resumen del día.
- Shell (`app-shell.tsx`, `sidebar-nav.tsx`, `desktop-header.tsx`, `mobile-top-bar.tsx`, `header-nav.tsx`): navegación principal de escritorio, header alternativo y de tablet, responsive 1024/768, cabecera de escritorio transparente con el contenido desvaneciéndose bajo ella, cabecera móvil transparente de 72 px con el área segura aplicada al padding y marca y acciones en el mismo centro vertical, atajos ⌘K/Ctrl+K y Escape.

---

## 7. Estados, accesibilidad y movimiento

- **Estados de carga**: `Skeleton` + `LoadingScreen` (marca) para carga inicial.
- **Estados vacíos**: `StatePage` con `layout="panel"` en listas y detalle.
- **Estados de error**: `Banner` inline o `StatePage` según alcance.
- **Accesibilidad**: foco visible, `aria-*`, objetivo táctil ≥44 px, alternativas textuales para iconos, navegación por teclado en selectores y calendario, anuncio a lectores de pantalla.
- **Áreas seguras**: en la app instalada, `safe-top` protege la cabecera móvil y `safe-bottom` la barra inferior y las hojas; el layout declara `viewport-fit=cover`. El `main` reserva al final el alto de la barra más su separación (`size/mobile-nav-clearance`) y el área segura inferior, y el marco mide `h-dvh`.
- **Movimiento**: opacidad y transformaciones; el alto de las modales es la excepción medida; duraciones tokenizadas; `prefers-reduced-motion` → duración cero con cambio perceptible.

---

## 8. Anti-patrones y prohibiciones

- Valores literales de color/espaciado/radio/sombra/tamaño en componentes o pantallas.
- Redibujar un primitivo dentro de un compuesto/patrón/plantilla.
- Duplicar funcionalidad con nombre distinto.
- Sobrescribir tokens desde una pantalla.
- Usar desplegable o selector de fecha nativo.
- Componentes sin nivel asignado en el catálogo.
- Modificar `docs/diseno/`, `design/` u `openspec/specs/diseno/*` en el flujo de changes (referencia histórica).

---

## 9. Checklist para nueva UI

Antes de mergear un cambio que toque UI:

- [ ] ¿Los colores/espaciados/radios/sombras/tamaños provienen de tokens?
- [ ] ¿Usaste utilidades semánticas (`h-header`, `w-sidebar-collapsed`, `h-avatar-xs`, `h-control-xs`, `h-hairline`, `h-row-relaxed`, `min-h-top-expense-min`, `tracking-overline`, `xs:`/`xxs:`, `text-ui-*`, `text-brand-logo-*`) en lugar de `-[Npx]`?
- [ ] ¿Pasa `test/packages/tokens/src/no-arbitrary.test.ts` sin nuevas excepciones, o están justificadas en `ALLOWLIST`?
- [ ] ¿El componente tiene nivel asignado y está en el catálogo (sección 4)?
- [ ] ¿Se compone a partir de niveles iguales o inferiores sin redibujar primitivos?
- [ ] ¿Los importes usan `Amount`/`Numeric/*` con cifras tabulares?
- [ ] ¿Los selectores usan panel propio y los campos de fecha calendario propio?
- [ ] ¿Los filtros de vista usan `SlidingTabs` como único control segmentado?
- [ ] ¿Los overlays usan `Modal`/`BottomSheet` con scrim y bloqueo de scroll?
- [ ] ¿Los estados vacíos usan `StatePage`?
- [ ] ¿La accesibilidad cumple foco visible, 44 px, `aria-*`?
- [ ] ¿La UI instalada respeta `safe-top`/`safe-bottom`?
- [ ] ¿El movimiento respeta `prefers-reduced-motion`?
- [ ] ¿Se actualizó este documento si cambió un token, componente o decisión?

---

## 10. Mantenimiento y sincronización

- Este archivo se actualiza en el mismo cambio que introduce o modifica un token, componente o decisión.
- Los cambios de UI deben referenciar este documento y pasar el checklist de la sección 9.
- `test/packages/ui/catalog.test.ts` falla si un componente exportado de `packages/ui` no aparece documentado aquí.
- `test/packages/tokens/src/no-arbitrary.test.ts` falla si aparece un `-[Npx]`, `#hex` o `rgb()` no justificado; la allowlist vive en ese mismo test con su motivo.
- Las divergencias respecto al diseño histórico se registran en `docs/desarrollo/desviaciones.md`.
- El mapa pantalla → código vive en `docs/desarrollo/mapa-diseno-codigo.md`.
- Revisión periódica: auditar de nuevo cuando se añadan ≥5 componentes nuevos o cambie el design system.
