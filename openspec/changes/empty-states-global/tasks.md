# Tasks

## 1. Disposición de panel en `StatePage`

- [x] 1.1 Añadir `layout?: 'inline' | 'panel'` a `StatePage` con `inline` por defecto y, en `panel`, ancho completo, contenido centrado y altura mínima de `20rem`; verificar que las llamadas existentes no cambian.
- [x] 1.2 Ampliar `packages/ui/src/states.test.tsx` para comprobar que `panel` no conserva el ancho máximo y que `inline` sigue siendo compacto; ejecutar `npm test -- packages/ui/src/states.test.tsx`.

## 2. Pantallas de dos columnas

- [x] 2.1 En `movements.tsx`, hacer que la columna derecha se estire con la izquierda (`lg:flex lg:flex-col lg:self-stretch`), que el panel use `layout="panel"` y retirar los `min-h` de viewport escritos a mano; comprobar en el frontal que el panel termina a la altura de la columna del calendario.
- [x] 2.2 En `payments.tsx`, aplicar el mismo stretch a la columna derecha y `layout="panel"` al estado vacío; comprobar que el panel ocupa el ancho y termina a la altura de la columna del calendario.
- [x] 2.3 Crear `e2e/empty-states.spec.ts` con la comprobación en escritorio de que los paneles de Movimientos y Pagos igualan el borde inferior de su columna izquierda y no desbordan el área de contenido; dejar el spec listo sin ejecutar E2E.

## 3. Pantallas de una columna, avisos y excepciones

- [x] 3.1 Pasar Grupos, Preguntas rápidas y el Resumen sin cuentas a `layout="panel"`; comprobar que ocupan el ancho completo y mantienen su acción.
- [x] 3.2 Pasar los avisos de «no existe» de cuenta, grupo, recurrencia y pago a plazos, y el error de almacenamiento del shell, a `layout="panel"`; comprobar que conservan su acción de vuelta o reintento.
- [x] 3.3 Confirmar que siguen compactos los vacíos dentro de tarjetas y micro-paneles (últimos movimientos del Resumen y del detalle de cuenta, liquidación y gastos del grupo, avisos, búsqueda, desglose y gráficas) y ampliar `e2e/empty-states.spec.ts` con la excepción de «Últimos movimientos» del Resumen; dejar el spec listo sin ejecutar E2E.
- [x] 3.4 Revisar el frontal en escritorio y móvil con capturas de Movimientos, Pagos, Grupos, Preguntas y Resumen vacío; verificar que no hay scroll horizontal ni paneles recortados.

## 4. Documentación

- [x] 4.1 Actualizar `docs/desarrollo/mapa-diseno-codigo.md` (M18 y estados vacíos) y `docs/desarrollo/desviaciones.md` con la nueva disposición, sin tocar `docs/diseno/` ni `design/`.

## 5. Verificación integral

- [x] 5.1 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build`; corregir cualquier fallo.
- [x] 5.2 Revisar el diff completo contra el spec y confirmar que no se incluyen `docs/diseno/`, `design/` ni artefactos ignorados.

## Workflow follow-up

- Ejecutar `npm run e2e:worktree` cuando la persona lo pida.
- Archivar el change y abrir la PR solo cuando se solicite explícitamente.
