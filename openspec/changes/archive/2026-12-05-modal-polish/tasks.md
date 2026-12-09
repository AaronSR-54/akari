# Tasks

## 1. Modal base

- [x] 1.1 Añadir `IconClose` y usarlo en `Modal` con un `IconButton` de 44 px; verificar en la preview que la ✕ es el único cierre de cabecera y que conserva `aria-label="Cerrar"`.
- [x] 1.2 Cambiar la hoja móvil a `max-h-[90dvh]` con altura según contenido y alinear el margen horizontal de cabecera, cuerpo y pie; verificar con un modal corto y otro largo en móvil.
- [x] 1.3 Envolver el contenido del `Modal` en `AnchoredSelectProvider` y extraer el contexto a `anchored-select.tsx` para evitar el ciclo con `fields.tsx`; verificar con typecheck.

## 2. Selectores y fechas dentro de modales

- [x] 2.1 Hacer que `DateField`, `DateRangeField` y `SelectControl` usen el panel anclado en móvil cuando `useAnchoredSelect()` es verdadero; verificar con un formulario en modal en móvil.
- [x] 2.2 Verificar que fuera de un modal los selectores y fechas siguen abriendo hoja inferior en móvil y panel flotante en escritorio.

## 3. Cierre único

- [x] 3.1 Quitar el botón «Cancelar» de cierre de los pies de modales y formularios (altas, ediciones, confirmaciones, ajustes e importación), conservando los «Cancelar» que cancelan una confirmación o edición inline; verificar con `rg "Cancelar" apps/web/src`.
- [x] 3.2 Quitar el pie «Cerrar» del selector de cuentas; verificar que su hoja móvil se cierra con la ✕.
- [x] 3.3 Actualizar las pruebas unitarias y E2E que pulsan «Cancelar» o «Cerrar» en modales; verificar `npm test` y `npm run e2e:worktree`.

## 4. Documentación

- [x] 4.1 Añadir `IconClose` al catálogo de iconos y registrar la decisión de cierre único y alto adaptable en `docs/desarrollo/ui-design-system.md`.

## 5. Verificación de integración

- [x] 5.1 Ejecutar `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` y `npm run e2e:worktree`.
- [x] 5.2 Revisar en la preview `/pagos`, un alta de movimiento, ajustes e importación CSV en móvil y escritorio.

## Workflow follow-up

- Archivar, sincronizar las specs, publicar la rama y abrir la PR; después `node scripts/kan-sync.mjs done modal-polish --pr <url>`.
