# Design

## Context

Ver `proposal.md` para la motivación. El estado actual que condiciona la solución:

- `AppShell` ya calcula `contentScrolled` con `useScrollFade` a partir del scroll de `[data-shell-scroll]`, con umbral de 8 px y reinicio en cada cambio de ruta. `MobileTopBar` ya lo consume para ocultar el logo y mostrar la píldora.
- `DesktopHeader` es `fixed`, mide `h-header` (72 px) y el contenido de `main` empieza en `y = 72` en `lg` (16 px de marco + 56 px de separación superior) y en `y = 56` en `md`, 16 px por debajo del borde de la cabecera. Antes montaba una capa `backdrop-blur-xl` con `elevation-1`.
- `MobileTopBar` es una barra `h-14` (56 px) con el logo alineado por su caja y un grupo de acciones `fixed top-3` de 52 px de alto. La caja del logo queda centrada a 28 px, pero el wordmark escalado al 80 % desde la esquina inferior izquierda se dibuja entre 16 y 48 px (centro 32 px), mientras el grupo de acciones se dibuja entre 12 y 64 px (centro 38 px).
- Los tokens disponibles cubren `size/header`, `size/content-offset`, `size/content-offset-expanded`, la escala de espaciado y `elevation-1/2/3`. No hace falta añadir tokens.

## Goals / Non-Goals

**Goals:**

- Una sola fuente de verdad para el estado «hay scroll»: la píldora móvil sigue usando `contentScrolled`; la cabecera de escritorio no necesita estado porque es siempre transparente.
- Que la cabecera de escritorio sea transparente y que la separación la cree el propio contenido al desvanecerse, sin fondo, desenfoque ni sombra, y que el contenido arranque bajo la cabecera en todos los anchos de escritorio.
- Que el título siga alineado con el contenido, colapsada o fijada la sidebar.
- Que la marca o la vuelta y las acciones de la cabecera móvil compartan el centro vertical de la barra, sin tocar tamaños táctiles ni el ancho disponible.

**Non-Goals:**

- Cambiar la altura de la cabecera o la máscara del contenido móvil.
- Introducir animaciones de aparición/ocultación ligadas al scroll.
- Modificar la variante `header` (`HeaderNav`), la navegación inferior móvil o el comportamiento de la sidebar.
- Añadir tokens nuevos o valores literales de color, sombra o tamaño.

## Decisions

### El estado de scroll solo lo usa la píldora móvil

La cabecera de escritorio no recibe `contentScrolled`: al ser siempre transparente, no hay estado que alternar. `MobileTopBar` sigue leyendo `useScrollFade` para mostrar la píldora, y ninguna de las dos cabeceras registra un listener propio.

- **Por qué**: elimina el montaje y desmontaje de capas al cruzar el umbral y mantiene una sola fuente de verdad para el único elemento que cambia con el scroll (la píldora móvil).
- **Alternativas descartadas**: mantener la prop `scrolled` en `DesktopHeader` sin usarla (estado y re-renders innecesarios); un `onScroll` propio en la cabecera (estado duplicado).

### Cabecera fija con contenido sangrado

El `<header>` es `fixed inset-x-0 top-0` y transparente. El contenido se agrupa en un contenedor `relative` de altura completa con `ml-content-offset` o `ml-content-offset-expanded` y `px-8`, de modo que el título sigue empezando a 140 px y `titleCenter` se centra sobre el área de contenido, no sobre el viewport.

- **Por qué**: mantiene las coordenadas del texto y del selector de vistas; la sidebar (`z-40`) sigue por encima de la cabecera (`z-30`) y el hueco de la sidebar no recibe ninguna capa.
- **Alternativas descartadas**: conservar `left-*` y extender una superficie con un pseudo-elemento negativo (más frágil y difícil de testear); mover el título con padding dinámico (rompe la alineación con el contenido); duplicar la cabecera (dos `h1`).

### Contenido desvanecido bajo una cabecera transparente

`.content-fade-mask.content-fade-mask-desktop` aplica sobre `main` una `mask-image` que, en la variante sidebar desde `lg`, es transparente hasta el borde inferior de la cabecera (`var(--size-header)`, 72 px) y se vuelve opaca 16 px más abajo (`var(--space-4)`). Así el contenido se oculta bajo la cabecera y reaparece con un desvanecido justo debajo, sin fondo, desenfoque ni sombra. La clase de escritorio solo se monta con `sidebarMode`; en tablet y en la variante `header` la barra está en flujo y el contenido no lleva máscara.

El `main` de la variante sidebar arranca en `y = 88` (16 px del marco + `lg:pt-18`) para que el contenido quede 16 px por debajo de la cabecera de 72 px y el desvanecido caiga sobre una franja vacía en reposo. En tablet el `main` arranca 24 px bajo `HeaderNav` (`md:pt-6`), que está en flujo.

