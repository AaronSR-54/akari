# Design

## Context

`Logo` (`packages/ui/src/logo.tsx`) tiene tres formas: `expanded` (`akarı` + círculo), `initial` (`ı` + círculo) y `reduced` (círculo con `a`). La forma expandida es la que da identidad a la carga: la `ı` sin punto y el círculo ámbar que hace de punto final. La app arranca en `AppShell` (`apps/web/src/components/shell/app-shell.tsx`), que hoy pinta el shell y deja un `PageSkeleton` en el `main` hasta que `ready` y `settings` están disponibles. Las páginas repiten ese patrón con `PageSkeleton` cuando `useLiveQuery` todavía devuelve `undefined`.

La animación es un momento de marca, no un indicador funcional: debe ser corta, no bloquear más de lo necesario y desaparecer en cuanto el contenido está listo. La referencia visual histórica de `docs/diseno/` no se toca; la composición se decide en código.

## Goals / Non-Goals

**Goals:**

- Contar en menos de un segundo que el punto de la `i` cae, golpea, rebota y hace crecer la palabra hasta el logo expandido.
- Que la pantalla de arranque no enseñe el shell a medio configurar y que el contenido se monte debajo para que el fundido final descubra la app ya cargada.
- Que el mismo estado de carga sustituya a los esqueletos de página sin introducir esperas perceptibles en la navegación.
- Que la animación sea accesible: `role="status"`, nombre accesible, logo decorativo oculto a lectores y versión estática con `prefers-reduced-motion`.
- Mantener el coste en CSS puro: sin librerías de animación, sin JS por frame y sin medir texto en tiempo de ejecución.

**Non-Goals:**

- Convertir la carga en un escaparate largo: el bucle dura 3,4 s y no añade golpes ni efectos nuevos; la marca se recoge y repite la misma secuencia.
- Animar el layout de las páginas ni cambiar la estructura de datos.
- Reescribir `Logo` o el componente `Skeleton` de `@akari/ui`.
- Añadir un esqueleto distinto por pantalla; esa tarjeta queda para un change posterior.

## Decisions

### 1. Composición tipográfica propia en la pantalla de carga

La pantalla no reutiliza `Logo` directamente porque necesita separar «akar», la `ı` y el punto en tres piezas animables. El escenario se compone con las mismas reglas que el logo estático: `font-weight: 700`, `letter-spacing: -0.03em` en la palabra, color `text-primary`, punto `accent-default`, `line-height: 1` y alineación por línea base. La palabra y la `ı` se separan en dos spans para poder recortar la palabra y dejar la `ı` fija como ancla.

La separación entre «akar» y la `ı` la resuelve el `letter-spacing` negativo de la palabra (como en el logo real), no un `gap`. Entre la `ı` y el punto se usa un margen pequeño en `em`, de modo que toda la geometría escala con el tamaño de fuente y no depende de píxeles.

- **Alternativa descartada:** añadir una prop `animated` a `Logo`. Mezcla una animación de web con un componente presentacional compartido con la futura app móvil y obliga a mantener dos APIs de composición.
- **Alternativa descartada:** usar una imagen o un SVG del logo. Perdería el texto real, el ajuste tipográfico y la adaptación automática al tema.

### 2. Coreografía: la pelota bota y la `ı` cae en un bote

La secuencia se divide en siete beats sobre un ciclo de 3400 ms, todos con `transform`, `opacity` y `clip-path`; no se animan `width`, `height` ni posiciones de layout. La pelota bota durante todo el ciclo con un ritmo fijo y la caída de la `ı` ocurre en uno de esos botes: la pelota marca el compás y el golpe es el núcleo.

