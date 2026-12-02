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
- `Settings`: tema, shell, onboarding, datos de ejemplo y registro automático de pagos.

El esquema Dexie está versionado en `packages/data/src/db.ts`; la versión 2 añade índices compuestos y normaliza ajustes, la versión 3 incorpora `bankId` en el índice de cuentas y el autor del movimiento, la versión 4 añade `syncState` y `syncMeta` para la nube, la versión 5 añade `categoryBudgets` y la versión 6 añade `categories`. Las migraciones conservan los datos.

Supabase replica las entidades en tablas PostgreSQL con `user_id`, `updated_at` y `deleted_at`, protegidas con RLS. Cada cambio del esquema remoto vive en `supabase/migrations/` como un archivo SQL aplicable por separado; `20261128100500_recurrence_paused.sql` añade `paused` a las recurrencias y `20261129120000_installment_plan_finished.sql` añade `finished_at` a los planes.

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
| `/recurrentes/[id]` | Detalle de una recurrencia | E · Datos, edición, pausa y fin |
| `/movimientos` | `W03` + modal de alta | B/E · Movimientos |
| `/movimientos/[id]` | Detalle de un movimiento | E · Datos, edición y borrado |
| `/grupos` | índice de grupos con alta en modal | C/F · Grupos |
| `/grupos/[id]` | `W04` + `M12` | C · Deuda pendiente, registro de gasto y liquidación |
| `/ajustes` | `W06` | F · Datos |

Las rutas de la app (el grupo `(app)`: `/`, movimientos, cuentas, grupos, pagos y ajustes) exigen un usuario de nube o una sesión temporal local. Sin ninguno, `AppShell` redirige a `/entrar`; la compuerta espera a que termine la comprobación de Supabase para no rebotar sesiones activas. `/entrar` y `/onboarding` quedan fuera de la compuerta, igual que el modo demo de desarrollo. «Continuar sin registrarte» y el final del onboarding sin cuenta crean una sesión temporal en `localStorage` (`akari:temporary-session`) que sobrevive a recargas, no se sincroniza y se descarta al conectar una cuenta. Al cerrar sesión o perder la sesión de Supabase se vuelve a `/entrar` conservando los datos locales.

El alta de movimientos vive en un compositor global montado en el shell: el resumen, la barra móvil, el detalle de cuenta y el listado abren el mismo modal sobre la pantalla actual, con la cuenta preseleccionada cuando el acceso lo permite. Al guardar no se cambia de URL. El detalle de un movimiento vive en `/movimientos/<id>`: reutiliza el formulario del alta dentro de la propia página al pulsar «Editar», ofrece el borrado con confirmación en la página y deshacer, y muestra el saldo de la cuenta después del movimiento. El alta sigue siendo la única modal de movimiento. El alta de cuenta (`M06`) no tiene ruta propia: se abre en un modal desde el resumen, el selector de cuentas y los avisos de «sin cuentas». No existe una ruta de listado `/cuentas` ni un destino de cuentas en la navegación: el detalle se abre desde el panel de Cuentas del resumen, el buscador global y los enlaces contextuales de movimientos, cuotas, recurrencias y avisos. El detalle de `/cuotas/[id]` y el bloque de plazos del detalle de cuenta comparten los cálculos de `installmentProgress`, `installmentStatus` y `nextInstallment`; el detalle de cuenta enlaza cada plan a `/cuotas/[id]`, donde se consulta su progreso, su calendario y se puede registrar la siguiente cuota; el registro de cuotas es automático por defecto y el registro manual vive en el detalle del plan, con una confirmación que permite fechar el movimiento hoy (por defecto) o en el vencimiento de la cuota.

