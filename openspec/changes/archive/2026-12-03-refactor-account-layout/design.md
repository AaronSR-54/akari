# Design

La geometría se separa en funciones que reciben números y devuelven números o
la cadena de máscara:

- `computeHeroTop(rowTop, heroHeight)`: mantiene el saldo en su posición natural.
- `computeChartHeight`: aplica el hueco, el mínimo y el máximo actuales.
- `computeRightMask`: reproduce la máscara de 20 px cuando el contenido termina
  antes del borde del scroll.
- `computeRightPad`: rellena solo si la derecha desborda la izquierda.

El hook conserva exactamente el ciclo de vida: `ResizeObserver` sobre scroll,
hero, balance, detalles y derecha; `scroll` pasivo con `requestAnimationFrame`;
`resize` de ventana; y limpieza de frame, observador y listeners. El modo móvil
sigue limpiando los estilos inline.

Los refs siguen en la pantalla porque son parte de su JSX; el hook los recibe y
no crea estado. Las pruebas fijan los mismos números que producía el efecto.