1. **Pelota botando (todo el ciclo).** El punto bota en el suelo cada 680 ms (cinco botes por ciclo): se aplasta al tocar (`scale(1.12, 0.88)`), se estira al salir (`scale(0.97, 1.03)`) y sube 0,16 em. Los contactos caen en 20, 700, 1380, 2060 y 2740 ms; como 3400 es múltiplo exacto de 680, el bucle no rompe el ritmo.
2. **Anticipación (150–330 ms, 4,4–9,7 %).** Mientras la pelota sube en su primer bote, la `ı` se inclina 9° hacia atrás y se estira antes de vencerse (`scale(0.93, 1.07)`).
3. **Caída (330–700 ms, 9,7–20,6 %).** La `ı` cae con easing de gravedad (`cubic-bezier(0.55, 0, 1, 0.6)`) y se estira (`scale(0.88, 1.14)`); la pelota baja de su bote y las dos llegan al suelo a la vez, en el contacto de 700 ms.
4. **Contacto y aplastado (700–800 ms, 20,6–23,5 %).** La `ı` aterriza a 47° sobre la pelota —el ángulo en que el canto del tallo se apoya en su hombro superior sin atravesarla— y empuja hasta 52° comprimiéndose (`scale(1.04, 0.96)`). La pelota se aplasta (`scale(1.18, 0.82)`) y un anillo fino sale del contacto. El tallo queda por encima en el apilado para que la presión se lea. El aplastado dura ~80 ms: lo justo para leerse sin que la `ı` parezca equilibrista.
5. **Rebote (800–1122 ms, 23,5–33 %).** La pelota empuja con un ease-out fuerte y retoma su bote; la `ı` se incorpora, se pasa de la vertical hasta −12° y se bambolea 4° → −2° → 0.
6. **Crecimiento (1139–1343 ms, 33,5–39,5 %).** Solo cuando la `ı` está quieta, la palabra «akar» se revela desde la `ı` hacia la izquierda con `clip-path: inset(... 100%) → inset(... 0)`, el escenario se recentra y la palabra entra con un pequeño estirón vertical. La pelota sigue botando mientras tanto.
7. **Sostén y bucle (1343–3400 ms, 39,5–100 %).** El logo expandido se sostiene unos 880 ms con la pelota botando (contactos en 1380, 2060 y 2740 ms). Si la carga sigue, la palabra se recoge con el `clip-path` inverso, el escenario vuelve a centrar la forma compacta y quedan ~830 ms de respiro antes de la siguiente caída.

El punto final no se posiciona en absoluto: es un hijo en flujo del escenario, así que su posición horizontal coincide exactamente con la del logo expandido. La animación solo lo mueve en vertical (el bote) y lo aplasta y estira con `scale` alrededor de su base. Al cerrar el ciclo, `transform` vuelve al estado inicial y el bote continúa sin corte.

- **Alternativa descartada:** animar `left`/`top` del punto. Provoca layout en cada frame y desalinea la marca al cambiar el tamaño de fuente.
- **Alternativa descartada:** hacer crecer la palabra animando `width`. Obliga a conocer el ancho del texto o a medirlo con JS y provoca saltos de centrado. `clip-path` recorta sin cambiar el layout.
- **Decisión revisada:** la primera versión descartaba repetir la secuencia para no convertir la espera en un espectáculo. La revisión pide el bucle y luego un rebote más lento y cartoon, así que el ciclo se estira a 3,4 s: la caída, el impacto y el rebote ocupan ~1 s, el logo expandido se sostiene ~880 ms y quedan ~830 ms de respiro en compacto entre golpes. La recogida de la palabra usa el `clip-path` inverso, de modo que el reinicio no es un corte.
- **Decisión revisada (contacto):** la primera versión cartoon caía hasta 61° con un aplastado de 1,3 × 0,7 y sostenía el golpe ~140 ms. A ese ángulo el tallo cruzaba el punto por su parte ancha y el punto se leía como una lente atravesada. La versión final aterriza a 47° —el ángulo en que el canto del tallo se apoya en la hombro superior del punto—, empuja solo hasta 52°, aplasta menos y suelta antes. El crecimiento de la palabra espera a que el tallo esté quieto para que el rebote sea el único protagonista.
- **Decisión revisada (botes):** el pulso de opacidad no encajaba con la marca, así que se sustituye por botes reales. La primera versión los hacía decrecientes y muy rápidos (135–170 ms por bote) y se leían como un temblor; la final usa un bote cada 680 ms —el mismo compás que la caída y el rebote— durante todo el ciclo y coloca el golpe de la `ı` en un aterrizaje, no en el aire.

### 3. Pantalla completa en el arranque, integrada en el contenido

El arranque monta el shell y la pantalla de carga a la vez: el splash es una capa `fixed inset-0` por encima del shell, con el mismo fondo `surface-canvas` que la aplicación y sin decoración añadida, para que el paso del splash al contenido no cambie el color. El shell queda `inert` y `aria-hidden` mientras el splash está presente, para que el foco y los lectores no entren en una navegación todavía sin configurar. Las páginas se montan debajo y empiezan sus consultas durante la animación; cuando el splash se funde, el contenido ya está listo.

