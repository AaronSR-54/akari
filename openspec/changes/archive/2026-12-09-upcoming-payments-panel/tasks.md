# Tasks

## 1. Primitivas y patrón compartido

- [x] 1.1 Añadir `IconRepeat` a `packages/ui/src/icons.tsx` con el trazo y los tamaños del set, y documentarlo en la lista de iconos del catálogo; verificado con el test de catálogo de `packages/ui`.
- [x] 1.2 Extraer el cálculo de tono del progreso a un helper compartido y crear `ProgressInline` en `packages/ui/src/data-display.tsx` (barra `h-1 w-10`, track `border-subtle`, relleno por estado, `role="progressbar"` y `aria-valuenow`); verificado con la prueba nueva de `test/packages/ui/src/data-display.test.tsx`.
- [x] 1.3 Documentar `ProgressInline` en `docs/desarrollo/ui-design-system.md` (catálogo de patrones y decisión UI-037); verificado con `npm test` sin componentes sin catalogar.
- [x] 1.4 Mover la ficha de fecha a `packages/ui` como `dateTileParts` (día y mes corto) y `DateTile`, con la fecha completa en `aria-label`; verificado con `test/packages/ui/src/{dates,data-display}.test.tsx` y el catálogo.

## 2. Filas de agenda del panel de próximos pagos

- [x] 2.1 Rehacer `PlanRow` en `apps/web/src/components/upcoming-installments.tsx` como fila de agenda: `DateTile`, concepto e importe de la próxima cuota y `ProgressInline` con la etiqueta «x de y»; el enlace cubre la fila y el botón de progreso queda fuera de él con `z-10`, conservando el ciclo fracción / restantes / importe.
- [x] 2.2 Rehacer `RecurrenceRow` con `DateTile`, concepto e importe y la cápsula de cadencia (`IconRepeat` + `frequencyLabel`), sin barra de progreso.
- [x] 2.3 Igualar el alto de ambas filas y ajustar `FITTED_ROW_HEIGHT` a 76; medido en navegador: fila de 72 px, enlace del mismo tamaño que la fila y cuatro pagos por página.
- [x] 2.4 Poner el importe en una columna a la derecha, centrado en vertical y en `text-ui-16-bold`.
- [x] 2.5 Ocultar el contador de pagos activos por debajo de `sm` para que la cabecera del panel no se parta en móvil; comprobado a 390 px.
- [x] 2.6 Hacer que la ficha y la cápsula pasen a `surface-raised` al hacer hover sobre la fila, manteniendo `surface-sunken` en reposo.

## 3. Lista de pagos

- [x] 3.1 Rehacer `PaymentRow` de `apps/web/src/components/payment-list.tsx` con `DateTile`, concepto con etiquetas («Hoy», «Vencido», «Ingreso», «Pausada», «Completado», «Finalizado»), cuenta y periodicidad debajo, importe `text-ui-16-bold` centrado y chevron.
- [x] 3.2 Ajustar el alto del marcador de secciones perezosas a 73 px por fila.
- [x] 3.3 Añadir la comprobación de la ficha de fecha en `e2e/payments.spec.ts`; la ejecución del E2E queda para cuando se pida.
- [x] 3.4 Documentar `DateTile` en el catálogo y la decisión UI-038; verificado con el test de catálogo.
- [x] 3.5 Reutilizar en cada fila de `/pagos` las piezas del resumen —`ProgressInline` con «x de y» en los planes y la cápsula `IconRepeat` + frecuencia en las recurrencias— y comprobarlo en `e2e/payments.spec.ts`.
- [x] 3.6 Añadir un borde de 1 px en el tono fuerte de cada estado a los días con marcador del calendario y documentarlo (UI-039); revisado en claro y oscuro.
- [x] 3.7 Mostrar la categoría de cada recurrencia entre el tipo y la cuenta en `/pagos`, separada por una regla vertical y oculta por debajo de `sm`; las recurrencias de ingreso sustituyen la cápsula de cadencia por una cápsula «Ingreso». Los planes de cuotas no tienen categoría en el modelo y mantienen la barra y la cuenta.

## 4. Pruebas del panel

- [x] 4.1 Actualizar `e2e/dashboard.spec.ts`: importe en el primer piso, fecha en la ficha (`aria-label`), etiqueta «x de y», cápsula de frecuencia, ausencia de `progressbar` en recurrencias, cabecera compacta en móvil y páginas de cuatro.
- [x] 4.2 Revisar `e2e/account-detail-panel.spec.ts`: las medidas de «Próximas cuotas» frente a recurrentes no dependen del alto de fila, así que no necesita cambios.
- [x] 4.3 Ajustar `test/apps/web/src/components/upcoming-installments.test.tsx` a la ficha de fecha y a los textos de la nueva fila; verificado con `npm test`.

## 5. Verificación de integración

- [x] 5.1 `npm run typecheck`, `npm run lint`, `npm test` (167 archivos, 1328 pruebas) y `npm run build` en verde.
- [x] 5.2 Revisar el panel con `npm run preview:worktree` en tema claro y oscuro y a 390, 1100 y 1440 px: ficha y filas parejas, enlace de la fila operativo, botón de progreso accionable por encima del enlace y sin desbordamiento horizontal.
- [x] 5.3 Revisar `/pagos` en claro y oscuro y a 390 y 1440 px: ficha, importe centrado, etiquetas de estado y hover de la ficha.
- [x] 5.4 Actualizar `docs/desarrollo/ui-design-system.md` y `docs/desarrollo/mapa-diseno-codigo.md` con la fila de agenda y `DateTile`.

## Workflow follow-up

- El E2E completo (`npm run e2e:worktree`) se ejecuta cuando se solicite, no al terminar la implementación.
- Archivar el change y abrir la PR solo cuando la persona lo pida tras revisar la implementación.