- **Por qué**: la sombra dibujaba una línea en todo el ancho, también sobre el hueco de la sidebar; el desvanecido solo actúa donde hay contenido. La máscara se suma a la clase que `main` ya usa en móvil y el degradado se mantiene por debajo del borde para que el corte deje de ser duro.
- **Alternativas descartadas**: superficie translúcida con sombra (banda y línea sobre el hueco de la sidebar); degradado que termina en el borde de la cabecera (el corte sigue siendo duro); degradado sin separación extra (atenúa el primer bloque en reposo); desplazar las columnas sticky para un desvanecido más largo (cambio de layout en varias pantallas).

### Tramo tablet con la variante header del escritorio

El shell reserva la sidebar a `lg`: entre 768 y 1023 px se usa `HeaderNav`, la misma barra superior de la variante header —marca, cuatro destinos, buscador, avisos y avatar—, montada cuando `isTablet || settings.shellMode === 'header'`. `TabletHeader` se retira: no se mantiene una segunda barra. `PageHeader` oculta su título en `lg` (`hideTitleAtLg`) para que en tablet viva en el contenido y el `main` arranca 24 px bajo la barra (`md:pt-6`) sin máscara.

- **Por qué**: una sola barra completa mantiene buscador y avisos en tablet y evita dos diseños de navegación que se desincronizan; la sidebar de 76 px y la cabecera fija de escritorio aprietan la navegación y el contenido en el ancho tablet, así que el layout de sidebar se reserva a `≥ 1024 px`, donde el marco de escritorio empieza a tener sentido.
- **Alternativas descartadas**: mantener la sidebar desde 768 (el estado anterior, con la barra y el título comprimidos); conservar `TabletHeader` (barra propia sin buscador que duplica mantenimiento y difiere del header real); duplicar navegaciones por CSS (dos `nav` activas a la vez).

### Centrado vertical de la cabecera móvil

El grupo de acciones pasa a un contenedor exterior `fixed inset-y-0 right-5 flex items-center` de 56 px; dentro se conserva la píldora compacta con `px-1 py-0.5` y 52 px de alto. Así el centro del grupo coincide con el de la barra (28 px) sin estirar la píldora. En paralelo, `NavLogo` acepta un modo de origen de escala: `bottom-left` por defecto para la sidebar y `left` para móvil y `HeaderNav`, que mantiene la escala anclada al borde izquierdo y al centro vertical. El resultado es que la caja y el wordmark del logo comparten centro con la barra.

- **Por qué**: corrige la desalineación real (logo a 32 px, acciones a 38 px, barra a 28 px) sin tocar los 44 px táctiles ni añadir desplazamientos ópticos ad hoc.
- **Alternativas descartadas**: `translate-y-1` o `top-0.5` para compensar (ajustes mágicos que se rompen al cambiar el logo); cambiar el tamaño del logo (rompe la escala unificada de la navegación); alinear por línea base (los iconos no tienen línea base comparable).

## Risks / Trade-offs

- **Contenido bajo la cabecera** → en la variante sidebar el contenido arranca 16 px por debajo de la cabecera desde `lg` y se añade una comprobación E2E de que el primer bloque queda a 88 px; en tablet arranca 24 px bajo `HeaderNav`.
- **Máscara sobre el contenedor de scroll** → `main` ya la usa en móvil; los portales (modales, avisos) se montan en `body` y no quedan afectados. Se verifica que la columna sticky conserva su contenido opaco porque el desvanecido cae sobre su separación superior.
- **Hueco de la sidebar** → al no haber superficie ni sombra, el hueco queda limpio; se verifica que la sidebar sigue opaca y legible y que el título no se mueve al fijarla.
- **Cambio compartido de `NavLogo`** → el origen de escala es opcional y la sidebar conserva `bottom-left`; móvil y `HeaderNav` usan `left` para que el glifo comparta centro vertical con la barra, y sus pruebas lo fijan.
- **Tramo tablet con `HeaderNav`** → el shell cambia de barra con `TABLET_MEDIA_QUERY` y monta `HeaderNav` también en tablet; la barra usa `md:block lg:-mt-4` para verse en ambos tramos sin duplicarse. Las pruebas de tamaño y del centro móvil se acotan a `[data-header-nav]` y `[data-mobile-top-bar]` para no mezclar variantes.
- **Título en tablet** → `PageHeader` pasa de ocultarse en `md` a hacerlo en `lg`; las páginas que envuelven su cabecera (`hidden md:block`) mantienen el título en el contenido hasta `lg` y el dashboard no duplica su saludo.
- **Área segura en móvil** → el contenedor de acciones usa el alto de la barra y no introduce un margen superior nuevo; se mantiene el comportamiento actual respecto al notch y se comprueba que no hay desbordamiento horizontal a 320 px.
- **Transición al cambiar de ruta** → la máscara es estática y no depende del scroll, así que la cabecera no parpadea al navegar; se cubre con la prueba de ida y vuelta.

## Migration Plan

Sin migración de datos ni cambios de esquema. El cambio es reversible revirtiendo los componentes y sus pruebas; no afecta a IndexedDB, Supabase ni a la copia/restauración.
