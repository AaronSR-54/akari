# Tasks

## 1. Selector segmentado único

- [x] 1.1 Ampliar `SlidingTabs` con `size: 'sm' | 'md' | 'lg'`, sustituir `compact` por `size="sm"` y añadir al carril `border border-border-subtle` manteniendo `bg-surface-sunken`; eliminar `SegmentedControl` y `TabSwitch` de `segmented.tsx` e `index.ts`. Verificar con `npm run typecheck -w @akari/ui` y una prueba unitaria nueva que cubra roles `tablist`/`tab`, tamaños, teclado (flechas, Home, End, Enter, Escape) y `prefers-reduced-motion`.
- [x] 1.2 Migrar a `SlidingTabs` todos los usos de `SegmentedControl` y `TabSwitch`: periodo del panel de estadísticas, tipo de recurrencia, periodo de límites, elección de datos locales del login, tipo de movimiento, filtro de pagos y vistas del calendario. Verificar que `grep -rn "SegmentedControl\|TabSwitch" apps packages` no devuelve usos y que `npm run typecheck` termina correctamente.
- [x] 1.3 Actualizar los E2E afectados por el cambio de rol: el periodo de estadísticas y los datos locales del login pasan de `button`/`aria-pressed` a `tab`/`aria-selected`. Verificar con `npx playwright test e2e/dashboard.spec.ts e2e/login.spec.ts e2e/payments.spec.ts e2e/movement-dialog.spec.ts`.
- [x] 1.4 Actualizar `docs/desarrollo/ui-design-system.md`: retirar `SegmentedControl` y `TabSwitch` del catálogo, documentar `SlidingTabs` con `size` y añadir la decisión del selector único y el carril visible en oscuro. Verificar que `npm test -- test/packages/ui/catalog.test.ts` pasa.

## 2. Selector de cuenta único

- [x] 2.1 Convertir `account-picker.tsx` en `account-select.tsx` con variantes `heading`, `pill` y `field`, absorbiendo el botón «Nueva cuenta», el título «Cambiar de cuenta» y el disparador con icono y chevron de `account-menu.tsx`; añadir `showBalance` a `AccountCard` para ocultar el importe cuando no haya saldo. Verificar con una prueba unitaria nueva de `AccountSelect` que cubra panel de escritorio, hoja de móvil, `allowEmpty`, variante `heading` y acción de nueva cuenta.
- [x] 2.2 Sustituir todos los puntos de selección de cuenta por `AccountSelect`: detalle de cuenta, filtro de movimientos (`SelectLabel`), formularios de movimiento, recurrencia, plan de cuotas y miembro de grupo (`SelectField`), y los usos actuales de `AccountPicker` en grupos e importación CSV. Borrar `account-menu.tsx` y `account-picker.tsx`; verificar que `grep -rn "AccountMenu\|AccountPicker" apps/web/src` no devuelve usos y que `npm run typecheck` pasa.
- [x] 2.3 Actualizar los E2E del selector de cuenta en detalle, filtros de movimientos, formularios, grupos e importación CSV, conservando los nombres accesibles «Cuentas» y «Cambiar de cuenta» donde ya existían. Verificar con `npx playwright test e2e/account-detail-panel.spec.ts e2e/accounts-movements.spec.ts e2e/movement-dialog.spec.ts e2e/groups.spec.ts e2e/csv-import.spec.ts`.
- [x] 2.4 Documentar `AccountSelect` como patrón de cuenta en `docs/desarrollo/ui-design-system.md` y retirar las entradas de `AccountMenu`/`AccountPicker`. Verificar que `npm test -- test/packages/ui/catalog.test.ts` pasa.
- [x] 2.5 Añadir la variante `subtitle` a `AccountSelect` (banco, nombre y chevron sin caja) y usarla en el filtro de cuenta de movimientos, conservando el panel de tarjetas. Verificar con una prueba unitaria de la variante y la revisión visual en claro y oscuro.
- [x] 2.6 En modales, hacer que el panel de `AccountSelect` en variante `field` iguale el ancho del disparador, en lugar de ajustarse al contenido. Verificar con el E2E de importación CSV comparando ambos anchos.

## 3. Columnas y panel de filtros compartidos

- [x] 3.1 Sustituir la rejilla propia de `movements.tsx` por `DetailColumns` con la proporción 7/13 de pagos, conservando el saldo compacto y el panel fijo; retirar los márgenes ópticos `mt-[23px]`, `mt-[31px]` y `mt-[41px]` y sus entradas de `ALLOWLIST` si dejan de usarse. Verificar con `npm test -- test/packages/tokens/src/no-arbitrary.test.ts` y con el E2E de alineación de `e2e/accounts-movements.spec.ts`.
- [x] 3.2 Agrupar el filtro Todo/Recurrentes/A plazos, las acciones de alta y el calendario de `payments.tsx` en una `Card data-filters-panel padding="sm"` con el estilo del panel de movimientos, usando `SlidingTabs` y una superficie `bg-surface-sunken` para el calendario; retirar los overrides `!border-0` del buscador y selectores hundidos de movimientos para que tengan límite visible en tema oscuro. Verificar con `npx playwright test e2e/payments.spec.ts e2e/accounts-movements.spec.ts` y revisar el panel en claro y oscuro.
- [x] 3.3 Actualizar `docs/desarrollo/ui-design-system.md` con el panel de filtros compartido y las columnas unificadas, y ajustar `docs/desarrollo/mapa-diseno-codigo.md` si la descripción de pagos/movimientos queda desactualizada. Verificar que los documentos citados coinciden con las pantallas implementadas.
- [x] 3.4 Extraer `CalendarPanel` y usarlo en movimientos, pagos y detalle de movimiento: misma superficie hundida, radio, padding y densidad de celdas, sin borde ni cabecera «Calendario». Verificar con una prueba E2E que compara los estilos calculados en movimientos y pagos y con la revisión visual en claro y oscuro.
- [x] 3.5 En el modal de filtros de movimientos en móvil, apilar los selectores de tipo y categoría a ancho completo, igual que el calendario. Verificar con el E2E de la hoja inferior y la revisión visual.

## 4. Verificación integral

- [x] 4.1 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build`, y corregir cualquier fallo introducido por el cambio hasta que los cuatro comandos terminen correctamente.
- [x] 4.2 Revisar el frontal con `npm run preview:worktree` en escritorio y móvil: periodo de estadísticas, filtros de pagos y movimientos, selector de cuenta en detalle y formularios, y tema claro y oscuro. Comprobar que no hay desbordes, que el carril del selector se distingue en oscuro y que las columnas de movimientos y pagos coinciden.
- [x] 4.3 Ejecutar `npm run e2e` completo y corregir las regresiones de los escenarios de accesibilidad, pagos, movimientos, cuentas, grupos y login.

## Workflow follow-up

- Archivar el change y abrir la PR solo cuando la persona lo pida.
- Ejecutar el E2E completo y revisar el frontal cuando la persona lo indique.
