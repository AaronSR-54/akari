# Proposal

## Why

Los modales acumulan inconsistencias: el pie repite «Cancelar» aunque la cabecera ya tiene una ✕, esa ✕ es demasiado pequeña y, en móvil, la hoja ocupa siempre el 90 % del alto aunque el contenido sea corto. Además, los selectores y las fechas abren otra hoja encima del modal, apilando capas y duplicando formas de cerrar. El modal de Importar CSV ya resolvió ese último caso con desplegables anclados y sirve de referencia.

## What Changes

- **Cierre único con ✕**: los modales se cierran con la ✕ de la cabecera; desaparecen los botones «Cancelar»/«Cerrar» del pie que duplicaban esa acción. Los botones que cancelan una confirmación o una edición inline dentro del modal se mantienen. La ✕ pasa a un objetivo táctil de 44 px con un icono de trazo coherente.
- **Alto adaptable en móvil**: la hoja usa el alto actual (90dvh) como máximo y crece según el contenido, de modo que los modales pequeños quedan compactos. Se alinean los espaciados horizontales de cabecera, cuerpo y pie.
- **Sin submodales dentro de modales**: en móvil, los selectores y los campos de fecha que viven dentro de un modal usan el panel anclado de Importar CSV en lugar de abrir otra hoja inferior. Fuera de un modal se conserva la hoja inferior.
- La regla aplica a toda la app: altas, ediciones, confirmaciones, ajustes e importación.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `producto/componentes`: modal responsive (alto y cierre), calendario y selector en móvil dentro de modales.
- `producto/gastos-grupales`: el pie del modal «Nuevo grupo» ya no incluye «Cancelar».
- `producto/importacion-csv`: el pie de los pasos ya no incluye «Cancelar».
- `producto/finanzas-personales`: la edición de movimiento se cierra con ✕, `Escape` o toque fuera.

## Impact

- `packages/ui`: `feedback.tsx` (Modal), `fields.tsx` (DateField, DateRangeField, SelectControl), nuevo `anchored-select.tsx`, `icons.tsx` (icono de cerrar) e `index.ts`.
- `apps/web`: diálogos y formularios que hoy repiten «Cancelar» en el pie, y `account-picker.tsx`.
- Pruebas: unitarias de formularios y E2E que pulsan «Cancelar» o «Cerrar» en modales.
- Documentación: `docs/desarrollo/ui-design-system.md` (catálogo de iconos y decisión de cierre).
