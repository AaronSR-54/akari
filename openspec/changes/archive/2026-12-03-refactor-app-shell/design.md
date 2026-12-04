# Design

- `useIsMobile`: `matchMedia('(max-width: 767px)')`, estado inicial `false` y
  suscripción a cambios.
- `useBootSequence(booting)`: espera de 1350 ms, salida de 160 ms y reset de
  `bootLeaving` mientras siga arrancando.
- `useScrollFade`: resetea `contentScrolled` al cambiar de ruta, observa el
  scroller con `ResizeObserver` y `MutationObserver` y marca si está al final.
- `useSearchShortcut`: listener de `keydown` para ⌘K/Ctrl+K con callback estable.

El `onScroll` de la raíz sigue actualizando `contentScrolled` y `contentAtEnd`
para conservar la respuesta inmediata al dedo.

## Riesgos

El riesgo es duplicar listeners o romper la animación de salida. Los hooks
reproducen los mismos tiempos y limpiezas; las pruebas nuevas fijan el
breakpoint, la secuencia y el atajo, y la revisión en navegador cubre el shell.
