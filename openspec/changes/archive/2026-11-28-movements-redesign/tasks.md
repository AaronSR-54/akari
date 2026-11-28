# Tasks

## 1. Funciones puras en dominio

- [x] 1.1 Añadir `groupMovementsByDay(movements)` en `packages/domain` que devuelva grupos `{ date, movements }[]` en el orden de entrada usando la clave `YYYY-MM-DD`, sin reloj ni locale; verificar con un test unitario que cubra varias fechas, una sola fecha y lista vacía (`npm test -w @akari/domain`).
- [x] 1.2 Añadir `movementTotals(movements, accounts, fallbackCurrency)` en `packages/domain` que sume `amountMinor` con `add`/`subtract`, agrupe por divisa y devuelva gastos, ingresos y balance con signo; verificar con tests unitarios de gasto e ingreso, varias divisas, ausencia de cuenta y conjunto vacío (`npm test -w @akari/domain`).

## 2. Componentes reutilizables de UI

- [x] 2.1 Añadir `MovementList` en `packages/ui/src/data-display.tsx` y reexportarlo en `index.ts`: una sola estructura agrupada renderizada como tabla semántica en escritorio y como tarjetas con `MovementRow` en móvil, sin columna de acciones ni edición en línea; verificar con tests de `packages/ui/src/data-display.test.tsx` que comprueben cabeceras, filas, grupos y apertura de detalle en ambos layouts (`npm test -w @akari/ui`).
- [x] 2.2 Añadir `MovementSummary` en `packages/ui/src/data-display.tsx` y reexportarlo en `index.ts`: recuento, `DateRangeField` existente y rejilla de gastos/ingresos/balance por divisa con `Amount` y tokens, sin valores de espaciado arbitrarios; verificar con tests de render para una divisa, varias divisas y cero resultados (`npm test -w @akari/ui` y `npm test -w @akari/web -- design-system`).

## 3. Pantalla de movimientos

- [x] 3.1 Sustituir en `MovementsScreen` (`apps/web/src/components/pages/movements.tsx`) la tabla artesanal y la lista móvil por `MovementList`, conservando el conjunto visible, el icono de banco según `accountFilterActive` y la paginación de 10 en escritorio con «Cargar más» en móvil; verificar con `npm run typecheck` y con el test E2E de paginación y apertura de fila en `e2e/accounts-movements.spec.ts` y `e2e/movement-detail.spec.ts`.
- [x] 3.2 Calcular los totales con `movementTotals` y sustituir el bloque recuento/periodo por `MovementSummary`, manteniendo los presets y el `data-value` de `DateRangeField`; verificar con un test E2E en `e2e/accounts-movements.spec.ts` que compruebe gastos, ingresos y balance antes y después de aplicar un filtro y un periodo.
- [x] 3.3 Dibujar las cabeceras de día con etiquetas «Hoy», «Ayer» o fecha localizada (`date-fns`, locale `es`) sobre el conjunto visible, y corregir el placeholder del buscador a «Buscar por concepto» retirando el distintivo «⌘K»; verificar con un test E2E de agrupación y búsqueda y con `e2e/a11y.spec.ts` sin nuevas violaciones en tema claro y oscuro.

## 4. Verificación de integración

