# Tasks

## 1. Gráfica de saldo: escala proporcional

- [x] 1.1 Cambiar la escala vertical a un ajuste lineal al rango real de la serie (apertura y días transcurridos), dejando aire arriba (8 %) y abajo (12 %), y dibujar cada día a su saldo real; con todos los saldos iguales, dibujar la serie plana y centrada. Verificar con casos nuevos en `test/packages/ui/src/month-balance.test.tsx`: una serie lineal conserva tramos iguales, un pico real queda en el aire superior y los días con el mismo saldo comparten altura.
- [x] 1.2 Medir el contenedor de la gráfica con `ResizeObserver` y construir el trazado en píxeles reales (`viewBox` del tamaño medido, sin `preserveAspectRatio="none"`), con la base del área recta en el borde inferior y el radio de las esquinas superiores leído de `--radius-lg`. Verificar con pruebas que comprueben que el radio es igual en ancho y alto, que la base coincide con el alto medido y no se redondea, y con la e2e del hero midiendo el `path` a dos anchos.
- [x] 1.3 Recalcular la posición del marcador del día activo, el detalle y la conversión puntero → día con las coordenadas en píxeles, manteniendo el recorte lateral del detalle. Verificar con las pruebas de interacción existentes (puntero, toque, teclado, Escape) y con la e2e de recorrido por teclado del dashboard.
- [x] 1.4 Actualizar las pruebas que asumían la escala desde cero (`month-balance.test.tsx`, `e2e/dashboard.spec.ts`) para medir proporcionalidad y posición del último punto. Verificar con `npm test -- month-balance` y `npx playwright test dashboard`.
- [x] 1.5 Anotar en `docs/desarrollo/ui-design-system.md` la decisión de escala ajustada y de geometría en píxeles del patrón `MonthBalance`. Verificar que `npm test` sigue pasando el catálogo de componentes y que la descripción coincide con el componente.

## 2. Chips de límites en una sola línea

- [x] 2.1 Quitar el tope fijo por breakpoint (`useMinWidth` y `visibleBudgetStatuses`) y pasar a `BudgetStateChips` todas las categorías ordenadas: el componente mide el ancho real de la fila y de cada chip, muestra el mayor prefijo que cabe, incluye siempre el chip enfocado y reserva sitio para «+N». Verificar con `test/packages/ui/src/budgets.test.tsx` (caben todas, recorte con «+N» y enfocada fuera del prefijo) y con las pruebas del hook y del panel.
- [x] 2.2 Pasar `BudgetStateChips` a una fila sin envoltura, con chips `min-w-0` y etiqueta truncada y el chip «+N» fijo al final. Verificar con una prueba de componente que la fila no usa `flex-wrap`, que el chip «+N» está presente con más límites que hueco y que las etiquetas largas se truncan.
- [x] 2.3 Cubrir el comportamiento en `e2e/category-budgets.spec.ts`: a 320, 390 y 1440 px la fila de chips ocupa una sola línea (misma `y` para todos los chips), el «+N» sigue visible cuando hace falta, al ensanchar caben más categorías y al pulsar «+N» se abre la hoja con todos los límites. Verificar con `npx playwright test category-budgets`.
- [x] 2.4 Recoger en `docs/desarrollo/ui-design-system.md` el ajuste de chips por ancho real y la fila sin envoltura. Verificar que la descripción coincide con el componente y que el catálogo sigue completo.

## 3. Verificación de integración

- [x] 3.1 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` y dejarlos en verde.
- [x] 3.2 Ejecutar `npm run e2e:worktree` completo (escritorio y móvil) y confirmar que no hay regresiones en dashboard, límites, accesibilidad ni detalle de cuenta.

## Workflow follow-up

- Revisar el frontal con `npm run preview:worktree` antes de archivar.
- Archivar el change, publicar la rama y abrir la PR con `node scripts/kan-sync.mjs pr-body dashboard-ui-fixes` como borrador.
- Mover las tarjetas a `DONE` con `node scripts/kan-sync.mjs done dashboard-ui-fixes --pr <url>` y limpiar el claim tras el merge con `node scripts/kan-sync.mjs cleanup dashboard-ui-fixes`.
