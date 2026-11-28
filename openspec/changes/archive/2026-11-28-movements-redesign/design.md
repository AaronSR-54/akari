# Design

## Context

Ver `proposal.md` para la motivación, incluida la revisión visual. Estado inicial: `MovementsScreen` (`apps/web/src/components/pages/movements.tsx`) calculaba filtros, periodo, ordenación y paginación en `useState`, dibujaba dos listados paralelos y mostraba un recuento con `HeadingMeta` junto a `DateRangeField`. La primera iteración de este change añadió un resumen de totales por divisa; la revisión lo descarta en favor de un saldo dinámico con acciones. Los datos llegan de `useMovements()` y `useAccounts()` (`useLiveQuery`); el dinero se maneja como entero `amountMinor` positivo y `type` decide el signo; la app es multidivisa y no convierte. Convención del repo: las pantallas no dibujan piezas equivalentes a las de la librería; los controles nuevos van en `packages/ui` con pruebas. El guard `apps/web/src/design-system.test.ts` prohíbe espaciados arbitrarios. No se tocan `docs/diseno/`, `design/` ni `openspec/specs/diseno/*`.

## Goals / Non-Goals

**Goals:**

- Un solo componente de listado que produzca la misma fila en escritorio y móvil, agrupada por día y sin fecha repetida.
- Orden fijo por fecha descendente, sin encabezados ni controles de ordenación.
- Tarjeta de saldo dinámico con «Añadir movimiento» como acción principal; «Exportar CSV» como acción secundaria bajo el listado.
- Barra de filtros con periodo y búsqueda, sin recuento, sin paginación y sin perder accesibilidad.

**Non-Goals:**

- Cambiar modales de alta, edición y detalle, exportación CSV ni persistencia de filtros en URL.
- Añadir edición en línea, columna de acciones o conversión de divisas.
- Tocar IndexedDB, Supabase, `SCHEMA_VERSION` ni casos de uso de mutación.
- Rediseñar el dashboard, el detalle de cuenta u otras pantallas.

## Decisions

### 1. Un componente, dos layouts presentacionales

`MovementList` en `packages/ui/src/data-display.tsx` construye una sola vez las secciones por día (`groupMovementsByDay`) y las dibuja como tabla semántica bajo `hidden md:block` y como tarjetas bajo `md:hidden`, con un prop `layout` para instanciar solo una rama. Ambas reciben el conjunto filtrado completo; el bloque inactivo queda fuera del árbol de accesibilidad por `display: none`. La fila de escritorio conserva tipografía de 11/13/14 px y altura de 64 px.

- **Alternativa descartada**: un único DOM con CSS grid que se transforme en tarjetas; rompe la semántica de tabla y los selectores E2E.
- No hay columna de fecha: las filas empiezan por el concepto para que quede alineado con la etiqueta del día. La cabecera de cada grupo usa `colSpan={3}` sobre las columnas Concepto, Categoría e Importe.

### 2. Sin encabezados ni ordenación

Se elimina el `<thead>` de la tabla y cualquier control de ordenación. `MovementList` ya no recibe `sort` ni `onSortChange`, y `MovementsScreen` aplica un único comparador fijo por fecha descendente dentro del `useMemo` del conjunto filtrado. Las secciones por día aportan la contextualización que antes daba la columna de fecha. En móvil desaparece también la cápsula «Orden».

- **Alternativa descartada**: mantener las cabeceras interactivas. La revisión las considera innecesarias y pide simplificar la tabla.

### 3. Tarjeta de saldo dinámico

Se retira `MovementSummary` y su apoyo `movementTotals` (ya no hay totales de la selección). En su lugar, `BalanceCard` en `packages/ui` recibe `label`, `balances: Money[]` y `actions: ReactNode`, y pinta un importe por divisa con `Amount` de gran tamaño, más las acciones en la misma tarjeta. Sin filtro de cuenta se usa `aggregateBalances(activeAccounts, movements, todayKey)`; con filtro se usa `calculateAccountBalance(account, movements, todayKey)`. Ambas son funciones puras ya existentes en `packages/domain`, así que no se añade lógica de dinero a la pantalla.