- [x] 4.1 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` y verificar que pasan sin errores ni warnings nuevos.
- [x] 4.2 Ejecutar `npm run e2e` completo en los tres viewports del config (desktop, tablet y mobile-web) y verificar que la legibilidad, paginación, filtros, detalle, totales y agrupación funcionan juntos; revisar el frontal con `npm run preview:worktree:status`.

## 5. Iteración de revisión visual

- [x] 5.1 Actualizar proposal, spec, design y tasks con el alcance revisado: saldo dinámico con acciones, periodo y recuento en la barra de filtros, ordenación por cabeceras, logo junto a la cuenta y categoría en cápsulas; verificar con `openspec validate movements-redesign --strict`.
- [x] 5.2 Ajustar `MovementList` en `packages/ui`: celdas de fecha vacías, cabeceras «Fecha» e «Importe» pulsables con flecha y `aria-sort`, distintivo del banco junto al nombre de la cuenta, categoría en `Badge` y `meta` opcional en `MovementRow`; verificar con `packages/ui/src/data-display.test.tsx` y `npm run typecheck`.
- [x] 5.3 Sustituir `MovementSummary` por `BalanceCard` en `packages/ui` con `label`, `balances` y `actions`, y retirar `movementTotals` y sus pruebas de `packages/domain` porque ya no se usa; verificar con tests unitarios y `npm run typecheck`.
- [x] 5.4 Reintegrar `MovementsScreen`: saldo con `aggregateBalances`/`calculateAccountBalance`, botones dentro de la tarjeta, periodo y recuento en la barra de filtros, cápsula «Orden» solo en móvil y conexión de `onSortChange`; verificar con `npm run typecheck`, `npm run lint` y E2E de filtros y ordenación.
- [x] 5.5 Actualizar y ampliar los E2E con saldo sin filtro y con filtro de cuenta, recuento junto al buscador, ordenación por cabeceras, categoría en cápsulas y logo junto a la cuenta; verificar con `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` y `npm run e2e:worktree` en los tres viewports.

## 6. Simplificación del listado

- [x] 6.1 Quitar el `<thead>` y los controles de ordenación de `MovementList` en `packages/ui` (incluido el tipo `MovementSort`), dejando solo las secciones agrupadas por día; verificar con `packages/ui/src/data-display.test.tsx` y `npm run typecheck`.
- [x] 6.2 Quitar en `MovementsScreen` el estado de ordenación, las opciones y la cápsula «Orden», y dejar un orden fijo por fecha descendente; verificar con `npm run typecheck`, `npm run lint` y E2E de filtros y paginación.
- [x] 6.3 Actualizar los E2E que usaban cabeceras o la cápsula de ordenación y ejecutar la verificación completa (`npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run e2e:worktree`) y `openspec validate movements-redesign --strict`.

## 7. Diseño en dos columnas para escritorio

- [x] 7.1 Actualizar proposal, spec y design con el layout de dos columnas en escritorio (panel izquierdo con saldo y filtros, listado derecho) y apilado en móvil/tablet; verificar con `openspec validate movements-redesign --strict`.
- [x] 7.2 Reestructurar `MovementsScreen` con una rejilla responsive: panel izquierdo estrecho con `BalanceCard` y barra de filtros vertical, columna derecha ancha con el listado agrupado y su paginación, manteniendo el estado vacío en la columna derecha; verificar con `npm run typecheck` y `npm run lint`.
- [x] 7.3 Adaptar `BalanceCard` para que en el panel estrecho apile las acciones bajo el importe sin perder el diseño a todo el ancho en móvil; verificar con `packages/ui/src/data-display.test.tsx`.
- [x] 7.4 Ajustar los E2E que comprueban la posición del saldo, el recuento y los filtros al nuevo layout y ejecutar la verificación completa (`npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run e2e:worktree`) y `openspec validate movements-redesign --strict`.

## 8. Revisión de diseño del panel lateral

- [x] 8.1 Registrar los hallazgos de la revisión con `web-design-guidelines` y actualizar proposal, spec y design con el ancho escalonado del panel y la jerarquía de acciones; verificar con `openspec validate movements-redesign --strict`.
- [x] 8.2 Escalonar el ancho del panel (`300px` en `lg`, `380px` en `xl`, `420px` en `2xl`) y dar todo el ancho al buscador del panel en `MovementsScreen`; verificar con `npm run typecheck` y `npm run lint`.
- [x] 8.3 Reestructurar `BalanceCard` con importe mayor (40 px y 52 px en `xl` mediante utilidades arbitrarias, porque los tokens tipográficos no admiten variantes responsive) y un pie de acciones con separador.

## 9. Jerarquía de acciones y recuento

- [x] 9.1 Quitar el recuento «N movimientos» de la barra de filtros y dejar el buscador a todo el ancho del panel; el recuento sigue disponible en la paginación del listado.
- [x] 9.2 Dejar solo «Añadir movimiento» como acción principal dentro de `BalanceCard` y mover «Exportar CSV» debajo del listado como acción secundaria (`tertiary`, `sm`).
- [x] 9.3 Actualizar spec, diseño y E2E (sin recuento junto al buscador, exportación bajo la lista) y ejecutar la verificación completa (`npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run e2e:worktree`) y `openspec validate movements-redesign --strict`.

## 10. Fila sin cuenta y filtros sin huecos

- [x] 10.1 Quitar el nombre de la cuenta y su columna de `MovementList`, mover el distintivo del banco al concepto en tabla y en `MovementRow`, y ajustar el `colSpan` de la cabecera de día a 3; verificar con `packages/ui/src/data-display.test.tsx` y `npm run typecheck`.
- [x] 10.2 Organizar los cuatro selectores de la barra de filtros en una rejilla de dos columnas con anchos iguales en móvil y `lg`, conservando `flex-wrap` en tablet, para eliminar las filas huérfanas; verificar con capturas en 390/768/1440 px.
- [x] 10.3 Actualizar spec, diseño y E2E (logo junto al concepto, sin etiqueta de cuenta, filtros en rejilla) y ejecutar la verificación completa (`npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run e2e:worktree`) y `openspec validate movements-redesign --strict`.

## 11. Scroll global, panel fijo y sin paginación

- [x] 11.1 Quitar el separador de «Exportar CSV» y alinear las flechas de los selectores al borde derecho de la cápsula; verificar con `npm run typecheck`, `npm run lint` y E2E de filtros.
- [x] 11.2 Quitar la paginación y el «Cargar más»: `MovementList` recibe el conjunto filtrado completo y se elimina el estado de página y sus reseteos; verificar con `npm run typecheck` y E2E.
- [x] 11.3 Sustituir la altura fija y el scroll interno por scroll global de página y hacer el panel izquierdo `lg:sticky lg:top-5 self-start`; verificar con capturas y un E2E que compruebe el panel fijo al desplazarse.
- [x] 11.4 Actualizar spec, diseño y E2E y ejecutar la verificación completa (`npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run e2e:worktree`) y `openspec validate movements-redesign --strict`.

## 12. Saldo alineado y mask-image del listado

- [x] 12.1 Alinear el borde superior de `BalanceCard` con el del listado en escritorio usando `lg:top-5` en el panel sticky (el contenedor de scroll del shell empieza 96 px por encima del panel); verificar con capturas y E2E de posición.
- [x] 12.2 Enmascarar el contenedor de scroll del shell en `/movimientos` con un `mask-image` de degradado en los bordes del viewport, solo en `lg` y desactivado mientras haya un modal `aria-modal="true"` abierto; verificar con E2E de `mask-image` y capturas al desplazarse.
- [x] 12.3 Actualizar spec y design con la alineación y el mask, y ejecutar la verificación completa (`npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run e2e:worktree`) y `openspec validate movements-redesign --strict`.

## 13. Tarjeta plana y etiquetas de día fijas

- [x] 13.1 Quitar las líneas entre filas y las franjas de día en `MovementList`, conservando la card de panel estándar (borde y redondez) con un interior `bg-surface-default` continuo; verificar con E2E de fondo y borde y capturas en los tres viewports.
- [x] 13.2 Hacer `sticky` la etiqueta de cada día solo en móvil, dentro de su propio grupo y con el fondo de la tarjeta; dejar la tabla de escritorio/tablet con una única tabla y etiquetas en flujo normal; verificar con un E2E móvil que compruebe que la etiqueta queda fija mientras sus movimientos suben.
- [x] 13.3 Actualizar spec y design y ejecutar la verificación completa (`npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run e2e:worktree`) y `openspec validate movements-redesign --strict`.

## 14. Mejoras del escritorio tras revisión

- [x] 14.1 Mostrar «Limpiar filtros» bajo la rejilla cuando `hasFilters`, aunque haya resultados, reutilizando `clearFilters`; verificar con E2E que aparece, limpia y desaparece.
- [x] 14.2 Reforzar la etiqueta de día en tabla y tarjetas (`text-ui-12-strong`, `text-text-primary`, más espacio superior) y verificar con E2E de tipografía.
- [x] 14.3 Quitar el degradado superior del `mask-image` y dejar solo el inferior; verificar con capturas y E2E.
- [x] 14.4 Actualizar spec y design y ejecutar la verificación completa (`npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run e2e:worktree`) y `openspec validate movements-redesign --strict`.

## 15. Ajustes finales de tarjeta y franjas

- [x] 15.1 Mostrar el `BankIcon` de la cuenta filtrada en la esquina superior derecha de `BalanceCard` mediante un prop `icon`, conservando el título «Saldo de <cuenta>»; verificar con tests unitarios y E2E de posición.
- [x] 15.2 Quitar el separador entre importe y «Añadir movimiento», y ocultar ese botón en móvil; verificar con E2E por viewport.
- [x] 15.3 Dar fondo `surface-sunken` a las etiquetas de día, centrarlas verticalmente en una franja de 32 px y quitar el padding de la card móvil para que lleguen a los bordes; verificar con E2E de fondo y tipografía.
- [x] 15.4 Retirar el `mask-image` del contenedor de scroll y su attribute de apoyo; verificar con E2E y capturas.
- [x] 15.5 Actualizar spec y design y ejecutar la verificación completa (`npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run e2e:worktree`) y `openspec validate movements-redesign --strict`.

## 16. Filtros dentro del saldo en móvil

- [x] 16.1 Extraer los controles de filtro a un único JSX y renderizarlos dentro de `BalanceCard` mediante un prop `filters` en móvil (`md:hidden`), manteniendo el bloque original del panel en escritorio (`hidden md:block`); verificar con test unitario y E2E de pertenencia a la tarjeta.
- [x] 16.2 Ajustar los selectores E2E por `getByLabel` para que ignoren la instancia oculta; verificar con la suite completa.
- [x] 16.3 Actualizar spec y design y ejecutar la verificación completa (`npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run e2e:worktree`) y `openspec validate movements-redesign --strict`.

## 17. Signo del saldo y alineación del logo

- [x] 17.1 Quitar el signo explícito (`+`) del importe de `BalanceCard` tanto en el saldo total como al filtrar por cuenta; verificar con tests unitarios y E2E con y sin filtro.
- [x] 17.2 Alinear el `BankIcon` del saldo con la línea del título (`top-2.5`) y verificar con E2E que su centro vertical coincide con el de la etiqueta.
- [x] 17.3 Actualizar spec y design y ejecutar la verificación completa (`npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run e2e:worktree`) y `openspec validate movements-redesign --strict`.

## 18. Franja de día acolchada y redondeada (versión final)

- [x] 18.1 Restaurar la tabla dentro de una única `Card` (`data-movements-list`) con un `tbody` por día, sin `thead` de columnas; dar a la franja un div interior con margen horizontal y radio `rounded-xl` acoplados a la tabla, igualar la separación vertical a la horizontal (20 px), padding que alinee la etiqueta con el concepto, y redondear también el hover de las filas; verificar con E2E de estilos, alineación y hover.
- [x] 18.2 Descartar la card por día y el timeline evaluados en esta iteración, y actualizar los E2E que dependían de `data-day-card`.
- [x] 18.3 Actualizar spec y design y ejecutar la verificación completa (`npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run e2e:worktree`) y `openspec validate movements-redesign --strict`.

## 19. Buscador, filtros en modal y saldo compacto en móvil

- [x] 19.1 Dejar en móvil solo el buscador ampliado y un botón «Filtros» a su derecha dentro de la tarjeta de saldo; mover periodo, tipo, categoría, cuenta y «Limpiar filtros» a una `BottomSheet` titulada «Filtros» con cierre «Ver movimientos», sin tocar escritorio ni tablet.
- [x] 19.2 Compactar la tarjeta al hacer scroll en móvil en una barra fija bajo la cabecera con el importe a la izquierda, sin filtros y con el saldo calculado al inicio del día visible mediante `aggregateBalances`/`calculateAccountBalance` hasta el día anterior.
- [x] 19.3 Actualizar E2E de filtros móviles, saldo compacto y logos; actualizar spec y design y ejecutar la verificación completa (`npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run e2e:worktree`) y `openspec validate movements-redesign --strict`.

## 20. Etiqueta de día en flujo normal

- [x] 20.1 Quitar el `sticky` de la franja de día en móvil para que se desplace con el listado; el saldo compacto pasa a ser el único contexto fijo durante el scroll.
- [x] 20.2 Cambiar la detección del día visible: usar la última franja cuyo borde superior ha cruzado la línea de la barra compacta, en lugar de la franja fija en pantalla.
- [x] 20.3 Sustituir el E2E de etiqueta fija por uno que compruebe que la etiqueta sube con el scroll, verificar que el saldo compacto cambia entre días y actualizar spec, design y tasks.

## 21. Cajas por día en escritorio

- [x] 21.1 Separar cada día en su propia `Card` (`data-day-card`) dentro de `MovementList` en escritorio, con la etiqueta del día como encabezado de texto fuera de la caja, `pl-4` y sin chip; móvil conserva la tarjeta única con franjas.
- [x] 21.2 Pasar la categoría a texto secundario (`text-ui-11 text-text-secondary`, sin cápsula) justo debajo del concepto, sin separación vertical y alineada con su inicio (`ml-10`), y eliminar la columna de categoría, los márgenes inline y el radio de las celdas en hover, dejando dos columnas (concepto e importe) con `pl-6`/`pr-6`.
- [x] 21.3 Ampliar el icono del banco a 32 px en escritorio mediante el segundo parámetro de `renderAccountIcon` (móvil mantiene 24 px).
- [x] 21.4 Actualizar tests unitarios, E2E, spec y design; verificar con `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run e2e:worktree` y `openspec validate movements-redesign --strict`.

## 22. Saldo suelto, etiqueta de dashboard y acciones sobre la lista

- [x] 22.1 Sacar el saldo de la caja en escritorio (`bareOnDesktop`): sin borde, fondo ni padding, importe grande arriba y etiqueta debajo con la misma separación que el dashboard.
- [x] 22.2 Renombrar la etiqueta a «Saldo Actual» (o «Saldo Actual de <cuenta>»), añadir la fecha actual con `formatFullDate()` en cursiva y fijar 13 px / peso 600 con valores arbitrary de Tailwind (la clase `text-ui-13-strong` no admite `md:`).
- [x] 22.3 Mover «Exportar CSV» y «Añadir movimiento» a una fila alineada a la derecha encima del listado, fuera de la tarjeta del saldo y del pie de la lista.
- [x] 22.4 Actualizar E2E, spec y design; verificar con `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run e2e:worktree` y `openspec validate movements-redesign --strict`.

## 23. Calendario directo, tarjeta de filtros y ajustes finales

- [x] 23.1 Sustituir el control «Periodo» por el `Calendar` de rango directamente bajo los filtros, dentro de una `Card` que agrupa buscador, selectores y calendario; «Limpiar filtros» queda fuera de la tarjeta.
- [x] 23.2 Quitar el gap del contenido principal, fijar el panel izquierdo en `lg:top-0`, alinear la primera tarjeta de día con la tarjeta de filtros, y eliminar `pt-6`/`pb-24` del `main` de la shell.
- [x] 23.3 Aplicar `p-3` en las celdas y el hover en el `tr` (el navegador ignora padding en `tr`), con `overflow-hidden` en la tarjeta del día para recortar el hover; eliminar los divs vacíos del saldo.
- [x] 23.4 Actualizar E2E, spec y design; verificar con `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run e2e:worktree` y `openspec validate movements-redesign --strict`.

## 24. Regla «1 logo, 2 frases» en la fila de escritorio

- [x] 24.1 Sacar el distintivo del banco del `span[data-concept]` y dejarlo como columna propia, con el concepto y la categoría apilados en un único bloque que comparte borde izquierdo; el logo sigue oculto con filtro de cuenta.
- [x] 24.2 Actualizar el test unitario (logo hermano del bloque de texto, concepto y categoría hermanos entre sí) y el E2E (categoría alineada con el concepto, sin el desplazamiento de 40 px del icono).
- [x] 24.3 Actualizar design y ejecutar la verificación completa (`npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run e2e:worktree` y `openspec validate movements-redesign --strict`).

## 25. Acciones sobre la lista, padding y shell

- [x] 25.1 Colocar «Exportar CSV» y «Añadir movimiento» justo encima de la lista, dentro del mismo contenedor que la encabeza.
- [x] 25.2 Ajustar el padding de las celdas a `p-4` y la altura interna a `h-10` para mantener filas de 64 px; corregir la alineación de la primera tarjeta en `lg` con un espaciador `lg:mt-[23px] xl:mt-[41px]`.
- [x] 25.3 Quitar `pt-6`, `pb-24` y `lg:overflow-clip` del contenedor global, compensando la barra inferior con un espaciador móvil `h-24`.
- [x] 25.4 Reescribir el E2E obsoleto de «Periodo» para usar el calendario directo, actualificar alturas/padding y verificar la alineación a 1100 px; ejecutar la verificación completa.

## 26. Filtro de cuenta en la etiqueta del saldo

- [x] 26.1 Añadir la variante `bare` a `SelectControl` y exportar `SelectLabel` para un selector en línea sin caja.
- [x] 26.2 Sustituir «Saldo Actual» por «Todas las cuentas ▾» bajo el importe en escritorio y tablet (`labelControl` en `BalanceCard`), ocultando el selector de cuenta duplicado en la tarjeta de filtros; móvil conserva la etiqueta con fecha.
- [x] 26.3 Retirar el logo separado del saldo al filtrar por cuenta, porque el nombre en el desplegable ya incluye el distintivo.
- [x] 26.4 Actualizar tests unitarios, E2E, spec y design; verificar con `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run e2e:worktree` y `openspec validate movements-redesign --strict`.

## 27. Etiquetas de filtro y estado vacío

- [x] 27.1 Añadir `placeholder` a `SelectControl`/`SelectPill` para mostrar «Tipo» y «Categorías» cuando no hay selección, conservando los valores en el listbox.
- [x] 27.2 Alinear el estado vacío con la tarjeta de filtros y estirarlo al alto restante en escritorio (`lg:mt-[43px]`, `!mx-0 !max-w-none w-full`, min-height por breakpoint).
- [x] 27.3 Actualizar E2E (textos de los disparadores, alineación y alto del estado vacío), spec y design; verificar con `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run e2e:worktree` y `openspec validate movements-redesign --strict`.

## 28. Estilo de escritorio en móvil

- [x] 28.1 Reutilizar `renderGroups` en ambos layouts de `MovementList` para que móvil use tarjetas por día y filas con logo + dos frases, sin franjas ni cápsulas.
- [x] 28.2 Añadir el buscador a la hoja inferior de filtros, con el mismo orden y estilo que el panel de escritorio.
- [x] 28.3 Renombrar `bareOnDesktop` a `bare` y aplicar el saldo sin caja con el selector de cuenta bajo el importe en todos los anchos.
- [x] 28.4 Actualizar unit tests, E2E (incluido `chooseOption` para priorizar el diálogo abierto), spec y design; verificar con `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run e2e:worktree` y `openspec validate movements-redesign --strict`.

## 29. Card fija del dinero al hacer scroll

- [x] 29.1 Convertir la barra compacta en una card fija en `top-0`, `inset-x-0`, más alta que la cabecera (`min-h-24`), con redondez solo abajo, fondo opaco y `elevation-2`, con el dinero arriba y la fecha del día visible debajo como único contenido.
- [x] 29.2 Ocultar el logotipo y el fondo de la cabecera móvil al compactar, conservando los botones «Buscar» y de perfil superpuestos a la card mediante `data-compact-balance` en `html`.
- [x] 29.3 Actualizar el E2E del saldo compacto (ancho completo, radio inferior, botones visibles, etiqueta sin «Saldo Actual») y la spec/design.
- [x] 29.4 Verificar con `openspec validate movements-redesign --strict`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` y `npm run e2e:worktree`.

