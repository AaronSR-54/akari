# Tasks

## 1. Dominio

- [x] 1.1 Añadir `BudgetPeriod`, `CategoryBudget` y `CategoryBudgetStatus` a `packages/domain/src/types.ts`, y el puerto `CategoryBudgetsRepository` a `ports.ts`; verificar con `npm run typecheck`.
- [x] 1.2 Implementar `budgetPeriodRange`, `categoryBudgetStatus` y `budgetSummary` en `services.ts` con pruebas de rangos semanal/mensual/anual, exclusión de ingresos y de fechas futuras, umbrales 80/100 % y margen negativo; verificar con `npm test -w @akari/domain`.
- [x] 1.3 Implementar los casos de uso `createCategoryBudget`, `updateCategoryBudget` y `deleteCategoryBudget` con validación de importe, categoría y duplicado `(categoría, divisa)`, y sus pruebas de error; verificar con `npm test -w @akari/domain`.
- [x] 1.4 Exportar las novedades desde el índice de `@akari/domain` y comprobar que `npm run typecheck` resuelve los imports nuevos.
- [x] 1.5 Implementar `categoryTotals(movements, currency, today)` con agrupación por categoría, orden descendente, cola en «Otros» desde la sexta categoría y pruebas de exclusión de ingresos, fechas futuras y divisas; verificar con `npm test -w @akari/domain`.

## 2. Datos

- [x] 2.1 Añadir la tabla `categoryBudgets` y subir `SCHEMA_VERSION` a 5 con una migración que solo crea la tabla y conserva los datos; verificar con la prueba de migración y `npm test -w @akari/data`.
- [x] 2.2 Implementar el repositorio Dexie de límites y envolverlo en `createTrackedRepositories`; verificar con pruebas de alta, edición, borrado y marca de sincronización.
- [x] 2.3 Incluir `categoryBudgets` en la copia/restauración (`TABLE_NAMES` y `AkariBackup`) y verificar con la prueba de ida y vuelta de la copia.
- [x] 2.4 Añadir `categoryBudgets` a `SYNC_TABLES`, a las funciones de mapeo (`category_budgets`) y una migración SQL aditiva con tabla, RLS y triggers; verificar con las pruebas de mapeo y `npm test -w @akari/data`.

## 3. UI presentacional

- [x] 3.1 Implementar `BudgetStrip`, `BudgetRow` y `BudgetMeter` en `packages/ui` con tonos por estado, etiqueta accesible y texto de estado; verificar con pruebas de componente en `packages/ui`.
- [x] 3.2 Exportar las piezas desde `packages/ui/src/index.ts`; verificar con `npm run typecheck`.
- [x] 3.3 Implementar `CategoryDonut` en `packages/ui` con anillo SVG, total en el centro, leyenda con importe y porcentaje, etiqueta accesible y lista textual; verificar con pruebas de componente para cinco categorías, «Otros» y sin datos.

## 4. Web

- [x] 4.1 Añadir el hook `useCategoryBudgets` en `apps/web/src/components/hooks.ts` que lea límites, movimientos y cuentas con `useLiveQuery` y devuelva estados agregados; verificar con prueba del hook o de la pantalla que lo consume.
- [x] 4.2 Implementar `CategoryBudgetDialog` con alta y edición, validación visible, selector de periodo y borrado con confirmación; verificar con prueba de interacción del formulario.
- [x] 4.3 Implementar el contenedor `category-budgets-panel.tsx` con variantes completa y compacta, pestañas de periodo, selector de divisa, orden, límite de cuatro filas, expansión y estado vacío; verificar con pruebas de componente.
- [x] 4.4 Montar en el dashboard una fila con el desglose circular y los límites en la columna izquierda y «Próximas cuotas» en la derecha, y comprobar en el preview que el alta, la edición y el borrado actualizan la vista sin recargar.
- [x] 4.5 Añadir el E2E del alta de un límite y su reflejo en el panel, sin ejecutarlo todavía; verificar que el spec compila con `npx playwright test --list`.
- [x] 4.6 Añadir la prueba de la sección de categorías del dashboard que comprueba el total del anillo, la leyenda y la ausencia del desglose cuando no hay gastos.

## 5. Catálogo de categorías

- [x] 5.1 Añadir la entidad `Category`, la paleta `chart/1..7` en tokens y la tabla `categories` con Dexie v6, siembra de fábrica, restauración y sincronización Supabase con su migración SQL.
- [x] 5.2 Implementar `createCategory`, `updateCategoryColor` y `deleteCategory` con reasignación obligatoria de movimientos y límites; cubrir alta, color y baja con pruebas de dominio.
- [x] 5.3 Implementar el modal maestro-detalle de categorías abierto desde «Configurar», con una sola paleta y un solo borrado para la categoría elegida, alta reutilizando el editor y baja con destino; cubrirlo con pruebas de interacción.
- [x] 5.4 Leer el catálogo en el anillo, el filtro de movimientos, el alta de movimientos y el alta de límites, con color por categoría y escala de respaldo.
- [x] 5.5 Documentar la tabla remota, la entidad y el cambio de esquema en `arquitectura.md` y `nube-supabase.md`.

## 6. Documentación

- [x] 6.1 Documentar la entidad, el cálculo y el panel en `docs/desarrollo/arquitectura.md`, y la tabla remota en `docs/desarrollo/nube-supabase.md`; verificar que las rutas y comandos citados existen.
- [x] 6.2 Anotar en `docs/desarrollo/desviaciones.md` cualquier separación visual relevante respecto a la referencia histórica; verificar que el texto no promete funcionalidad fuera de alcance.

## 7. Verificación de integración

- [x] 7.1 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` y corregir cualquier fallo.

## Workflow follow-up

- Ejecutar `npm run e2e:worktree` cuando la persona usuaria lo pida.
- Archivar el change y abrir la PR solo cuando se solicite explícitamente.