- **Alternativa descartada**: sumar los movimientos filtrados. El saldo es una propiedad de las cuentas, no del conjunto visible, y cambiaría con cada filtro de concepto o categoría.
- **Alternativa descartada**: una sola cifra global. La app es multidivisa y no convierte.

### 4. Barra de filtros

`DateRangeField variant="pill"` pasa al grupo de filtros de `MovementsScreen`, junto a tipo, categoría y cuenta. Se retira el recuento `N movimientos` que había junto al `SearchField`, y con la paginación desaparece también el único sitio donde se mostraba: el buscador ocupa todo el hueco y la pantalla no muestra recuento. Se elimina el `SelectPill` de ordenación en todos los viewports. El estado de los filtros no se persiste en URL, como hasta ahora.

### 5. Distintivo del banco y categoría en la fila

La fila ya no muestra el nombre de la cuenta: se elimina la columna «Cuenta» de la tabla y la cabecera de día pasa a abarcar tres columnas (Concepto, Categoría, Importe). El `renderAccountIcon` se usa en el botón del concepto, antes del texto, tanto en la tabla como en `MovementRow` (con `iconTone="plain"`). El `meta` de la fila móvil queda reducido a la cápsula de categoría (`Badge`), que también se pinta en la tabla. La regla de ocultar el logo cuando hay filtro de cuenta se conserva para no duplicar información.

### 6. Panel lateral en escritorio

En escritorio (`lg`, ≥1024 px) la pantalla se reparte en dos columnas: la izquierda reúne `BalanceCard` y la barra de filtros en un `Stack`, y la derecha contiene el listado agrupado completo y el estado vacío. El ancho del panel crece por escalones —`300px` en `lg`, `380px` en `xl`, `420px` en `2xl`— para que el importe y los filtros respiren sin robar espacio al listado. En móvil y tablet (`<lg`) todo sigue apilado en una sola columna, de modo que el contenido y las acciones no cambian, solo su disposición.

La barra de filtros vuelve a disponerse en columna dentro del panel (`lg:flex-col lg:items-stretch`), con el buscador a todo el ancho (`lg:w-full`). Los cuatro selectores (periodo, tipo, categoría y cuenta) forman una rejilla de dos columnas con anchos iguales: `grid grid-cols-2` en móvil y `lg` —donde se restaura con `lg:grid` tras el `md:flex` de tablet— y `flex flex-wrap` solo en tablet, donde hay espacio de sobra. Así se evitan las filas huérfanas y los huecos irregulares del wrap anterior.

- **Alternativa descartada**: partir solo la cabecera en dos columnas y dejar el listado a todo el ancho. No resuelve la lectura del listado, que es el contenido principal.
- **Alternativa descartada**: dos columnas de tarjetas de movimientos. Rompe la agrupación por día, que es la clave del rediseño.

### 7. Ajuste visual menor

El buscador mantiene el placeholder «Buscar por concepto» y `showShortcut={false}` en esta pantalla: el atajo ⌘K global abre `SearchDialog`, no este campo.

### 8. Revisión con Web Interface Guidelines

Una revisión con la skill `web-design-guidelines` señaló que el panel fijo de 300 px comprimía el importe y obligaba a apilar dos botones sin jerarquía, que el recuento en `text-ui-10` era poco legible y que la disposición de `BalanceCard` dependía del viewport en lugar del contenedor. En consecuencia:

- El panel crece por escalones (`300`/`380`/`420` px) y el importe usa `text-[40px]` con salto a `text-[52px]` en `xl`. Se usan valores arbitrarios de Tailwind porque los tokens tipográficos se emiten como clases CSS estáticas y no admiten variantes `md:`/`xl:`.
- `BalanceCard` deja el importe y «Añadir movimiento» sin separador entre ellos; el botón ocupa todo el ancho del panel pero va en línea cuando la tarjeta usa todo el ancho (`sm:w-auto lg:w-full`).
- Se elimina el recuento del buscador y «Exportar CSV» baja bajo el listado como `Button variant="tertiary" size="sm"`, alineado a la derecha y sin separador.