`/pagos` reúne los dos tipos de pago periódico de todas las cuentas activas en una sola lista agrupada por mes donde cada cobro aparece en el mes en el que se pasa: las cuotas de un plan se repiten mes a mes y las recurrencias se proyectan doce meses, con el orden por fecha dentro del mes y el total del mes en su cabecera. Al entrar, la página usa el mismo contenido a sangre que el resumen y el detalle de cuenta (`flushContent`), para que la columna fija llegue al borde inferior del scroll sin desplazarse al final. La columna izquierda queda fija al hacer scroll —como el panel lateral de movimientos— y contiene el compromiso mensual —sin ingresos y sin pausadas—, el filtro «Todo / Recurrentes / A plazos», las altas y un calendario con todos los pagos recurrentes y a plazos, pasados y futuros, marcados con los mismos fondos que el detalle; al cambiar de filtro, el importe se desliza cifra a cifra con una animación de ticker y la lista y el calendario se actualizan. El filtro usa el mismo selector deslizante que el acceso a la cuenta. La derecha es la que avanza al hacer scroll y muestra los grupos de mes —con el número de pagos y su total en dinero a la derecha del encabezado—, y debajo las pausadas, los planes completados y los finalizados. El calendario muestra el importe con su divisa y sin céntimos nulos, deja aire entre días consecutivos y, al pasar el ratón sobre un día con pagos, despliega un resumen pequeño y no interactivo con cada cobro; la etiqueta accesible del día conserva el total exacto. La vista de lista de `PaymentCalendar` muestra cada pago como una tarjeta blanca separada, como la lista de movimientos: icono, concepto, fecha y estado en la línea secundaria, e importe a la derecha. Muestra solo los pagos pendientes desde hoy, en orden cronológico y de cinco en cinco; los pagos pasados se consultan en el calendario, que conserva los realizados y los vencidos. Así el detalle no repite historial ni fuerza scroll en escritorio. Cada fila es un enlace completo a su detalle —`/recurrentes/<id>` o `/cuotas/<id>`—, indica su tipo, la cuenta y la fecha de ese cobro, y no muestra acciones propias. En el detalle de la recurrencia se editan los datos, se pausa o reanuda y se finaliza; el plan se puede finalizar o reactivar sin perder su historial y su borrado exige escribir «eliminar» en una confirmación. Las altas se abren en modal con selector de cuenta y llaman a `createRecurrence` o `createInstallmentPlan`; el plan resuelve en `resolveInstallmentPlanInput` las combinaciones de importe total, número de cuotas o fecha de fin, e importe de cada cuota, y acepta cuotas ya pagadas. El panel y el detalle de cuenta comparten los cálculos de progreso y los formularios. La tarjeta «Próximos pagos» del resumen combina los cuatro pagos activos con la fecha más cercana —planes de cuotas y recurrentes de gasto— y ofrece «Ver todos los pagos» hacia `/pagos`, para que el dashboard no crezca con el número de pagos. Las recurrentes muestran concepto, frecuencia y próxima fecha sin barra; en los planes, el texto del progreso alterna al pulsarlo entre «x de y», cuotas restantes e importe pagado del total, y debajo solo queda el importe y la fecha de la próxima cuota. En el resumen vive en la columna izquierda del hero en escritorio y después de cuentas en móvil, con tres pagos por página en escritorio y dos en móvil (hasta cuatro), y ajusta su alto a esas filas; en el detalle de cuenta sigue ocupando el alto de su columna. Sin pagos activos queda el estado vacío compacto en escritorio y no se renderiza en móvil.

El registro de pagos periódicos es automático por defecto. `useAutoRegisterPayments`, montado en el shell, llama a `registerDuePayments` al arrancar, al volver a la pestaña, al quedar la nube inactiva y al cambiar el día. El caso de uso materializa cada recurrencia y cuota vencida con su fecha real, recupera los atrasos posteriores al alta, avanza `nextDate` o `paidInstallments` en una transacción y usa identificadores deterministas (`mov_recurrence_…` y `mov_installment_…`) para no duplicar entre reintentos, pestañas o dispositivos. Las ocurrencias con fecha anterior al día de alta de la entidad no se convierten en movimientos: se saltan y solo avanzan el progreso (cuotas de un plan) o la próxima fecha (recurrencias), de modo que un préstamo o una suscripción dados de alta a mitad de vida no restan del saldo los pagos ya hechos. El alta de un plan cuenta esas cuotas anteriores como pagadas y el alta o la edición de una recurrencia mueve `nextDate` a la primera ocurrencia desde el alta. Omite recurrencias pausadas, planes finalizados o completados y cuentas archivadas. El ajuste `Settings.autoRegisterPayments` —activo si falta, local y no sincronizado— permite desactivarlo desde Ajustes; en ese modo el pago se registra a mano desde el detalle del plan o de la recurrencia. Con el registro automático activo también se puede pagar por adelantado desde ese detalle y el aviso desaparece en cuanto la ocurrencia queda registrada.

