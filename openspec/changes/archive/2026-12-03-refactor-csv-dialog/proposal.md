# Proposal

## Why

`import-csv-dialog.tsx` acumulaba 628 líneas: estado del flujo, manejadores de
asociación, pie según el paso y el JSX completo de los cuatro pasos. Era difícil
ver qué parte pertenecía a cada pantalla del asistente y cualquier retoque caía
en un archivo gigante.

## What Changes

- `import-csv-file-step.tsx`: cuenta destino y selector de archivo.
- `import-csv-format-step.tsx`: mapeo de columnas, formatos, perfiles y guardado.
- `import-csv-preview-step.tsx`: cuenta, recuento y tabla editable.
- `import-csv-result-step.tsx`: resumen y filas resultantes.
- `import-csv-footer.tsx`: botones del pie según el paso.
- El diálogo conserva el estado, los `toast`, la navegación y la asociación.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

Ninguna. `.openspec.yaml` declara `skip_specs: true`.

## Impact

- `apps/web/src/components/import-csv-dialog.tsx` y cinco componentes nuevos.
- Sin cambios de markup, clases, textos, `aria-*` ni comportamiento.
- Las pruebas existentes del diálogo y del flujo siguen cubriendo el asistente.
