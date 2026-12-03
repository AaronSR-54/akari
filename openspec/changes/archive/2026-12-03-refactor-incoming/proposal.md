# Proposal

## Why

Los PRs #48–#55 entraron en `main` con dos bloques grandes que no siguen
`docs/desarrollo/convenciones-componentes.md`:

- La importación CSV/Excel concentraba 1.071 líneas en un diálogo, con helpers
  puros, constantes de módulo, cálculo de saldos, propuestas de recurrencia y
  la agrupación de la vista previa dentro de componentes.
- El panel de estadísticas añadía listas de constantes, selección de divisa,
  ordenación y foco de límites y el ranking de gastos dentro de componentes.

La adaptación del refactor previo movió los tests nuevos a `test/` y actualizó
los conflictos, pero no refactorizó ese código. Este change paga esa deuda sin
cambiar comportamiento, textos, rutas ni contratos ARIA.

## What Changes

- **CSV**: `lib/csv-import.ts` con mapeo, vista previa, conteos, filas de
  importación, opciones de formato y etiquetas de día; `import-csv-preview.tsx`
  con la tabla y las filas; saldos y propuestas de recurrencia a `lib`.
- **Estadísticas**: `lib/stats.ts` con vistas, periodos, divisas, orden y foco
  de límites, ranking y tono del balance; `use-stats-panel` y
  `use-category-budgets-panel` para estado y derivados; matemática pura del
  carrusel a `lib/carousel.ts`.
- Pruebas unitarias de todo lo extraído y actualización de los mocks de
  componente que ahora pasan por los hooks nuevos.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

Ninguna. `.openspec.yaml` declara `skip_specs: true`.

## Impact

- `apps/web/src/components/import-csv-dialog.tsx`, nuevo
  `import-csv-preview.tsx`, `use-csv-import.ts`,
  `apps/web/src/lib/csv-import.ts`, `lib/balances.ts`, `lib/csv-association.ts`.
- `stats-panel.tsx`, `top-expenses-view.tsx`, `balance-movements-widget.tsx`,
  `category-breakdown.tsx`, `category-budgets-panel.tsx`,
  `apps/web/src/lib/stats.ts`, `lib/carousel.ts`, `lib/use-carousel.ts` y los
  hooks nuevos.
- Pruebas nuevas en `test/apps/web/src/lib/`.
- Sin dependencias nuevas. Fuera de alcance: rediseñar el flujo de importación
  o cambiar la composición visual del panel de estadísticas.