## 30. Tarjeta de filtros en móvil

- [x] 30.1 Agrupar buscador y «Filtros» en una `Card` sobre el listado en móvil, sacando el buscador del saldo; «Exportar CSV» pasa al hero y «Añadir movimiento» queda solo en el botón flotante.
- [x] 30.2 Quitar el selector de cuenta de la hoja inferior de filtros; la cuenta se elige solo desde el desplegable bajo el saldo.
- [x] 30.3 Actualizar E2E (tarjeta móvil, hoja sin cuenta, filtrado por cuenta desde el saldo) y la spec/design.
- [x] 30.4 Verificar con `openspec validate movements-redesign --strict`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` y `npm run e2e:worktree`.

## 31. Hero móvil y estado final del scroll

- [x] 31.1 Mostrar el hero «Movimientos» también en móvil con `text-ui-28-bold` y `mt-2`, con «Exportar CSV» a la derecha como `Button` (`variant="secondary"`, `size="sm"`) con `IconDownload`, al estilo de las acciones del dashboard.
- [x] 31.2 Restaurar que, al hacer scroll en móvil, se oculte el logotipo de la cabecera y se conserve la card fija del dinero en `top-0`, con «Buscar» y el perfil visibles sobre ella.
- [x] 31.3 Usar el mismo `IconDownload` en el acceso «Exportar» del dashboard y corregir el E2E del hero móvil que esperaba ausencia del título.
- [x] 31.4 Verificar con `openspec validate movements-redesign --strict`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` y `npm run e2e:worktree`.

