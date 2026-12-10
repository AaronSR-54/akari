# Mapa diseño → código

Este documento relaciona el diseño aprobado, las specs `producto/*` y la implementación web. Es la referencia para saber qué está construido, qué es una adaptación y qué queda para fases posteriores.

## 1. Pantallas

| Código | Pantalla de diseño | Ruta / implementación | Estado |
| --- | --- | --- | --- |
| `M01` | Bienvenida | `/onboarding` | Implementada (sin contraseña) |
| `M02` | Protección / contraseña | — | Cifrado con clave de dispositivo, sin contraseña local |
| `M03` | Desbloqueo | — | Diferida con el cifrado |
| `M04` | Sincronización | `/onboarding` (nota informativa) | Diferida: sin nube |
| `M05` | Resumen | `/` (`DashboardScreen`) | Implementada |
| `M06` | Alta de cuenta | Modal `AccountDialog` desde el resumen y el selector; edición en `/cuentas/[id]/editar` | Implementada (alta en modal) |
| `M07` | Detalle de cuenta | `/cuentas/[id]` | Implementada (panel con selector de cuentas) |
| `M08` | Movimientos | `/movimientos` con alta en modal y detalle/edición del movimiento | Implementada (filtros en tarjeta y columnas de pagos) |
| `M09` | Nuevo movimiento | Modal global del shell (resumen, movimientos, cuentas y barra móvil) | Implementada (elección individual/grupal en modal) |
| `M10` | Plazos | Sección «Próximas cuotas» en `/cuentas/[id]` | Implementada (consulta y enlace al detalle del plan) |
| `M11` | Gasto grupal | Modal `GroupExpenseDialog` desde «Registrar gasto» en `/grupos/[id]` y desde el alta general | Implementada (modal con selector de grupo) |
| `M12` | Liquidación | Sección «Liquidación» en `/grupos/[id]` | Implementada (tarjeta de posición con «Debes»/«Te deben», importe tintado y transferencias con avatar) |
| `M13` | Mayores gastos | Ranking del panel de estadísticas en `/` | Implementada |
| `M14` | Cuenta conjunta / miembros | Miembros y roles locales en `/grupos/[id]` | Parcial: sin invitaciones remotas |
| `M15` | Avisos | Banner de próximo pago en `/` | Parcial: sin notificaciones del sistema |
| `M16` | Widget nativo | — | Diferida a la app móvil |
| `M17` | Ajustes | `/ajustes` | Implementada (sin sync) |
| `M20` | Contactos | Modal `ContactsDialog` desde Grupos y Ajustes, con apartados «Tu invitación» y «Añadir contacto» | Implementada (local, sin sync real) |
| `M18` | Movimientos vacío | `StatePage` con `layout="panel"` en las pantallas de lista y detalle; referencia en `/movimientos` | Implementada (panel global) |
| `M19` | Sin conexión | Local-first; estado disponible en `StatePage` | Parcial: sin cola de sincronización |
| `W01` | Resumen multi-cuenta | `/` | Implementada (saldo y evolución del saldo del mes sin caja, widget único de balance/movimientos, próximos pagos en filas de agenda en el hero, panel de cuentas en carrusel, widget de grupos y panel de estadísticas; sin gráfico semanal) |
| `W02` | Detalle de cuenta | `/cuentas/[id]` | Implementada (panel con selector, balance del mes y altas de plazos y recurrentes) |
| `W03` | Movimientos (tabla) | `/movimientos` | Implementada (filtros en tarjeta, tabla y mismas columnas que pagos) |
| `W04` | Gasto grupal (web) | `/grupos/[id]` | Implementada (formulario reagrupado + liquidación) |
| `W05` | Estadísticas del resumen | Panel en `/` | Implementada |
| `W06` | Datos y sincronización | `/ajustes` | Parcial: datos, copia y almacenamiento; sync diferida |
| `W07` | Tablet 768 | Shell responsive | Verificada en E2E a 900 y 768 |
| `W08` | Resumen con header | Modo `header` del shell | Implementada |

## 2. Requisitos de specs → implementación

### `producto/fundaciones-ui`