La duración mínima es de 1350 ms desde el montaje. No es una espera arbitraria: cubre la caída, el impacto, el rebote y el crecimiento de la palabra (termina a los 1343 ms) y evita que un arranque muy rápido corte la historia a la mitad. Es más larga que la versión inicial de 800 ms porque la caída y el rebote se han convertido en el núcleo de la pieza. Si IndexedDB tarda más, el splash sigue hasta que `ready` y `settings` estén disponibles; nunca se va antes de que la app pueda pintar su contenido. La salida es un fundido de 160 ms.

La variante de contenido no tiene duración mínima. Su secuencia arranca con 120 ms de retardo: si la consulta resuelve antes, el logo no llega a verse y no hay parpadeo. Ocupa el área de contenido con una altura mínima cómoda y no cubre la navegación.

- **Alternativa descartada:** devolver el splash con un `return` temprano antes de montar el shell. Es más simple, pero retrasa el arranque de las consultas de las páginas y produce un segundo estado de carga al descubrir el shell.
- **Alternativa descartada:** usar el splash también en navegación cliente. Taparía contenido ya cacheado y haría que la app se sintiera más lenta.
- **Alternativa descartada:** poner la pantalla de carga dentro del `main` también en el arranque. Deja visible la barra lateral con el modo y el nombre por defecto, que es justo el parpadeo que se quiere evitar.

### 4. Espera mínima solo en el arranque

`AppShell` guarda tres estados: `bootElapsed` (1350 ms), `bootLeaving` (fundido) y `bootDone`. El splash permanece mientras `!ready || !settings || !settings.onboardingCompleted` o hasta que se cumple la espera mínima. Si hay un error de almacenamiento, el splash se retira y se muestra el estado de error existente; nunca se tapa un error con una animación.

El temporizador se limpia al desmontar y la salida se cancela si el arranque vuelve a quedar pendiente (por ejemplo, un reintento), de modo que el splash reaparezca entero en lugar de quedarse a medias.

### 5. Accesibilidad y movimiento reducido

El contenedor es `role="status"` con `aria-label="Cargando contenido"`. El escenario animado es `aria-hidden="true"` para no duplicar la lectura del texto decorativo. El splash usa `inert` y `aria-hidden` en el shell subyacente mientras está visible.

Con `prefers-reduced-motion: reduce` se desactivan todas las animaciones y el recorte: se muestra directamente el logo expandido, el punto en su sitio y sin anillo. La pantalla sigue anunciando la carga y desaparece igual. No se usa una versión «más lenta»: el movimiento reducido es ausencia de movimiento.

### 6. CSS puro en `globals.css`

Las animaciones viven en `apps/web/app/globals.css` junto a las keyframes existentes (`auth-swap`, `compact-balance-in`). Se usan variables locales (`--akari-loader-size`) y unidades `em` para que la marca escale sin cálculos en JS. No se añade ninguna dependencia ni se toca el preset de Tailwind.

La variante de contenido usa un tamaño menor (`clamp(48px, 8vw, 72px)`) y la de arranque uno mayor (`clamp(64px, 10vw, 104px)`). Ambas comparten el fondo de la aplicación: el splash pinta `surface-canvas` y la variante de contenido es transparente, así que ninguna introduce un color propio.

## Risks / Trade-offs

- **El arranque añade 1350 ms percibidos.** Es el coste de que la caída y el rebote se vean enteros. Se mitiga montando el shell y las consultas debajo, y limitando la espera a la primera carga dura, no a la navegación interna.
- **El punto y la `ı` dependen de la métrica de Inter.** Los desplazamientos están en `em` y se validan visualmente a varios tamaños; si la fuente cambia, hay que revisar la geometría del punto.
- **`clip-path` no es compositado en todos los motores.** El área es pequeña y la animación dura menos de 500 ms; el coste es aceptable frente a animar layout.
- **Dos estados de carga en el arranque si una página tarda más que el splash.** La variante de contenido tiene retardo de 120 ms para que no parpadee; si una consulta tarda, el logo de página aparece de forma coherente.