## 33. Filtros sin card y hoja de cuenta sobre la navegación

- [x] 33.1 Dejar el buscador y «Filtros» del estado inicial en una fila sin `Card`, y mantenerlos dentro de la card compacta al hacer scroll, con fecha → importe → cuenta → filtros.
- [x] 33.2 Portalizar `Modal` a `document.body` para que la hoja «Cuenta» abierta desde la card compacta no quede por debajo de la navegación inferior.
- [x] 33.3 Actualizar E2E (orden de la card, ausencia de card en la fila inicial, z-index del diálogo) y la spec/design.
- [x] 33.4 Verificar con `openspec validate movements-redesign --strict`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` y `npm run e2e:worktree`.

## 34. Fade de entrada más suave

- [x] 34.1 Alargar `compact-balance-in` a `var(--motion-slow)` (280 ms) con `cubic-bezier(0.22, 1, 0.36, 1)`, manteniendo el fade de opacidad `0 → 1`, sin desplazamiento y sin animación con `prefers-reduced-motion`.
- [x] 34.2 Reflejar la decisión en el design del change y verificar con `openspec validate movements-redesign --strict`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` y `npm run e2e:worktree`.

## 35. Calendario con el estilo de los filtros

- [x] 35.1 Envolver el `Calendar` de filtros en un contenedor con `rounded-xl border border-border-subtle bg-surface-default p-3`, igual fondo y borde que buscador y cápsulas, compartido por escritorio y móvil.
- [x] 35.2 Añadir E2E que compara fondo y borde del calendario con los del selector «Tipo» en ambos anchos, y actualizar spec/design. Estabilizar además el test de avisos esperando a que los pendientes iniciales queden marcados como vistos antes de crear el movimiento nuevo.
- [x] 35.3 Verificar con `openspec validate movements-redesign --strict`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` y `npm run e2e:worktree`.

## 36. Filtros con el estilo de las cards de cuentas

- [x] 36.1 Conservar la tarjeta de filtros de escritorio con `padding="sm"` y pasar buscador, «Tipo», «Categorías» y calendario a `bg-surface-sunken` sin borde y con `rounded-xl`, como las cards de cuentas del dashboard.
- [x] 36.2 Quitar el padding interior del contenedor del calendario para que la rejilla llegue a los bordes de su card, y exponer `data-filters-panel` para los E2E de alineación.
- [x] 36.3 Actualizar spec, design y E2E del calendario, y verificar con `openspec validate movements-redesign --strict`, `npm run typecheck`, `npm run lint` y `npm run e2e:worktree`.

## 37. Entrada desde arriba e importe mayor en la card fija

- [x] 37.1 Añadir a `compact-balance-in` un `translateY(-8px) → 0` junto al fade de opacidad, para que la card entre ligeramente desde arriba; mantener `--motion-slow`, la curva `cubic-bezier(0.22, 1, 0.36, 1)` y la desactivación con `prefers-reduced-motion`.
- [x] 37.2 Subir el importe de la card compacta a `text-ui-24-bold` y ajustar `COMPACT_BALANCE_LINE` a 164 px, la nueva altura medida de la card.
- [x] 37.3 Actualizar design/tasks y verificar con `openspec validate movements-redesign --strict`, `npm run typecheck`, `npm run lint` y `npm run e2e:worktree`.

## 38. Hoja de filtros móvil más alta y sin buscador

- [x] 38.1 Quitar el buscador de la hoja «Filtros» de móvil; queda en la fila sobre el listado.
- [x] 38.2 Fijar la hoja a `h-[calc(100dvh-64px)]` con `!max-h` para que suba hasta la altura de la cabecera móvil, y fijar «Ver movimientos» al pie del `Modal` con `mt-auto sticky bottom-0` y fondo opaco.
- [x] 38.3 Actualizar E2E (sin buscador en la hoja y altura > 90 % del viewport), spec y design; verificar con `openspec validate movements-redesign --strict`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` y `npm run e2e:worktree`.

## 39. Hoja de cuenta con la misma altura

- [x] 39.1 Aplicar a la hoja «Cuenta» de móvil (`SelectControl` con `variant="bare"`) la misma altura que la de filtros, `h-[calc(100dvh-64px)]` y `!max-h`, para que suba hasta la cabecera; los selectores de tipo y categoría conservan su altura automática.
- [x] 39.2 Añadir E2E que comprueba la posición superior de la hoja «Cuenta» y actualizar spec/design; verificar con `openspec validate movements-redesign --strict`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` y `npm run e2e:worktree`.

## Workflow follow-up

- Ejecutar `npm run preview:worktree:stop`, archivar el change, commitear solo su alcance, publicar la rama y abrir la PR con `gh pr create --base main` sin mergear.
- Ejecutar `node scripts/kan-sync.mjs done movements-redesign --pr <url>` y esperar a que una persona confirme el merge antes de `node scripts/kan-sync.mjs cleanup movements-redesign`.