El detalle de cuenta ocupa la pantalla bajo la cabecera, sin padding superior ni scroll propio en la columna derecha, y usa el scroll de la raíz de la aplicación (`main`): el saldo y la columna izquierda (gráfica, balance y detalles) quedan siempre fijos con `position: sticky` y solo avanza la columna derecha (movimientos, próximas cuotas y recurrentes), que empieza debajo del saldo y sube hasta el borde superior pasando difuminada por detrás de la cabecera fija (translúcida con `backdrop-blur`); su borde inferior se funde con una máscara de degradado de 20 px como la del panel de avisos. Al final del scroll, el último panel de la derecha queda a la altura del último de la izquierda. La gráfica se ajusta al alto disponible sin superar su máximo y reserva margen arriba para que el punto de hover del valor máximo no se recorte. El nombre de la cuenta de la cabecera lleva delante el distintivo del banco y, junto a él, un chevron; el logo y el nombre forman un botón que abre `AccountMenu` (igual que el chevron) al pulsar sobre toda la zona, con fondo de hover; el nombre se muestra siempre completo y puede ocupar varias líneas, también en las tarjetas del selector, y reutiliza `AccountCard` del resumen en una versión reducida (con el tipo en la esquina superior), en un panel de una columna en escritorio y en una hoja inferior en móvil; no hay breadcrumb ni barra de tipo, divisa o actualización. El panel «Últimos movimientos» del detalle no repite el distintivo del banco en cada fila: el logo de la cuenta queda en la cabecera y en el selector.

El detalle de grupo sigue la misma jerarquía: la cifra pendiente de liquidar abre la pantalla como dato protagonista, arriba a la izquierda y con las acciones a la derecha, sin ruta ni línea de miembros, divisa y cuenta de cobro, y debajo el formulario de gasto ocupa una tarjeta a todo el ancho con los campos reagrupados y el resumen. Después, los gastos y la liquidación comparten la primera fila, cada uno con su encabezado y sus grupos, y los miembros ocupan una fila completa debajo, repartidos en bloques. «Gastos del grupo» se lista en una sola tarjeta, sin separar por fecha, y cada fila abre un modal de edición con el gasto precargado; «Liquidación» muestra las pendientes en una tarjeta sin cabecera y el historial con su recuento. Ambas usan el patrón de filas de Pagos: icono o avatar en círculo, datos a la izquierda e importe, fecha o «Marcar saldada» a la derecha. La cuenta de cobro se mantiene como dato informativo en cada transferencia. En móvil el formulario va antes de la liquidación y la liquidación antes que los gastos. Cada miembro puede vincularse a una cuenta de la app: su ingreso mensual se calcula desde la recurrencia de ingreso principal de esa cuenta. Los miembros externos declaran el ingreso a mano. «Cuenta de origen» y la cuenta vinculada de cada miembro abren el mismo desplegable de cuentas que el cambio de cuenta del detalle de cuenta (`AccountPicker`), con nombre, tipo y saldo. El reparto del gasto admite el modo «Según ingresos», que reparte en proporción a esos ingresos. El alta de grupo usa `GroupDialog` con el patrón de modal del resto de altas.

El resumen comparte ese arranque a sangre bajo la cabecera en escritorio. Su bloque de saldo replica la composición del detalle de cuenta —importe primero y etiqueta «Saldo total · fecha» debajo— y mide lo mismo, de modo que al pasar del resumen al detalle el saldo no salta de posición.

