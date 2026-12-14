# Design

## Context

La gráfica vive en `packages/ui/src/month-balance.tsx` y la usan el hero del dashboard y el detalle de cuenta con el mismo componente. Hoy dibuja en un `viewBox` fijo `0 0 100 38` con `preserveAspectRatio="none"`, de modo que las coordenadas se estiran con el contenedor: el radio `3.2` de las esquinas es horizontal y verticalmente distinto en pantalla, el relleno termina en `y=46` (fuera del `viewBox`, tapado por la tarjeta de balance) y los marcadores se posicionan con porcentajes calculados sobre `38`. La escala vertical se ancla al cero cuando el saldo es positivo.

La fila de chips es `BudgetStateChips` (`packages/ui/src/budgets.tsx`) y recibe del hook `useCategoryBudgetsPanel` todas las categorías ordenadas; el propio componente mide el ancho real de la fila y de cada chip para elegir cuántas caben.

Ver `proposal.md` para el motivo. Los requisitos están en las deltas de `producto/dashboard-hero` y `producto/limites-gasto`.

## Goals / Non-Goals

**Goals:**

- Escala vertical lineal ajustada al rango real de la serie, con el máximo siempre en el borde superior.
- Geometría dibujada en la caja real del bloque: esquinas circulares uniformes y base apoyada en el borde inferior.
- Fila de chips en una sola línea, con menos chips en viewport estrecho y el chip «+N» siempre visible.
- Conservar la interacción actual (puntero, toque, teclado) y las pruebas de accesibilidad.

**Non-Goals:**

- No se cambia el modelo de datos, las divisas ni el cálculo del saldo del mes.
- No se toca la animación de entrada del hero ni el detalle de cuenta más allá de reutilizar la gráfica corregida.
- No se rediseña el panel de estadísticas ni la hoja «Todos los límites».

## Decisions

**1. Medir el contenedor y dibujar en píxeles reales.**
El componente mide su contenedor con `ResizeObserver` (mismo patrón que `packages/ui/src/modal-height.ts`) y construye el `viewBox` como `0 0 <ancho> <alto>` sin `preserveAspectRatio`. Así el radio de las esquinas es circular en cualquier ancho y la base cae exactamente en el borde inferior del bloque, sin el `y=46` fijo ni el desbordamiento oculto tras la tarjeta. Alternativa descartada: mantener el `viewBox` normalizado y compensar el radio por aspecto; sigue dependiendo de dos escalas distintas y complica el trazo.

**2. Escala sobre el rango real, con aire arriba y abajo.**
La escala usa el mínimo y el máximo reales de la serie (apertura más días transcurridos), con un 8 % de aire arriba y un 12 % abajo, de modo que ni el pico ni el valle mueren contra los bordes. Cada día se dibuja a su saldo real: dos días con el mismo saldo quedan a la misma altura, y un día sin movimientos no puede leerse por encima del día en que entró el ingreso. Alternativa descartada: incluir el cero siempre; con saldos de cinco cifras la serie queda plana. Alternativa descartada: comprimir el extremo; el eje deja de representar el rango real. Alternativa descartada: suavizar la serie con una media ponderada de tres días; desplaza el punto del ingreso y deja días con el mismo saldo a alturas distintas.

**3. Tramos rectos entre días y cada giro redondeado con el mismo radio.**
La línea une los puntos con tramos rectos y sustituye cada vértice por un cuarto de giro con el radio de `radius/sm`, recortado a la mitad del tramo más corto que lo toca. La curvatura es la misma en todos los cambios de dirección —también en el pico más alto—, no hay ángulos y la línea nunca se sale del rango de sus puntos. Alternativa descartada: Catmull-Rom con recorte a los bordes; al tocar el máximo la curva se aplana y el empalme deja un ángulo recto. Alternativa descartada: cúbicas con tangente horizontal; en los saltos de un día el tramo es tan corto que el redondeo se cierra y el pico vuelve a leerse como un ángulo.

**4. Un único sistema de coordenadas para línea, área, marcadores y detalle.**
Los puntos, el marcador del día activo y la posición del detalle usan las mismas coordenadas en píxeles que el `path`, en lugar de mezclar porcentajes sobre `38` con unidades del `viewBox`. La conversión puntero → día se hace sobre el ancho útil ya medido. Alternativa descartada: seguir con porcentajes; es la raíz de que el punto y el trazo se desalineen al cambiar de tamaño.

**5. Radio desde token, solo en las esquinas superiores.**
El radio de las esquinas superiores se lee de `--radius-lg` y se recorta si el trazo pasa cerca de la base; la base del área va recta de un borde al otro, sin redondeo, para que el bloque se funda con el borde inferior y con la tarjeta que se apoya encima. Si el token no existe en el contexto, cae a un valor calculado a partir del alto para no romper el dibujo.

**6. Chips limitados por el ancho real de la fila.**
`BudgetStateChips` recibe todas las categorías, mide con `ResizeObserver` el ancho disponible de la fila y el ancho natural de cada chip (con una fila oculta de medida) y elige el mayor prefijo que cabe reservando sitio para «+N». La categoría enfocada siempre se incluye; si queda fuera del prefijo, entra igualmente y se recorta el prefijo lo justo para respetar el ancho. La fila pasa a `flex-nowrap`, con chips `min-w-0` y etiqueta truncada, y el chip «+N» `shrink-0` al final. Antes de medir (servidor o jsdom) muestra dos chips como reserva conservadora. Alternativa descartada: tope fijo por breakpoint (cinco desde tablet, dos en móvil); en pantallas anchas desaprovecha hueco y en estrechas puede apretar la fila. Alternativa descartada: scroll horizontal; el usuario prefiere reducir el número de chips.

## Risks / Trade-offs

- [El ancho medido es 0 en el primer render] → dibujar sin `path` hasta tener medida, como ya se hace con los datos ausentes, y medir en el primer efecto.
- [Redibujar con `ResizeObserver` puede provocar bucles] → medir alto y ancho con redondeo a píxeles enteros y no escribir estado si no cambia (mismo cuidado que `modal-height.ts`).
- [Con etiquetas muy largas en un ancho mínimo, la enfocada y el «+N» pueden no caber con su ancho natural] → el filtrado deja el mínimo imprescindible y `min-w-0` con truncado encoge las etiquetas sin envolver la fila.
- [Cambian pruebas existentes que asumen la escala desde cero] → actualizar `month-balance.test.tsx` y la e2e del dashboard para medir proporcionalidad, no el anclaje a cero.

- [El detalle se coloca en píxeles] → conservar el recorte lateral con la misma lógica de hoy (`clamp`) para que no se salga del bloque.

## Migration Plan

No hay migración de datos. El cambio es visual y se despliega con la web; el detalle de cuenta reutiliza el mismo componente sin cambios de contrato. Rollback: revertir el cambio de la rama.

## Open Questions

Ninguna que afecte a specs, enfoque o tareas.
