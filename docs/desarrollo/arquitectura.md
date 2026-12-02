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

| Paquete  | Puede importar                             | No puede importar          |
| -------- | ------------------------------------------ | -------------------------- |
| `tokens` | nada de la app                             | React, Next, Dexie         |
| `domain` | `date-fns`                                 | React, Next, Dexie, `data` |
| `data`   | `domain`, `dexie`, `@supabase/supabase-js` | React, Next, `ui`          |
| `ui`     | `domain` (solo tipos y formato), React     | `data`, Next               |
| `web`    | todos los paquetes                         | —                          |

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

## Importación de movimientos (CSV y Excel)

`packages/domain/src/csv.ts` concentra la lógica pura: tokeniza archivos con coma, punto y coma o tabulador respetando comillas, detecta presets por cabecera (`csvPresets`) con desambiguación explícita, localiza la fila de cabecera (`findHeaderRowIndex`), propone un mapeo manual y convierte fechas e importes a `YYYY-MM-DD` y unidad menor (`normalizeCsvRows`). `apps/web/src/lib/csv-file.ts` lee el CSV en el navegador —UTF-8 con reserva Windows-1252 y límite de 5 MB/5.000 filas—; `apps/web/src/lib/spreadsheet.ts` lee la primera hoja de un `.xlsx` con `read-excel-file` y la de un `.xls` con `@e965/xlsx`, convierte las celdas (`Date` a `DD/MM/YYYY`, números a decimal) y reutiliza `findHeaderRowIndex` para saltar las filas de título. `readMovementFile` despacha entre ambos formatos y `useCsvImportFlow` orquesta detección, vista previa y confirmación con `importMovements`, que deduplica y escribe en una transacción.

El flujo se abre desde «Importar» en Movimientos y en el resumen mediante un modal de cuatro pasos (archivo, formato, vista previa y resultado). Acepta CSV y Excel `.xlsx`/`.xls`; en Excel no se pide separador. El paso de formato agrupa todos los campos en un contenedor con fondo hundido, espaciado uniforme y scroll propio; el estado del formato se muestra como texto, sin tarjeta adicional, «Cambiar archivo» queda centrado bajo el formulario en móvil y a la izquierda del pie en escritorio, en la misma fila que «Cancelar» y «Ver vista previa». La cuenta destino se elige con `AccountPicker`, el desplegable de tarjetas con nombre y saldo que comparte con el detalle de cuenta y los gastos de grupo; en este flujo solo lista cuentas reales y muestra el banco en el disparador cerrado. La vista previa reproduce el listado de movimientos (cabeceras de día, una tarjeta por día, concepto, categoría e importe por fila) dentro de una caja hundida con scroll interno que ocupa el alto restante del modal; la cuenta destino se informa una sola vez sobre la lista, con su distintivo y el aviso de que los movimientos se guardarán en ella, y las filas no repiten el banco. Cada fila permite cambiar su categoría con un selector en línea. La categoría se toma de la columna del archivo y se resuelve contra el catálogo local; si no hay columna o la celda está vacía, `inferCategoryFromConcept` limpia el concepto (quita prefijos como «Compra», «Pago móvil en» o «Recibo», datos de tarjeta y ruido) y la deduce por palabras clave del concepto (supermercados, suscripciones, suministros, transporte, comercios, cine, etc.), admite plurales («Mcdonalds») y frases («Linea Directa»), usa «Ingresos» para ingresos sin coincidencia y deja «Otros» como último recurso. Las devoluciones conservan la categoría del comercio cuando se reconoce («Devolución… Cinesa» → Ocio). El tipo se toma de la columna o del signo explícito; si el extracto mezcla importes negativos, el positivo sin signo es ingreso, y si todo es positivo decide el concepto: «Nómina», «Transferencia de», «Bizum de» o «Retrocesión» se tratan como ingresos y el resto como gastos, de modo que un ingreso nunca se muestra negativo. El cambio manual de una fila prevalece en la importación. `markCsvDuplicates` marca los duplicados exactos y los posibles: compara cuenta, tipo, divisa e importe, usa palabras significativas del concepto y amplía la ventana de fechas para recurrencias y suscripciones (2 días semanal, 7 mensual, 15 anual). Cualquier fila válida se puede asociar a un movimiento existente o a una recurrencia de la misma cuenta desde un menú flotante anclado a la fila, sin sustituir la vista previa ni abrir otro diálogo; el vínculo se guarda en `Settings.csvImportLinks` con el concepto normalizado, importe, tipo y divisa. Un movimiento existente omite la fila y las próximas importaciones reconocen el patrón y lo omiten. Una recurrencia importa la fila vinculada, avanza su próxima fecha y las próximas importaciones la proponen de nuevo para importarla vinculada, aunque cambie el importe. Cualquiera de los dos vínculos se puede quitar con «Quitar vínculo». Cuando una fila nueva coincide por concepto con una única recurrencia compatible de la cuenta, tipo y divisa, la fila propone «Parece “X”» con «Vincular» y «Cambiar» para resolverlo sin abrir el selector. Cada fila marcada se omite por defecto y se puede incluir a mano; la marca de duplicado es compacta y su motivo queda disponible como ayuda, y cuando no queda ninguna fila lista la vista previa muestra los contadores y un aviso breve en la misma línea y deshabilita la importación. «Ajustar mapeo» queda centrado debajo de la lista en móvil y a la izquierda del pie en escritorio, en la misma fila que «Cancelar» y «Confirmar»; la acción principal se llama «Confirmar». `importMovements` respeta `skip`, `allowDuplicate` y `recurrenceId`, y `payRecurrence` es idempotente para la misma recurrencia y fecha. Los mapeos guardados viven en `Settings.csvImportProfiles` (máximo 20) y los vínculos en `Settings.csvImportLinks` (máximo 200); ambos son locales, no se sincronizan con Supabase y entran en la copia JSON. El paso de bancos del onboarding solo informa del atajo; no procesa archivos. Las acciones «Importar» y «Exportar» muestran siempre su etiqueta, también en móvil; el resumen no duplica «Exportar» en los accesos rápidos, porque la copia de seguridad se descarga desde Ajustes.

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
- `Settings`: tema, shell, onboarding, datos de ejemplo, mapeos de importación (CSV y Excel), vínculos de importación y registro automático de pagos.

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
| `/preguntas` | `W05` | D · Preguntas |
| `/ajustes` | `W06` | F · Datos |

