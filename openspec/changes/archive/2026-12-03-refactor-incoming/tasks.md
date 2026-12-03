# Tasks

> **Modo de trabajo:** todo el refactor vive en la rama `refactor`, junto al
> resto de changes. Cada tarea conserva comportamiento y se cierra con
> `typecheck` y `test`.

## 1. Importación CSV

- [x] 1.1 Crear `apps/web/src/lib/csv-import.ts` con mapeo, vista previa, conteos, filas de importación, opciones de formato, etiquetas de día, ancho de importe e identidad de perfil; pruebas en `test/apps/web/src/lib/csv-import.test.ts`.
- [x] 1.2 Delegar en el módulo puro desde `use-csv-import.ts` (base, preview, counts, confirm y perfil) y reexportar tipos/función para no romper imports.
- [x] 1.3 Extraer `PreviewTable`, `PreviewRow` y `ResultCount` a `import-csv-preview.tsx`; el diálogo conserva JSX, estados de UI y contratos.
- [x] 1.4 Mover saldos por cuenta y propuestas de recurrencia a `lib/balances.ts` y `lib/csv-association.ts`, con pruebas.
- [x] 1.5 Mover la búsqueda y orden de candidatos del selector de asociación a `lib/csv-association.ts`, con pruebas; el popover conserva posición, foco y cierre.

## 2. Estadísticas

- [x] 2.1 Crear `apps/web/src/lib/stats.ts` con opciones, títulos, etiquetas, selección de divisa, orden y foco de límites, ranking, tono del balance y constantes del widget; pruebas en `test/apps/web/src/lib/stats.test.ts`.
- [x] 2.2 Crear `hooks/use-stats-panel.ts` y cablear `stats-panel.tsx` sin constantes de módulo ni estado propio.
- [x] 2.3 Crear `hooks/use-category-budgets-panel.ts` y cablear `category-budgets-panel.tsx`; el JSX conserva modales, chips y contratos.
- [x] 2.4 Usar `lib/stats.ts` en `top-expenses-view.tsx`, `balance-movements-widget.tsx` y `category-breakdown.tsx`.
- [x] 2.5 Mover `easeInOutSmooth` y `wheelDelta` a `lib/carousel.ts` con prueba y dejar el hook para estado y DOM.

## 3. Cierre

- [x] 3.1 Ejecutar `typecheck`, `lint`, `test` y `build`.
- [x] 3.2 Revisar con datos de ejemplo que la importación, el panel de estadísticas y el resumen siguen renderizando sin errores de consola.