| Requisito | Implementación | Verificación |
| --- | --- | --- |
| Tokens de diseño como fuente única | `packages/tokens/src/tokens.ts`, `generated/*` | `packages/tokens/src/tokens.test.ts` |
| Temas claro y oscuro | `theme.tsx`, `themeScript`, variables CSS | E2E `questions-settings` (tema persiste), axe oscuro |
| Tipografía Inter y escalas | `@fontsource-variable/inter`, utilidades generadas | `tokens.test.ts`, pruebas de componentes |
| Espaciado, radios, elevación y layout | preset de Tailwind y CSS generado | E2E `shell` (responsive sin desbordamiento) |
| Movimiento y reducción | tokens `motion/*`, bloque `prefers-reduced-motion` | `tokens.test.ts` (CSS generado) |
| Iconografía y visualización | `icons.tsx`, `ChartArea`, `ChartBars`, `ChartSparkline` | `logo.test.tsx`, `data-display.test.tsx`, axe |

### `producto/componentes`

| Requisito | Implementación | Verificación |
| --- | --- | --- |
| Componentes reutilizables | `packages/ui/src/*` | pruebas de componentes |
| Variantes y estados interactivos | `buttons.tsx` | `buttons.test.tsx` |
| Accesibilidad de componentes | foco, `aria-*`, 44 px en `ui` | `feedback.test.tsx`, `accessibility.test.tsx`, axe E2E |
| Formularios con validación visible | `fields.tsx` | `fields.test.tsx` |
| Selector de opción única con panel propio | `fields.tsx` (`SelectField`, `SelectPill`), `icons.tsx` | `fields.test.tsx`, `accessibility.test.tsx`, E2E |
| Presentación de importes | `data-display.tsx`, `money.ts` | `data-display.test.tsx`, `money.test.ts` |
| Feedback y overlays con salida | `feedback.tsx` | `feedback.test.tsx` |
| Estados vacíos de pantalla con panel propio | `packages/ui/src/states.tsx` (`StatePage layout="panel"`) y pantallas de lista y detalle | `states.test.tsx`, E2E `empty-states` |
| Sin estilos ni componentes duplicados | convención + revisión de librería | `docs/desarrollo/convenciones.md`, revisión de PR |

### `producto/shell-web`

| Requisito | Implementación | Verificación |
| --- | --- | --- |
| Navegación principal de escritorio | `Sidebar` | E2E `shell` |
| Header superior alternativo | `HeaderNav`, ajuste `shellMode` | E2E `questions-settings` |
| Comportamiento responsive | breakpoints 1024/768, `MobileNav` | E2E `shell` (1440/900/390) |
| Rutas, deep links y contexto | App Router, `PageTitle`, breadcrumbs | E2E `shell` (cuenta y grupo) |
| Volver desde subpáginas | `backTargetFor`, `BackLink`, `MobileTopBar`, `DesktopHeader` | `nav.test.ts`, `sidebar.test.tsx`, E2E `shell` |
| Atajos de teclado | `⌘K`/`Ctrl+K`, Escape | E2E `shell` |
| Estados de página del shell | `LoadingScreen` (pantalla de carga de marca), `StatePage`, gates | `loading-screen.test.tsx`, E2E `loading` y `shell` |

### `producto/finanzas-personales`

| Requisito | Implementación | Verificación |
| --- | --- | --- |
| Alta y edición de cuentas | `AccountForm` | E2E `accounts-movements`, `services.test.ts` |
| Saldo agregado y estimado | `accounts.ts`, `getOverview` | `accounts.test.ts`, E2E resumen |
| Registro de movimientos | `MovementForm`, `recordMovement` | E2E `accounts-movements`, `services.test.ts` |
| Listado, búsqueda y filtros | `MovementsScreen` | E2E `accounts-movements` |
| Suscripciones e ingresos periódicos | `recurrence.ts`, detalle de cuenta | `recurrence.test.ts` |
| Próximos pagos (planes y recurrencias) | `UpcomingInstallments`, `ProgressInline` | `upcoming-installments.test.tsx`, `data-display.test.tsx`, E2E `dashboard`, detalle de cuenta |
| Detalle de cuenta | `AccountDetailScreen`, `AccountSelect`, `AccountCard` | E2E `accounts-movements`, `account-detail-panel` |
| Alta de cuenta | `AccountForm`, `AccountDialog` | E2E `accounts-movements`, `account-detail-panel` |
| Dashboard y estadísticas | `DashboardScreen`, `StatsPanel`, `topExpenses`, `periodRange` | E2E `dashboard`, `services.test.ts` |

### `producto/dashboard-hero`