Las rutas de la app (el grupo `(app)`: `/`, movimientos, cuentas, grupos, pagos, preguntas y ajustes) exigen un usuario de nube o una sesión temporal local. Sin ninguno, `AppShell` redirige a `/entrar`; la compuerta espera a que termine la comprobación de Supabase para no rebotar sesiones activas. `/entrar` y `/onboarding` quedan fuera de la compuerta, igual que el modo demo de desarrollo. «Continuar sin registrarte» y el final del onboarding sin cuenta crean una sesión temporal en `localStorage` (`akari:temporary-session`) que sobrevive a recargas, no se sincroniza y se descarta al conectar una cuenta. Al cerrar sesión o perder la sesión de Supabase se vuelve a `/entrar` conservando los datos locales.

Todos los diálogos comparten el `Modal` de `packages/ui`. En escritorio y tablet se centra con un ancho máximo y bordes redondeados; por debajo de 768 px se convierte en una hoja inferior anclada al borde, a ancho completo, con esquinas superiores redondeadas y altura fija del 90 % del viewport (`90dvh`), aunque el contenido sea corto. La cabecera del diálogo y el pie de acciones quedan fijos; solo se desplaza el cuerpo, que ocupa el espacio restante. En móvil los botones del pie se apilan a ancho completo; en el importador las acciones secundarias comparten fila y la principal ocupa el ancho completo. El pie no lleva línea separadora. Las altas, ediciones, confirmaciones, filtros, selectores y el selector de cuenta usan este mismo componente; `BottomSheet` se conserva como alias de `Modal` con `placement="bottom"`. Los selectores de opciones no apilan otra hoja ni sustituyen el contenido del modal: usan un menú flotante anclado al campo en todos los tamaños. Se alinea con el borde izquierdo del campo, sigue al campo al hacer scroll y ajusta su altura al contenido. En escritorio el ancho se adapta al contenido, con un mínimo legible; en móvil ocupa el ancho disponible con un margen. Se abre hacia el lado donde cabe entero o, si no cabe en ninguno, hacia el que tiene más espacio, con scroll dentro; nunca se centra en la pantalla. El selector de categoría muestra cada opción con su punto de color. Se cierra al elegir, al pulsar fuera o con Escape. Mientras está abierto, un velo oscurece el contenido y el campo que lo abrió queda por encima del velo; el clic en el velo solo cierra el menú.

