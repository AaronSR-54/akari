# Design

## Context

`Modal` en `packages/ui/src/feedback.tsx` es el único componente de diálogo de la app; `BottomSheet` lo reutiliza con `placement="bottom"` y `placement="responsive"` (por defecto) lo convierte en hoja inferior por debajo de `md` (768 px). Ya existe un asa visual (`md:hidden`) y la cabecera expone un `data-modal-*` para pruebas. El cierre solo ocurre con la ✕, `Escape` y el scrim.

El gesto debe añadirse sin tocar la API pública (`open`, `onClose`, `title`, `children`, `footer`, `placement`…), sin afectar al arrastre del cuerpo con scroll y sin activarse en escritorio. La hoja ya anima la altura con `useAnimatedModalHeight`, que fija un `height` explícito mientras está abierta.

## Goals / Non-Goals

**Goals:**

- Cerrar una hoja inferior en móvil arrastrando el asa o la cabecera hacia abajo.
- Seguir al dedo durante el arrastre y decidir el cierre por distancia o por velocidad.
- Volver a la posición de reposo con animación cuando el arrastre es corto.
- Respetar `prefers-reduced-motion` y conservar el resto de cierres (✕, Escape, scrim).
- Mantener el gesto fuera de los diálogos centrados en móvil y de cualquier viewport de escritorio.

**Non-Goals:**

- Arrastrar la hoja desde el cuerpo desplazable.
- Añadir un gesto de arrastre al scrim o a paneles flotantes (`FloatingScrim`, `AnchoredSelect`).
- Atenuar progresivamente el scrim o animar la entrada de la hoja.
- Cambiar el umbral por pantalla o exponerlo como prop.

## Decisions

### El gesto vive en el asa y la cabecera

La superficie de arrastre es el contenedor de la cabecera (asa incluida) y no el cuerpo con scroll. Se añade `touch-action: none` solo a esa superficie para que el navegador no interprete el gesto vertical como scroll de la página.

- **Por qué:** el cuerpo ya se desplaza con el dedo; capturar ahí el arrastre rompería el scroll de formularios largos. Es el mismo contrato que las hojas nativas de iOS y Android cuando hay contenido desplazable.
- **Alternativa descartada:** arrastrar desde cualquier punto cuando el scroll está arriba. Añade una condición dependiente del estado de scroll y produce cierres accidentales al iniciar un scroll.

### Los controles de la cabecera no inician el arrastre

Si el `pointerdown` nace en un elemento interactivo (`button`, `a`, `input`, `select`, `textarea`, `[role="button"]`) dentro de la cabecera, el gesto no se activa y el control conserva su pulsación normal. La ✕ y el título siguen funcionando aunque el dedo se mueva un poco.

- **Por qué:** evita que un toque con temblor en «Cerrar» se convierta en un arrastre y que el `click` posterior se pierda.

### Pointer Events con captura del puntero

Se usa `pointerdown` / `pointermove` / `pointerup` / `pointercancel` con `setPointerCapture`, de modo que el gesto continúa aunque el dedo salga del panel. Un solo conjunto de manejadores cubre ratón, lápiz y táctil, y permite probar el gesto en jsdom y en Playwright sin depender de eventos `touch`.

### Seguimiento directo y resistencia hacia arriba

Mientras se arrastra, el panel recibe `transform: translateY(dy)` con `transition: none`. Los desplazamientos hacia arriba se ignoran (`dy = max(0, dy)`), así que el gesto nunca despega la hoja del borde inferior.

- **Por qué:** un arrastre hacia arriba no tiene resultado útil y el rebote elástico añadiría complejidad sin cambiar el comportamiento.

### Cierre por distancia o por velocidad

Al soltar se cierra cuando `dy > 25 %` de la altura del panel o cuando la velocidad descendente es alta (≥ 0,5 px/ms). En caso contrario, el panel vuelve a `translateY(0)` con `transition-transform duration-base` y la curva de salida ya usada en las hojas (`cubic-bezier(0.23,1,0.32,1)`).

- **Por qué:** la distancia sola obliga a recorrer un cuarto de la hoja incluso con un gesto rápido, y la velocidad sola cierra con temblores largos. Combinarlas reproduce la sensación nativa.
- **Constantes** (`0.25` y `0.5 px/ms`) viven en `packages/ui/src/sheet-drag.ts` junto al hook, documentadas en la referencia de UI.

### Animación de salida antes de cerrar

Cuando el gesto cierra, el panel se desplaza hasta su altura completa en `duration-base` y, al terminar, se llama a `onClose`. Con `prefers-reduced-motion` se llama a `onClose` de inmediato, sin desplazamiento. La transición de altura de `useAnimatedModalHeight` se desactiva mientras dura el gesto para que no compita con el `transform`.

### Solo hojas ancladas abajo en móvil

El gesto se habilita cuando `placement === 'bottom'` siempre, o cuando `placement === 'responsive'` y `useMediaQuery(MOBILE_MEDIA_QUERY)` es cierto. `placement="center"` queda fuera aunque el viewport sea móvil.

- **Por qué:** un diálogo centrado con aire en los cuatro lados no está anclado al borde; arrastrarlo hacia abajo se lee como un gesto roto.
- **Alternativa descartada:** habilitarlo en todos los diálogos móviles. Unifica el código, pero produce el efecto visual descrito.

### Prueba sin depender de la geometría real

La altura del panel se lee con `getBoundingClientRect()` en el momento de soltar, con `0` como respaldo cuando el entorno no la calcula (jsdom). El hook expone además el estado del desplazamiento mediante un atributo `data-sheet-drag="dragging|settling"` para que las pruebas comprueben el seguimiento sin mirar estilos calculados.

## Risks / Trade-offs

- **Conflicto con la ✕ en pantallas pequeñas:** mitigado al ignorar los `pointerdown` sobre elementos interactivos.
- **Doble animación al cerrar:** la hoja no tiene animación de entrada/salida; solo se anima el `transform` del gesto. Si en el futuro se añade una salida general, habrá que coordinarlas.
- **jsdom no calcula layout:** las pruebas unitarias simulan distancias y velocidades explícitas; la comprobación geométrica real queda en E2E.
- **`touch-action: none` en la cabecera:** impide el scroll vertical iniciado sobre ella. La cabecera nunca es desplazable, así que no se pierde ninguna interacción.
