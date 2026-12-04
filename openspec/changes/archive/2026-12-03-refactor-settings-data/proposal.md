# Proposal

## Why

`pages/settings.tsx` todavía mezclaba las acciones de copia, demo y borrado con
la pantalla, y repetía en JSX el panel de sistema y la columna de
almacenamiento. La exportación, importación y reseteo solo se probaban a mano.

## What Changes

- `hooks/use-settings-data-actions.ts`: confirmación, exportación, importación,
  demo y borrado con sus toasts y navegación.
- `components/settings-data-panel.tsx`: apariencia, cuenta, copias y datos.
- `components/settings-storage-cards.tsx`: estado, copia sin cifrar y límites.
- `storageUsagePercent` en `lib/format.ts`.
- Prueba de página de Ajustes.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

Ninguna. `.openspec.yaml` declara `skip_specs: true`.

## Impact

- `apps/web/src/components/pages/settings.tsx` (520 → ~200 líneas) y tres
  archivos nuevos.
- Sin cambios de textos, orden, clases ni comportamiento.