El alta de movimientos vive en un compositor global montado en el shell: el resumen, la barra móvil, el detalle de cuenta, las preguntas rápidas y el listado abren el mismo modal sobre la pantalla actual, con la cuenta preseleccionada cuando el acceso lo permite. Al guardar no se cambia de URL. El detalle de un movimiento vive en `/movimientos/<id>`: reutiliza el formulario del alta dentro de la propia página al pulsar «Editar», ofrece el borrado con confirmación en la página y deshacer, y muestra el saldo de la cuenta después del movimiento. El alta sigue siendo la única modal de movimiento. El alta de cuenta (`M06`) no tiene ruta propia: se abre en un modal desde el resumen, el selector de cuentas y los avisos de «sin cuentas». No existe una ruta de listado `/cuentas` ni un destino de cuentas en la navegación: el detalle se abre desde el panel de Cuentas del resumen, el buscador global y los enlaces contextuales de movimientos, cuotas, recurrencias y avisos. El detalle de `/cuotas/[id]` y el bloque de plazos del detalle de cuenta comparten los cálculos de `installmentProgress`, `installmentStatus` y `nextInstallment`; el detalle de cuenta enlaza cada plan a `/cuotas/[id]`, donde se consulta su progreso, su calendario y se puede registrar la siguiente cuota; el registro de cuotas es automático por defecto y el registro manual vive en el detalle del plan, con una confirmación que permite fechar el movimiento hoy (por defecto) o en el vencimiento de la cuota.

`/pagos` reúne los dos tipos de pago periódico de todas las cuentas activas en una sola lista agrupada por mes donde cada cobro aparece en el mes en el que se pasa: las cuotas de un plan se repiten mes a mes y las recurrencias se proyectan doce meses, con el orden por fecha dentro del mes y el total del mes en su cabecera. Al entrar, la página usa el mismo contenido a sangre que el resumen y el detalle de cuenta (`flushContent`), para que la columna fija llegue al borde inferior del scroll sin desplazarse al final. La columna izquierda queda fija al hacer scroll —como el panel lateral de movimientos— y contiene el compromiso mensual —sin ingresos y sin pausadas—, el filtro «Todo / Recurrentes / A plazos», las altas y un calendario con todos los pagos recurrentes y a plazos, pasados y futuros, marcados con los mismos fondos que el detalle; al cambiar de filtro, el importe se desliza cifra a cifra con una animación de ticker y la lista y el calendario se actualizan. El filtro usa el mismo selector deslizante que el acceso a la cuenta. La derecha es la que avanza al hacer scroll y muestra los grupos de mes —con el número de pagos y su total en dinero a la derecha del encabezado—, y debajo las pausadas, los planes completados y los finalizados. El calendario muestra el importe con su divisa y sin céntimos nulos, deja aire entre días consecutivos y, al pasar el ratón sobre un día con pagos, despliega un resumen pequeño y no interactivo con cada cobro; la etiqueta accesible del día conserva el total exacto. La vista de lista de `PaymentCalendar` muestra cada pago como una tarjeta blanca separada, como la lista de movimientos: icono, concepto, fecha y estado en la línea secundaria, e importe a la derecha. Muestra solo los pagos pendientes desde hoy, en orden cronológico y de cinco en cinco; los pagos pasados se consultan en el calendario, que conserva los realizados y los vencidos. Así el detalle no repite historial ni fuerza scroll en escritorio. Cada fila es un enlace completo a su detalle —`/recurrentes/<id>` o `/cuotas/<id>`—, indica su tipo, la cuenta y la fecha de ese cobro, y no muestra acciones propias. En el detalle de la recurrencia se editan los datos, se pausa o reanuda y se finaliza; el plan se puede finalizar o reactivar sin perder su historial y su borrado exige escribir «eliminar» en una confirmación. Las altas se abren en modal con selector de cuenta y llaman a `createRecurrence` o `createInstallmentPlan`; el plan resuelve en `resolveInstallmentPlanInput` las combinaciones de importe total, número de cuotas o fecha de fin, e importe de cada cuota, y acepta cuotas ya pagadas. El panel y el detalle de cuenta comparten los cálculos de progreso y los formularios. La tarjeta «Próximos pagos» del resumen combina los cuatro pagos activos con la fecha más cercana —planes de cuotas y recurrentes de gasto— y ofrece «Ver todos los pagos» hacia `/pagos`, para que el dashboard no crezca con el número de pagos. Las recurrentes muestran concepto, frecuencia y próxima fecha sin barra; en los planes, el texto del progreso alterna al pulsarlo entre «x de y», cuotas restantes e importe pagado del total, y debajo solo queda el importe y la fecha de la próxima cuota. En el resumen la tarjeta ajusta su alto al contenido; en el detalle de cuenta sigue ocupando el alto de su columna. Sin pagos activos la tarjeta sigue visible con un estado vacío y el mismo enlace a `/pagos`.