El resumen ordena sus bloques según el ancho disponible. En móvil: saludo, saldo, gráfica y widget de balance/movimientos formando un solo grupo (gráfica encima y unida al widget), accesos rápidos —con el mismo aire de bloque que los separa de cuentas—, cuentas en carrusel a sangre —sin contenedor ni cabecera visible, con las tarjetas alineadas al relleno del contenido y el carrusel llegando al borde del viewport—, próximas cuotas con dos planes completos por página, alineados con el relleno de la tarjeta, y estadísticas. En escritorio: saludo y saldo; una rejilla con próximas cuotas en la columna izquierda y, en la derecha, la gráfica arriba y por detrás, ocupando el alto sobrante de la columna, el widget de balance/movimientos delante y los accesos rápidos debajo. El hero ajusta su alto al mayor entre las tres filas de próximas cuotas y el contenido mínimo de la derecha; próximas cuotas se alinea arriba y ajusta su propio alto a tres filas de cuota, y cada página del carrusel muestra tres planes y se recorre con puntos. La gráfica se estira con `flex-1` sobre el espacio que dejan el widget y los accesos, sin altura fija. Después, el panel de cuentas a todo el ancho —con superficie de tarjeta solo desde escritorio— y, al final, el panel de estadísticas en la mitad inferior izquierda con el hueco derecho reservado. `BalanceMovementsWidget` reúne los últimos dos movimientos y el balance del mes en un carrusel paginado con puntos que abre en «Últimos movimientos» y deja el balance en la segunda vista; su alto depende del contenido, no de una altura fija. En móvil la gráfica baja a 112 px de alto y recupera los 160 px desde tablet. En escritorio los tres carruseles del resumen se manejan sin depender de los puntos: la rueda vertical pasa de página y se libera en los extremos, el ratón arrastra siguiendo el puntero y, al soltar, anima hasta la página más cercana —con el snap nativo apagado hasta el final de la animación— suprimiendo el clic posterior, y las flechas avanzan con el carrusel enfocado. Los saltos programados (puntos, rueda, arrastre y teclado) usan una animación propia con curva suave, desactivan el snap mientras se mueven y fijan el punto destino desde el primer frame, para que los indicadores no recorran páginas intermedias. El gráfico del mes no cambia; su desfase de actualización queda en la tarjeta `iq7uo43i67r0`.

El panel de estadísticas (`StatsPanel`) reúne tres vistas —desglose circular (`categoryTotals` + `CategoryDonut`), límites (`useCategoryBudgets`, `categoryBudgetStatus` y `budgetSummary`) y mayores gastos (`topExpenses`)— con un filtro semana/mes/año (`StatsPeriod`, `periodRange`), puntos de paginación y desplazamiento horizontal nativo con puntos de anclaje. La cabecera de la vista activa comparte fila con el filtro: rota con el índice del carrusel mientras el filtro queda fijo. El carrusel deja 16 px bajo esa fila en todos los anchos. Las vistas ocultan su título duplicado: «Configurar» abre la leyenda del desglose dentro del mismo bloque que el anillo, alineado a la derecha, y la vista de límites muestra un resumen global con la cifra grande y el porcentaje en cursiva, el card de la categoría enfocada con su punto de color, su nombre, su cifra grande, su línea con el porcentaje en cursiva y su barra al pie, ocupando el alto restante de la vista, y reparte el resto en chips con el punto de color de cada categoría, el color de estado en el texto y el tinte reservado al chip activo; resumen, card y chips se apilan en una columna y en escritorio los chips caben en una fila; los chips se acotan y el resto vive en una hoja, de modo que la vista no crece con el número de límites. La vista de mayores gastos es un ranking (`topExpenses`) sin resumen ni separadores, con puesto, concepto y nombre de categoría, fecha, importe y porcentaje del total; cada barra se mide contra el primer gasto y la vista pinta solo las filas completas que caben en el alto disponible, con un mínimo de tres, y las reparte en ese alto sin cambiar su altura cuando sobran filas. Pulsar una fila abre el detalle del movimiento. La leyenda del anillo lista el nombre y, desde tablet, el porcentaje; en móvil solo el nombre. El importe y el porcentaje de cada categoría aparecen en el detalle central al pasar el puntero o enfocar un segmento, junto a los movimientos y la media. En móvil el anillo y la leyenda comparten fila desde 360 px: 160 px de anillo entre 360 y 389 px y 192 px desde 390 px, con la leyenda limitada al nombre; por debajo de 360 px se apila con un anillo de 192 px. «Configurar» queda arriba de la columna. Los límites convierten su importe al periodo elegido con `normalizeLimitAmount` y pierden su selector de periodo propio. El desglose y los límites admiten una variante integrada sin tarjeta; el modal `CategoryBudgetDialog` sigue creando, editando y eliminando límites. Las cuentas se recorren en un carrusel: en escritorio se agrupan en páginas de tres —cuatro en pantallas muy anchas— con puntos de paginación y snap al inicio; en móvil no llevan tarjeta contenedora ni cabecera visible, usan el estilo de tarjeta normal y se desplazan sin paginado explícito.