- **Alternativa descartada**: usar container queries para decidir la disposición de la tarjeta. El breakpoint del panel es conocido y las clases responsive bastan sin añadir configuración.

### 9. Scroll global y panel lateral fijo

Se retira la paginación de 10 y el «Cargar más»: `MovementList` recibe siempre el conjunto filtrado completo y el desplazamiento es el del contenedor de scroll del shell (`main[data-shell-scroll]` en escritorio, `window` por debajo de `lg`), sin contenedores propios con `overflow-y-auto` ni alturas fijas. En escritorio (`lg`) el `Stack` del panel izquierdo lleva `lg:sticky lg:top-5 self-start`, de modo que saldo y filtros siguen visibles y su borde superior coincide con el del listado. El pie «Exportar CSV» queda justo bajo la lista, sin borde separador, y las flechas de los selectores se alinean al borde derecho con `justify-between` en las cápsulas.

- **Alternativa descartada**: altura fija con scroll interno. Genera doble scroll (página y tarjeta) y deja grandes huecos cuando el filtro reduce los resultados; el scroll global con panel sticky mantiene el contexto sin scroll anidado.
- **Alternativa descartada**: `mask-image` en el contenedor de scroll. Se probó con fade en ambos bordes y solo en el inferior, pero añadía un desvanecido artificial bajo la cabecera y sobre la card; se retira por completo.

### 10. Tabla en una card con franjas redondeadas

El listado vuelve a una única `Card` con el formato estándar de la app (borde, `rounded-xl` y `bg-surface-default`) y una tabla semántica sin `thead` de columnas, con `border-spacing-0` para que el fondo de una fila sea continuo. Cada día es un `tbody` cuya primera fila es una franja con fondo `surface-sunken` que ocupa todo el ancho. La franja lleva un div interior con `mx-3 rounded-xl bg-surface-sunken px-6 py-3.5`: el margin va dentro de la celda porque los navegadores ignoran `margin` en celdas de tabla, el radio `rounded-xl` (20 px) coincide con el de la card y el padding interior (`px-6`) deja el texto del día cerca del borde izquierdo de la franja. Horizontalmente la franja se separa 12 px (`mx-3`) y la etiqueta no se alinea con el concepto de los movimientos: cada uno tiene su propio margen. Verticalmente se distingue el día propio del siguiente: la celda lleva `pt-3 pb-1`, así que hay 4 px hasta los movimientos del día y 12 px hasta la franja del día siguiente. El hover de las filas no pinta las celdas: cada celda contiene un div interior con `h-16`, que es el que recibe `group-hover:bg-surface-sunken`. El primero lleva `ml-4 rounded-l-lg pl-4`, el central `px-3` y el último `mr-4 rounded-r-lg pr-4`; así el margen de 16 px se aplica a todo el movimiento (contenido y fondo a la vez), el fondo es continuo entre celdas y el radio se aplica al elemento que realmente pinta el fondo (no a un padre con bordes transparentes que recortaban el hover). El padding interior es de 16 px para que el movimiento se vea más dentro del día; la franja usa su propio padding (`px-6`) y no se alinea con el concepto. En móvil la franja no es sticky: se desplaza con el listado, para que el único contexto fijo durante el scroll sea la barra compacta del saldo.

- **Alternativa descartada**: una card por día. Separaba los grupos con bordes y huecos, pero cargaba la vista y rompía la continuidad del listado.
- **Alternativa descartada**: franjas sin relleno. Sin líneas entre filas, el día dejaba de distinguirse del resto.
- **Alternativa descartada**: timeline con línea vertical y puntos. Más expresiva, pero recargada para un listado financiero.
- **Alternativa descartada**: etiqueta fija también en escritorio y tablet. Con la franja dentro de la card, el borde redondeado de la card quedaba tapado.

### 11. Revisión final del escritorio