| Requisito | Implementación | Verificación |
| --- | --- | --- |
| Hero sin contenedor | `DashboardScreen` (bloques `data-hero`) | E2E `dashboard.spec.ts` |
| Saldo diario del mes y base a día 1 | `currentMonthMovements`, `getOverview.month`, apertura en `getOverview` | `accounts.test.ts`, `services.test.ts`, E2E `dashboard.spec.ts` |
| Gráfica de saldo con detalle diario | `MonthBalance` | `month-balance.test.tsx`, `accessibility.test.tsx`, axe, E2E `dashboard.spec.ts` |
| Balance del mes con saldo total estimado | `BalanceMovementsWidget`, `overview.projections` | `balance-movements-widget.test.tsx`, E2E `dashboard.spec.ts` |
| Widget de grupos | `GroupsWidget`, `GroupTile`, `GroupTotals`, `useGroupsOverview`, `groupPositionView`; hasta tres grupos pendientes como mini-tarjetas con «Debes» y «Te deben» separados, contraparte, avatares y enlace a `/grupos` | `groups-widget.test.tsx`, `dashboard.test.tsx` |
| Entrada animada | `@keyframes hero-chart-emerge`, `globals.css` | E2E `dashboard.spec.ts` (movimiento reducido) |
| Retirada del gráfico semanal | eliminación de `ChartArea` del dashboard | E2E `dashboard.spec.ts` |

### `producto/gastos-grupales`

| Requisito | Implementación | Verificación |
| --- | --- | --- |
| Grupos y miembros | `GroupDialog`, `GroupForm`, `GroupDetailScreen`; la primera fila es el perfil con `isSelf` y la etiqueta «Tú»; `GroupMembersDialog` gestiona roles, cuentas e ingresos desde el rail y `GroupAddMemberDialog` abre el QR propio y la libreta de contactos | `group-form.test.tsx`, `group-detail.test.tsx`, E2E `groups` |
| Identidad del perfil | `Member.isSelf` en el grupo y `resolveCurrentMember` en `group.ts`; el detalle, la lista, el widget y los avisos resuelven por la marca y caen al nombre | `group.test.ts`, `notifications.test.ts`, `groups-widget.test.tsx`, `group-detail.test.tsx`, E2E `groups` |
| Miembros desde contactos | selector de contactos en `GroupForm` y `GroupMembersDialog`, `addGroupMember` en `services.ts` | `group-form.test.tsx`, `services.test.ts`, `use-group-detail-actions.test.ts` |
| Pestañas del detalle | `SlidingTabs` con Resumen y Gastos; la posición, «Registrar gasto» y la actividad con los accesos de miembros quedan fuera del panel | `group-detail.test.tsx`, E2E `groups` |
| Posición en grupos | `groupPositionView` en `lib/group-position.ts` y `group-summary.tsx`; «Te deben», «Debes», «Pendiente entre otros» o «Saldado» en lista y detalle, con dos cajas tintadas y fila positiva para los saldados | `groups.test.tsx`, `group-detail.test.tsx`, `group.test.ts` |
| Lista y detalle de grupos | `groups.tsx` con panel de balance por divisa y rejilla de tarjetas sobre bloques hundidos; `GroupDetailPositionCard` en una columna lateral 7/13 y `GroupActivityCard` con total gastado, gastos, media y accesos de miembros; pestañas y cajas blancas con filas planas en liquidación, gastos e historial; el alta de miembro abre el QR y la libreta de contactos | `groups.test.tsx`, `group-detail.test.tsx`, E2E `groups` |
| Reparto editable | `GroupExpenseForm`, `group.ts` | `group-expense-form.test.tsx`, `group.test.ts`, E2E porcentaje |
| Reparto según ingresos | `Member.accountId`/`monthlyIncomeMinor`, `monthlyIncomeFromRecurrences`, `splitByIncome`, selector «Según ingresos» y vinculación en el detalle | `group.test.ts`, `services.test.ts`, `group-form.test.tsx`, `group-expense-form.test.tsx`, E2E ingresos |
| Gasto sin cuenta asociada | opción «Sin cuenta» en formulario | `group.test.ts`, E2E grupo |
| Gastos y liquidación | resumen con datos, liquidación e historial y últimos tres gastos; pestaña Gastos con la lista completa; filas al estilo de Pagos, pendientes sin cabecera, icono/avatar, importe y fecha o «Marcar saldada»; las transferencias propias se anteponen y se leen como «Tú pagas a…» o «… te paga»; cada gasto abre `GroupExpenseDialog` para editarlo | `group-detail.test.tsx`, E2E `groups` |
| Registro de gasto grupal | `GroupExpenseDialog` en modal, abierto desde «Registrar gasto» o desde la elección «Gasto grupal»; `MovementComposerProvider` guarda el paso de elección | `movement-composer.test.tsx`, `group-detail.test.tsx`, E2E `groups` y `movement-dialog` |
| Liquidación entre participantes | panel de liquidación, `computeSettlement` | `group.test.ts`, `group-detail.test.tsx`, E2E liquidación |
| Cuenta de cobro y divisas | cuenta de cobro informativa en cada transferencia, `AccountSelect` con saldos en «Cuenta de origen» y en cada miembro, tipo de cambio en formulario | `group.test.ts` (`convertMinor`), `group-detail.test.tsx`, E2E `groups` |
| Historial y estado del gasto | estado en la cabecera del panel y del resumen; historial en `/grupos/[id]` | `group-detail.test.tsx`, E2E `groups` |

