# Design

La fila recibe los mismos datos y callbacks que antes y conserva su `<tr>`, sus
`data-*`, `aria-label` y botones. Las dos decisiones que no eran JSX puro se
mueven a `lib/csv-import.ts`:

- `csvRowCategoryOptions`: añade la categoría actual solo si falta.
- `csvDuplicateLabel`: traduce `linked` / `exact` / posible.

La tabla conserva `useMemo` para filas visibles y grupos, el ancho de importe por
grupo y el aviso de filas recortadas.

## Riesgos

El riesgo es perder el foco o el `data-associate-*` de los botones al mover la
fila. Se copian literales y las pruebas del diálogo CSV siguen recorriendo
categorías, asociaciones y vínculos.