- Aparece «Limpiar filtros» como `Button variant="tertiary" size="sm"` bajo la rejilla cuando hay cualquier filtro activo, aunque queden resultados. Antes solo estaba en el estado vacío, así que había que abrir los cuatro selectores para resetear.
- La etiqueta de día pasa de 11 px con `text-text-secondary` a 12 px con `text-text-primary` y gana padding y esquinas redondeadas en su franja: sin separadores de fila, era la única jerarquía del listado y quedaba demasiado tenue.
- Se retira por completo el `mask-image` del contenedor de scroll: el desvanecido artificial no aportaba y sí alteraba la lectura de la card.

- **Alternativa descartada**: un botón de limpiar filtros siempre visible. Estorba cuando no hay filtros y añade ruido al panel.

### 12. Saldo con banco

`BalanceCard` acepta un `icon: ReactNode` opcional que se pinta en la esquina superior derecha (`absolute right-5 top-2.5` sobre una `Card relative`), de modo que su centro vertical queda alineado con la línea del título. `MovementsScreen` le pasa el `BankIcon` de la cuenta de 36 px cuando hay filtro de cuenta, y no lo pasa en caso contrario. El título conserva su forma anterior: «Saldo total» sin filtro y «Saldo de <cuenta>» al filtrar. Se retira el borde superior que separaba el importe de «Añadir movimiento», y en móvil ese botón desaparece de la tarjeta porque el alta ya está en el botón flotante de la navegación.

El importe del saldo no lleva signo explícito (`+`) ni en el agregado ni al filtrar por cuenta: `BalanceCard` deja que `Amount` use su valor por defecto (`signed: false`). El signo sigue reservado a los movimientos individuales de la lista.

- **Alternativa descartada**: fijar el título a «Saldo Total» aunque haya filtro. Se prefiere conservar el nombre de la cuenta en el texto.
- **Alternativa descartada**: `top-5` para el logo. Dejaba el distintivo por debajo de la línea del título; `top-2.5` lo alinea con ella.

### 13. Buscador y modal de filtros en móvil

En móvil la tarjeta de saldo solo muestra el buscador ampliado y, a su derecha, un botón «Filtros» sin texto (solo el icono `IconSliders`, con `aria-label="Filtros"`). Los cuatro selectores y «Limpiar filtros» viven en una `BottomSheet` titulada «Filtros», que se cierra con «Ver movimientos»; los selectores siguen abriendo sus propias hojas anidadas. En escritorio y tablet se mantiene el bloque completo fuera de la tarjeta, en el panel izquierdo. El JSX del buscador y el de los filtros avanzados se comparten entre ambos sitios; los selectores E2E filtran por visibilidad para no encontrar la instancia oculta.

- **Alternativa descartada**: dejar los cuatro filtros siempre visibles dentro de la tarjeta en móvil. Ocupaban demasiado espacio y empujaban el listado fuera de la pantalla.
- **Alternativa descartada**: ocultar también el buscador tras un botón. Se prefiere tener la búsqueda siempre a mano.

### 14. Saldo compacto con el día visible

En móvil, cuando la tarjeta de saldo sale de la pantalla (`bottom <= 56 px`, la altura de la cabecera), pasa a una barra `fixed top-14` con el importe a la izquierda y la etiqueta a la derecha. Un listener de `scroll` toma la última franja de día cuyo borde superior ha cruzado la línea de 112 px (cabecera + barra) y calcula el saldo con `aggregateBalances`/`calculateAccountBalance` hasta el día anterior, de modo que la cifra es la que había al empezar el día que llega arriba. La etiqueta lo explicita: «Saldo total al inicio del <día>» o «Saldo de <cuenta> al inicio del <día>». Al volver arriba se restaura la tarjeta completa con el saldo actual.

- **Alternativa descartada**: compactar también en escritorio. El panel lateral ya es sticky y no compite con la cabecera móvil.
- **Alternativa descartada**: mostrar el saldo a cierre del día visible. Incluía movimientos que todavía no han salido por la parte superior, así que no permitía ver el saldo de un movimiento concreto.

### 16. Saldo suelto en escritorio