### `producto/contactos`

| Requisito | Implementación | Verificación |
| --- | --- | --- |
| Libreta de contactos local | `Contact` en `packages/domain/src/types.ts`, tabla `contacts` cifrada y `createContact`/`deleteContact` | `services.test.ts`, E2E `contacts` |
| Invitación propia por QR y código numérico | `Settings.contactCode`, `createContactInviteToken`/`parseContactInvite`, `ContactsDialog` con apartado «Tu invitación» y `qrcode.react` | `services.test.ts`, E2E `contacts` |
| Alta separada de la invitación | Apartado «Añadir contacto» con `SlidingTabs`; la libreta queda debajo de ambos apartados | E2E `contacts` |
| Alta por QR o código | `useContactsManager` y `@zxing/browser` en importación dinámica | E2E `contacts` (código); cámara manual |
| Acceso desde Grupos y Ajustes | Botón «Contactos» en `groups.tsx` y tarjeta `SettingsContactsCard` | `groups.test.tsx`, `settings.test.tsx`, E2E `contacts` |
| Límites de esta fase | Contactos marcados como pendientes y aviso en el modal | E2E `contacts` |

### `producto/datos-locales`

| Requisito | Implementación | Verificación |
| --- | --- | --- |
| Inicialización del espacio | `/onboarding`, `Dexie` | E2E `onboarding` |
| Persistencia local-first | adaptadores Dexie | E2E recarga y `repositories.test.ts` |
| Integridad del modelo | validaciones de casos de uso y repositorios | `services.test.ts`, `repositories.test.ts` |
| Migraciones y versionado | versión 1 → 2 en `db.ts` | `migration.test.ts` |
| Datos de ejemplo y reinicio | `seed.ts`, `lifecycle.ts` | `lifecycle.test.ts`, E2E ajustes |
| Copia local exportable | `backup.ts`, ajustes | `backup.test.ts`, E2E ajustes |
| Errores de almacenamiento | `toStorageError`, `wrapRepository` | `lifecycle.test.ts` |

## 3. Flujos E2E

| Flujo | Recorrido | Prueba |
| --- | --- | --- |
| 0 · Onboarding local | `/onboarding → /` | `e2e/onboarding.spec.ts` |
| A · Alta de cuenta | `/ → modal «Nueva cuenta» → /cuentas/[id]` | `e2e/accounts-movements.spec.ts` |
| B · Registro de movimiento | `/cuentas/[id]` o `/movimientos` → modal de alta → misma pantalla; detalle en modo lectura → «Editar» | `e2e/accounts-movements.spec.ts`, `e2e/movement-dialog.spec.ts` |
| C · Gasto grupal y liquidación | `/grupos → /grupos/[id]` | `e2e/groups.spec.ts` |
| D · Estadísticas y detalle | `/ → panel de estadísticas`, `/cuentas/[id]` | `e2e/dashboard.spec.ts`, `e2e/shell.spec.ts` |
| E · Resumen y cuentas | `/ → /cuentas/[id] → /movimientos` | `e2e/dashboard.spec.ts`, `e2e/shell.spec.ts`, `e2e/accounts-movements.spec.ts` |
| F · Grupos y ajustes | `/grupos/[id] → /ajustes` | `e2e/groups.spec.ts`, `e2e/questions-settings.spec.ts` |

## 4. Cómo mantener el mapa

1. Una pantalla nueva se añade a la tabla con su código de diseño, ruta, componente y prueba.
2. Un requisito nuevo en `openspec/specs/producto/*` se añade a la tabla de su capacidad.
3. Una pantalla diferida se mueve de «Diferida» a «Implementada» solo cuando tiene prueba y estado vacío/error.
4. Si el diseño cambia, actualiza primero `docs/diseno/` y el archivo; después este mapa y las specs.

## 5. Referencia AI-readable

La jerarquía de componentes, el catálogo por niveles, las decisiones y el checklist de nueva UI viven en `docs/desarrollo/ui-design-system.md`. Consultarlo antes de tocar UI; mantenerlo sincronizado en el mismo cambio.
