# Design

## Límite de la extracción

La regla es la misma del resto del refactor: el componente pinta, el hook
gestiona estado y efectos, y `lib` concentra cálculo puro. No se mueve nada que
dependa del DOM salvo la normalización de eventos de rueda, que es una función
pura sobre un objeto con `deltaMode` y `deltaY`.

## Importación CSV

`lib/csv-import.ts` agrupa:

- Mapeo: `emptyCsvMapping`, `activeCsvMapping`, `csvColumnValue`,
  `csvMappingWithColumn`, `csvMappingWithOptionalColumn`,
  `isCsvMappingComplete`.
- Vista previa: `buildCsvBasePreview`, `buildCsvPreviewRows`,
  `countCsvPreviewRows`, `csvImportRows`.
- Presentación derivada: opciones de fecha/importe/separador, etiqueta de
  importe, ancho de la columna, filas visibles, agrupación por día y etiqueta
  Hoy/Ayer.
- Identidad: `csvProfileId`.

`useCsvImportFlow` conserva el estado del flujo y las llamadas a casos de uso;
solo delega los cálculos. Los tipos `CsvImportPreviewRow` y `CsvPreviewCounts`
viven con las funciones y se reexportan desde el hook para no romper imports.

`import-csv-preview.tsx` contiene `PreviewTable`, `PreviewRow` y `ResultCount`;
el diálogo deja de tener la tabla y sus `useMemo` de ordenación y agrupación.

## Estadísticas

`lib/stats.ts` expone etiquetas y opciones, selección de divisa, ordenación de
límites, foco y chips visibles, filas del ranking y tono del balance.
`useCategoryBudgetsPanel` conserva el estado (divisa, foco, modal y edición) y
el efecto que mantiene el foco en la categoría correcta; el componente queda
como JSX. `useStatsPanel` conserva periodo y carrusel.

La matemática del carrusel (`easeInOutSmooth`, `wheelDelta`) sale a
`lib/carousel.ts`; el resto del hook sigue tocando DOM porque su trabajo es
observarlo.

## Riesgos

El riesgo es de orden o de foco en los chips. Se fija con las pruebas de
componente existentes y con pruebas unitarias de `nextBudgetFocus`,
`sortBudgetStatuses` y `visibleBudgetStatuses`, que reproducen las reglas
actuales.