En escritorio `BalanceCard` recibe `bareOnDesktop`: la `Card` pierde borde, fondo, padding y radio (`md:border-0 md:bg-transparent md:p-0 md:rounded-none`) y el bloque del importe invierte el orden con `md:flex-col-reverse md:gap-1.5`, de modo que el importe grande queda arriba y la etiqueta justo debajo, sin caja alrededor. La etiqueta dice «Saldo Actual» (o «Saldo Actual de <cuenta>») y usa `md:text-[13px] md:font-semibold` con la fecha devuelta por `formatFullDate()` en cursiva, igual que el hero del dashboard; se usan valores arbitrary de Tailwind porque `text-ui-13-strong` es una clase CSS plana que no admite el prefijo `md:`. El distintivo del banco se recoloca a la derecha (`md:top-3`) alineado con el importe. «Exportar CSV» y «Añadir movimiento» salen de la tarjeta y se agrupan en una fila `justify-end` encima del listado. En móvil el saldo conserva la tarjeta completa con la etiqueta encima del importe.

- **Alternativa descartada**: quitar la tarjeta también en móvil. La tarjeta agrupa el buscador y el botón de filtros y da contexto al saldo compacto.
- **Alternativa descartada**: dejar las acciones dentro del saldo suelto. Al quitar la caja, los botones competían con el importe; juntos y sobre el listado quedan como acciones de la lista.

### 15. Prueba de cajas por día en escritorio

En escritorio cada día se dibuja en su propia `Card` (`data-day-card`), separadas por `Stack gap={5}`, en lugar de una única tarjeta con todas las secciones. La tarjeta tiene `overflow-hidden` para que el fondo del hover se recorte con su propio `rounded-xl`. La etiqueta del día sale de la tarjeta y queda como encabezado en flujo normal (`p[data-day-group]`) con `pl-4` y sin chip ni fondo; la primera tarjeta se alinea con la tarjeta de filtros del panel izquierdo mediante un espaciador sobre el bloque que contiene las acciones y la lista (`lg:mt-[23px] xl:mt-[41px]`; el saldo crece de 86 a 104 px al llegar a `xl`). La tabla de cada caja tiene dos columnas: la celda de concepto sigue la regla «1 logo, 2 frases» en una sola fila —una columna con el distintivo del banco a 32 px (ampliado respecto a los 24 px del móvil) y otra con el concepto y la categoría apilados, compartiendo el mismo borde izquierdo (`text-ui-11 text-text-secondary`, sin `Badge`, sin `ml-10`)— y la celda del importe. El padding `p-4` se aplica en los `td` —los navegadores ignoran `padding` en `tr`— y el fondo del hover en el propio `tr`, sin radio (la redondez la recorta la `Card`); el contenido interno usa `h-10` para que la fila siga midiendo 64 px con el padding incluido. El envoltorio `div[data-movements-list]` sigue siendo único para no romper los E2E de posición. Móvil y tablet conservan la tarjeta única, el icono de 24 px, las franjas de día y la categoría en cápsula.

`renderAccountIcon` acepta un segundo parámetro opcional de tamaño (`AccountIconSize`); `MovementList` pasa 32 en la rama de escritorio y deja el valor por defecto en la móvil, de modo que el cambio no afecta a móvil ni a tablet.

### 17. Calendario y filtros en tarjeta

El control «Periodo» desaparece: el calendario de rango (`Calendar` con `range`/`onRangeChange`) se renderiza bajo los selectores dentro de la tarjeta de filtros de escritorio y dentro de la hoja «Filtros» en móvil; ya no hay presets ni botón «Aplicar». Para que se lea como un filtro más, el `Calendar` se envuelve en un contenedor (`data-calendar-filter`) con `rounded-xl border border-border-subtle bg-surface-default p-3`: el mismo fondo y borde que el buscador y las cápsulas de tipo y categoría, en lugar de quedar suelto sobre la superficie de la tarjeta o de la hoja. La envoltura vive en `MovementsScreen`, así que aplica igual a escritorio y a móvil sin tocar el `Calendar` que usan los formularios. Todos los filtros (buscador, tipo, categoría, cuenta y calendario) viven en una `Card` en el panel izquierdo («Limpiar filtros» queda fuera de la tarjeta, debajo). El contenido de la página usa `flex flex-col` sin gap entre el encabezado y la rejilla, el panel izquierdo es `lg:sticky lg:top-0`, y el `main` de la shell pierde `pt-6` y `pb-24` (conserva `md:pb-8`). `BalanceCard` ya no renderiza contenedores vacíos: el de acciones solo existe si hay acciones y el de filtros se oculta en escritorio.