El registro de pagos periódicos es automático por defecto. `useAutoRegisterPayments`, montado en el shell, llama a `registerDuePayments` al arrancar, al volver a la pestaña, al quedar la nube inactiva y al cambiar el día. El caso de uso materializa cada recurrencia y cuota vencida con su fecha real, recupera los atrasos posteriores al alta, avanza `nextDate` o `paidInstallments` en una transacción y usa identificadores deterministas (`mov_recurrence_…` y `mov_installment_…`) para no duplicar entre reintentos, pestañas o dispositivos. Las ocurrencias con fecha anterior al día de alta de la entidad no se convierten en movimientos: se saltan y solo avanzan el progreso (cuotas de un plan) o la próxima fecha (recurrencias), de modo que un préstamo o una suscripción dados de alta a mitad de vida no restan del saldo los pagos ya hechos. El alta de un plan cuenta esas cuotas anteriores como pagadas y el alta o la edición de una recurrencia mueve `nextDate` a la primera ocurrencia desde el alta. Omite recurrencias pausadas, planes finalizados o completados y cuentas archivadas. El ajuste `Settings.autoRegisterPayments` —activo si falta, local y no sincronizado— permite desactivarlo desde Ajustes; en ese modo el pago se registra a mano desde el detalle del plan o de la recurrencia. Con el registro automático activo también se puede pagar por adelantado desde ese detalle y el aviso desaparece en cuanto la ocurrencia queda registrada.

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
- La cabecera de la variante sidebar muestra el título de la sección como único H1 visible en escritorio y, debajo, su subtítulo (`meta`/`description`); el encabezado del contenido no repite ninguno en `lg`. `actions` y `breadcrumbs` siguen en el contenido. La identidad de la persona se muestra una sola vez, en el pie de la sidebar o en `HeaderNav`; la cabecera no repite el avatar y conserva el buscador y el botón de avisos. El título del documento se renderiza como `<title>` de React 19, que lo eleva al head dentro del commit de la ruta y lo coloca por delante del título por defecto del layout; un `MutationObserver` reaplica el valor si Next lo sobrescribe después, así no se queda en «akari · finanzas tranquilas» tras hidratar o navegar.
- El `main` añade 24 px de padding superior (`pt-6`) en todos los breakpoints para separar el primer bloque del contenido del borde inferior de la cabecera.
- La navegación principal tiene cuatro destinos en todas las variantes: Resumen, Movimientos, Grupos y Pagos. No incluye «Cuentas»: las cuentas se abren desde el panel del resumen, el buscador global y los enlaces contextuales (detalle de movimiento, cuota, recurrencia y avisos), y las rutas `/cuentas/{id}` y `/cuentas/{id}/editar` marcan Resumen como destino activo con la lista de secciones heredadas de `NavItem`. La barra inferior móvil reparte los cuatro destinos en dos columnas a cada lado del botón central de alta de movimiento.
- La campana del shell despliega un panel de avisos alimentado por `useNotifications`, que llama al selector puro `buildNotifications` y se refresca con `useLiveQuery`. Al abrirse, el panel difumina el fondo de la página con el mismo desenfoque ligero que las modales y usa una superficie translúcida; muestra en una única lista ordenada por fecha los pagos próximos o vencidos (con saldo de la cuenta y cobertura), la actividad de cuentas conjuntas (con el autor del movimiento) y las liquidaciones pendientes o recibidas del perfil «Marta». Los movimientos de cuentas conjuntas guardan `memberId`; al abrir el panel se marcan los avisos como vistos en `Settings.seenNotificationIds` y la campana solo cuenta los no vistos. Cada aviso es un enlace: los pagos abren `/cuotas/<id>` o `/recurrentes/<id>`, las cuentas y liquidaciones abren su detalle y el pie del panel ofrece «Ver todos los pagos» hacia `/pagos`. El registro del pago o la cuota se hace desde el detalle, siempre con una confirmación que muestra importe y fecha.

## Pruebas

| Capa                                         | Herramienta                                | Dónde                                |
| -------------------------------------------- | ------------------------------------------ | ------------------------------------ |
| Dominio, datos y componentes                 | Vitest + Testing Library + jest-axe        | `packages/**/*.test.ts(x)`           |
| Flujos completos, responsive y accesibilidad | Playwright + axe                           | `e2e/*.spec.ts`                      |
| Paridad de tokens                            | Vitest contra `docs/diseno/fundamentos.md` | `packages/tokens/src/tokens.test.ts` |

## Documentos relacionados

- [Nube y sincronización](./nube-supabase.md)
- [Iconos de bancos](./iconos-bancos.md)
- [Puesta en marcha](./puesta-en-marcha.md)
- [Convenciones](./convenciones.md)
- [Mapa diseño → código](./mapa-diseno-codigo.md)
- [Desviaciones y alcance diferido](./desviaciones.md)
