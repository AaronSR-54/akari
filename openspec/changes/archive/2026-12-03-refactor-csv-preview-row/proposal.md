# Proposal

## Why

`import-csv-preview.tsx` contenía la tabla, el recuento y una fila editable de
más de 230 líneas con categorías, duplicados, asociaciones y sugerencias. La
fila no se podía leer ni probar por separado.

## What Changes

- `import-csv-preview-row.tsx` con la fila editable completa.
- `csvRowCategoryOptions` y `csvDuplicateLabel` en `lib/csv-import.ts`, con
  pruebas.
- `import-csv-preview.tsx` baja a la tabla, la agrupación y el recuento.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

Ninguna. `.openspec.yaml` declara `skip_specs: true`.

## Impact

- `apps/web/src/components/import-csv-preview.tsx`,
  `import-csv-preview-row.tsx` y `lib/csv-import.ts`.
- Sin cambios de markup, clases, textos ni comportamiento.