- **Alternativa descartada**: mantener la etiqueta dentro de la caja como franja con fondo. Se prefiere un encabezado ligero fuera de la caja para diferenciar grupos sin pseudo-tarjetas anidadas.
- **Alternativa descartada**: conservar la columna de categoría. Como subtítulo del concepto libera ancho y elimina una columna en la tabla.

### 18. Filtro de cuenta en la etiqueta del saldo

En escritorio y tablet la etiqueta «Saldo Actual · <fecha>» se sustituye por un `SelectLabel` con `aria-label="Cuenta"` que muestra «Todas las cuentas» o el nombre de la cuenta filtrada (con su distintivo) y abre el mismo listbox de cuentas. `BalanceCard` acepta `labelControl` para inyectarlo bajo el importe (`hidden md:block`), conservando la etiqueta original en móvil (`md:hidden`). El selector de cuenta de la tarjeta de filtros queda `md:hidden` para no duplicarlo en escritorio. Al filtrar por cuenta se retira el `icon` del saldo: el nombre en el desplegable ya incluye el logo, así que no hace falta el distintivo separado en la esquina superior derecha.

### 19. Etiquetas de tipo y categoría, y estado vacío

Los selectores de tipo y categoría muestran el nombre del filtro («Tipo» y «Categorías») cuando no hay selección, en lugar del texto de la opción por defecto («Todos» / «Todas las categorías»); al elegir una opción el disparador pasa a mostrar el valor. `SelectControl` acepta un `placeholder` que se usa cuando `value` coincide con la primera opción, y `SelectPill` lo propaga sin tocar los `aria-label` ni los textos de las opciones del listbox.

En escritorio el estado vacío se alinea con la tarjeta de filtros mediante un margen superior adicional `lg:mt-[43px]` (compensa la ausencia del encabezado de día) y se estira a todo el ancho y al alto restante de la pantalla con `!mx-0 !max-w-none w-full lg:min-h-[calc(100vh-194px)] xl:min-h-[calc(100vh-212px)] lg:justify-center`.

### 20. Listado y saldo de escritorio en móvil

`MovementList` extrae el render de grupos por día (`renderGroups`) y lo reutiliza en los dos contenedores por viewport, de modo que móvil usa las mismas tarjetas por día, encabezado fuera, filas con «1 logo, 2 frases», `p-4` y distintivo de 32 px que escritorio; desaparecen las franjas con fondo y la categoría en cápsula. La hoja inferior «Filtros» incorpora también el buscador para replicar el panel de filtros de escritorio dentro del modal.

`BalanceCard` pasa de `bareOnDesktop` a `bare`: el saldo va sin borde, fondo, padding ni radio en todos los anchos, con el importe arriba y el `labelControl` (selector de cuenta) debajo también en móvil. El buscador y el botón «Filtros» siguen bajo el saldo en móvil (`md:hidden`). `chooseOption` prioriza el diálogo visible para no confundir el selector del saldo con el de la hoja de filtros.

### 21. Ajustes finales de la shell y la fila

Las acciones del listado («Exportar CSV» y «Añadir movimiento») se renderizan dentro del mismo contenedor que encabeza la lista, de modo que quedan justo encima del primer encabezado de día. El `main` de la shell pierde `pt-6` y `pb-24` (conserva `md:pb-8`); para que la barra inferior fija no tape los formularios en móvil se añade un espaciador `h-24 md:hidden` al final del `main`. También se retira `lg:overflow-clip` del contenedor raíz de la shell. En la fila de escritorio el padding de las celdas pasa a `p-4` y la altura interna baja a `h-10`, manteniendo las filas en 64 px.

### 22. Card fija del dinero al hacer scroll