`W07` se verifica como comportamiento responsive y `W08` con el modo `header` del mismo shell.

## Shell y responsive

- `≥ 1024 px`: sidebar compacta (76 px) que se expande con hover, foco o click; o header superior si el modo es `header`.
- La navegación principal tiene cuatro destinos —Resumen, Movimientos, Grupos y Pagos—; en móvil, la barra inferior reparte dos a cada lado del botón central de alta.- `768–1023 px`: barra superior de tablet.
- `< 768 px`: barra superior móvil y navegación inferior; una columna.
- El panel expandido de la sidebar flota sobre el contenido y no desplaza el layout.
- La navegación principal permanece fija al hacer scroll. En la variante sidebar, la sidebar se pega a 16 px y la barra de acciones (buscador y avisos) es fija, translúcida y con desenfoque de fondo: el contenido se desplaza difuminado por detrás y la columna derecha del detalle de cuenta sube hasta el borde superior. En la variante `header`, `HeaderNav` es la única barra superior y también ocupa el borde superior desde el reposo.
- No hay animaciones de ocultación o aparición ligadas al scroll. El overscroll elástico del documento se contiene desde 768 px (`overscroll-behavior-y: none` en la raíz); en móvil se conserva el comportamiento nativo.
- Las barras fijas usan superficies opacas de los tokens (`surface/canvas` en escritorio y `surface/default` en la navegación inferior móvil). No se usan modificadores de opacidad sobre los tokens de color.
- La cabecera de la variante sidebar muestra el título de la sección como único H1 visible en escritorio y, debajo, su subtítulo (`meta`/`description`); el encabezado del contenido no repite ninguno en `lg`. `actions` y `breadcrumbs` siguen en el contenido. La identidad de la persona se muestra una sola vez, en el pie de la sidebar o en `HeaderNav`; la cabecera no repite el avatar y conserva el buscador y el botón de avisos. El título del documento se renderiza como `<title>` de React 19, que lo eleva al head dentro del commit de la ruta y lo coloca por delante del título por defecto del layout; un `MutationObserver` reaplica el valor si Next lo sobrescribe después, así no se queda en «akari · finanzas tranquilas» tras hidratar o navegar.
- El `main` añade 24 px de padding superior (`pt-6`) en todos los breakpoints para separar el primer bloque del contenido del borde inferior de la cabecera.
- La navegación principal tiene cuatro destinos en todas las variantes: Resumen, Movimientos, Grupos y Pagos. No incluye «Cuentas»: las cuentas se abren desde el panel del resumen, el buscador global y los enlaces contextuales (detalle de movimiento, cuota, recurrencia y avisos), y las rutas `/cuentas/{id}` y `/cuentas/{id}/editar` marcan Resumen como destino activo con la lista de secciones heredadas de `NavItem`. La barra inferior móvil reparte los cuatro destinos en dos columnas a cada lado del botón central de alta de movimiento.
- La campana del shell despliega un panel de avisos alimentado por `useNotifications`, que llama al selector puro `buildNotifications` y se refresca con `useLiveQuery`. Al abrirse, el panel difumina el fondo de la página con el mismo desenfoque ligero que las modales y usa una superficie translúcida; muestra en una única lista ordenada por fecha los pagos próximos o vencidos (con saldo de la cuenta y cobertura), la actividad de cuentas conjuntas (con el autor del movimiento) y las liquidaciones pendientes o recibidas del perfil «Marta». Los movimientos de cuentas conjuntas guardan `memberId`; al abrir el panel se marcan los avisos como vistos en `Settings.seenNotificationIds` y la campana solo cuenta los no vistos. Cada aviso es un enlace: los pagos abren `/cuotas/<id>` o `/recurrentes/<id>`, las cuentas y liquidaciones abren su detalle y el pie del panel ofrece «Ver todos los pagos» hacia `/pagos`. El registro del pago o la cuota se hace desde el detalle, siempre con una confirmación que muestra importe y fecha.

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
