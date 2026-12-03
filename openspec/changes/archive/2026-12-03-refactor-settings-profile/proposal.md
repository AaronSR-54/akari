# Proposal

## Why

`pages/settings.tsx` mantenía cinco `useState` y la validación del perfil dentro
de la pantalla, y repetía en JSX la tarjeta y el diálogo de edición. Ajustes no
tenía prueba de página, así que esa lógica solo se podía comprobar a mano.

## What Changes

- `hooks/use-profile-editor.ts`: borradores, apertura, error, guardado y limpieza.
- `components/settings-profile-card.tsx`: tarjeta de perfil de solo lectura.
- `components/settings-profile-dialog.tsx`: campos y botones del diálogo.
- `pages/settings.tsx` conserva los `toast` y el resto de secciones.
- Pruebas del hook y del diálogo.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

Ninguna. `.openspec.yaml` declara `skip_specs: true`.

## Impact

- `apps/web/src/components/pages/settings.tsx` y tres archivos nuevos.
- Sin cambios de textos, orden, clases ni comportamiento.