La barra compacta pasa a ser una card fija en `top-0`, sin padding horizontal exterior (`inset-x-0`), con `!rounded-t-none !rounded-b-xl` y sin bordes laterales ni superiores, de modo que ocupa todo el ancho, parece colgar de la parte superior y los grupos de movimientos se desplazan tras ella como fondo. La `elevation-2` y el fondo opaco refuerzan la sensación de capa flotante. La card aloja la información y los controles en una sola columna alineada a la izquierda (detalle en la sección 32); desaparece la etiqueta larga «Saldo Actual al inicio del …». El importe sigue siendo el saldo histórico a cierre del día anterior al grupo visible, calculado en `displayBalances`.

Para que la card ocupe el lugar de la cabecera, el efecto de scroll escribe `document.documentElement.dataset.compactBalance` y dos reglas en `globals.css`: dejan el fondo y el borde de `[data-mobile-top-bar]` transparentes y aplican `visibility: hidden` solo a `[data-header-logo]`. Así desaparece el logotipo pero se conservan los botones «Buscar» y el avatar de perfil, que quedan superpuestos a la card (`z-30` de la cabecera frente a `z-20` de la card). Se usa `visibility` en lugar de `display: none` para no alterar el flujo; el atributo se limpia al volver arriba, al cambiar a escritorio y al desmontar. `MOBILE_TOP_BAR_HEIGHT` (56 px) es el umbral de compactación y `COMPACT_BALANCE_LINE` (164 px, la altura de la card con sus filtros) detecta el día visible bajo ella.

### 23. Tarjeta de filtros en móvil

En móvil el saldo deja de recibir el nodo `filters`: el buscador y el botón «Filtros» pasan a una fila sin contenedor `Card` (`data-mobile-toolbar`) situada encima del listado. El hero de «Movimientos», antes limitado a escritorio con `hidden md:block`, se muestra también en móvil con la misma tipografía (`text-ui-28-bold`) y, a su derecha, un `IconButton` con `IconDownload` para «Exportar CSV»; en escritorio el hero y sus acciones de texto siguen igual. El alta móvil sigue en el botón flotante. Las piezas específicas de móvil se renderizan condicionalmente con `isMobile` para no duplicar botones en el DOM.

La hoja inferior de filtros pierde el `SelectPill` de cuenta: el filtro por cuenta se hace únicamente desde el `SelectLabel` bajo el saldo, disponible en todos los anchos. Por tanto `chooseOption` ya no necesita abrir la hoja para cambiar de cuenta, y los E2E que filtraban por cuenta usan el desplegable del saldo. La hoja tampoco repite el buscador: queda en la fila sobre el listado, así que la hoja solo contiene tipo, categoría, calendario y «Limpiar filtros». Su panel pasa a `h-[calc(100dvh-64px)]` (con `!max-h` para vencer el `90dvh` por defecto), de modo que sube hasta la altura de la cabecera móvil, y el pie «Ver movimientos» se fija abajo: en `Modal`, el área desplazable pasa a columna flex y el `footer` usa `mt-auto sticky bottom-0` con fondo opaco, de modo que la acción queda siempre visible y el contenido scrollea por encima. El acceso rápido «Exportar» del dashboard usa el mismo `IconDownload` que el botón del hero de movimientos, en lugar del icono genérico de flechas.

### 32. Remate visual de la card compacta

En el estado compacto la card reúne, de arriba abajo, la fecha del día visible (`dayLabelFor`), el importe (`Amount`), el desplegable de cuenta (`SelectLabel`) y, con una separación `mt-3`, el buscador y el botón «Filtros» al final de la card. La variante normal del saldo y la fila de filtros se marca `invisible` mientras la card compacta está activa para no duplicar controles accesibles ni provocar saltos de layout. `COMPACT_BALANCE_LINE` pasa a 164 px, la altura real de la card, para que el día detectado sea el que asoma justo debajo de ella. El importe usa `text-ui-24-bold` para que domine la card compacta.

El `Modal` de `@akari/ui` se renderiza ahora con `createPortal` en `document.body`: dentro de la card compacta (`z-20`) su `z-50` quedaba confinado al stacking context de la card y la navegación inferior (`z-40`) tapaba la hoja «Cuenta» al abrirla tras el scroll. Al portalizar, la hoja queda por encima de la navegación en cualquier parte de la app.

La card conserva la `elevation-2` de siempre. Se probaron un degradado bajo la card y una línea de acento en el borde inferior, y ambos se descartaron: el degradado se cortaba con el overflow y la línea sobrecargaba una lectura que debe ser rápida. La aparición usa la utilidad `compact-balance-in`: parte de opacidad `0` y de `translateY(-8px)`, de modo que la card entra ligeramente desde arriba y se asienta en `top-0` mientras se desvanece. Para que la entrada sea más suave se alarga a `var(--motion-slow)` (280 ms) con una curva ease-out más amortiguada, `cubic-bezier(0.22, 1, 0.36, 1)`, y se mantiene `both`. Se desactiva con `prefers-reduced-motion`, siguiendo el patrón de `hero-chart-emerge`.

### 36. Filtros con el estilo de las cards de cuentas

En escritorio la tarjeta blanca que agrupa buscador, selectores y calendario se conserva, pero con `padding="sm"` (`p-4`) en lugar del padding por defecto, para ganar aire útil en el panel lateral. Dentro, buscador, «Tipo», «Categorías» y el contenedor del calendario toman el estilo de las cards de cuentas del dashboard (`bg-surface-sunken`, sin borde, `rounded-xl`), de modo que se leen como superficies hundidas sobre la tarjeta blanca. Al no resolver `cn` conflictos de Tailwind, las sobreescrituras de los controles de `@akari/ui` usan `!` (`!rounded-xl !border-0 !border-transparent !bg-surface-sunken`), y el calendario conserva `border-transparent` para que su borde computado coincida con el de los selectores en el E2E.

El contenedor `[data-calendar-filter]` pierde el padding interior: sin `p-3` ni `py-3`, la rejilla de días llega hasta los bordes de su card, que es lo que se ve en la hoja móvil. El panel de escritorio expone `data-filters-panel` para que los E2E de alineación no dependan de la estructura `> div > div`. La hoja inferior de móvil reutiliza los mismos nodos, así que hereda el estilo sin cambios adicionales.

### 39. Hoja de cuenta con la altura de la cabecera

En móvil el desplegable de cuenta del saldo (`SelectLabel`, variante `bare` de `SelectControl`) abre la misma `BottomSheet`, así que se le pasa la misma altura que a la hoja de filtros —`h-[calc(100dvh-64px)]` con `!max-h`— pero solo para `variant="bare"`: los selectores de «Tipo» y «Categoría» conservan su altura automática. La hoja «Cuenta» sube así hasta el borde inferior de la cabecera móvil, igual que «Filtros».

## Risks / Trade-offs

- **[E2E acoplado al markup]** Las pruebas afirman altura de fila, tipografía, recuento y posición del periodo. → Actualizar en el mismo change y ejecutar `npm run e2e` en los tres viewports.
- **[Axe y árbol de accesibilidad]** Dos layouts pueden introducir duplicados. → El layout inactivo usa `hidden` y se verifica con `e2e/a11y.spec.ts` en tema claro y oscuro.
- **[Ancho del panel en `lg`]** Con 300 px y la sidebar abierta, la tabla puede quedar justa. → El panel escala en `xl`/`2xl` y las columnas de la tabla son compactas; se revisa con capturas en los tres viewports.
- **[Saldo con filtro de cuenta]** La cuenta filtrada puede no aportar al total agregado. → Se muestra su saldo individual, tal como pide el flujo; la tarjeta cambia de etiqueta para hacerlo explícito.
- **[Doble render]** El mismo conjunto se itera dos veces, una por layout. → Aceptado: coste lineal sobre 10 filas por página.
- **[Divisas mezcladas]** La tarjeta de saldo puede mostrar varios importes. → Se agrupan por divisa con el símbolo de cada una, sin conversión.

## Migration Plan

No hay migración de datos: el cambio es de presentación y reutiliza cálculos puros existentes, sin cambios de esquema ni almacenamiento. Despliegue = merge de la PR; rollback = revertir el commit.

## Open Questions

_(Ninguna. Las decisiones que afectan a specs o a la descomposición de tareas quedan resueltas aquí.)_
