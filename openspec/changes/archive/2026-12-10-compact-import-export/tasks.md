# Tasks

## 1. Hero móvil de Movimientos

- [x] 1.1 Sustituir en `apps/web/src/components/pages/movements.tsx` la rejilla móvil de dos `Button` por una fila `flex items-center justify-between` con el título «Movimientos» (`min-w-0`) y un grupo `shrink-0` de dos `IconButton` `size="md"` (40 px) (`IconUpload` e `IconDownload`) con `aria-label` «Importar movimientos» y «Exportar CSV», conservando los manejadores actuales; verificar con `npm run typecheck` y `npm run lint` que no quedan imports de `Button` sin uso ni literales de tamaño.
- [x] 1.2 Revisar el hero en `npm run dev:worktree` a 320 px, 390 px y 768 px: la fila no se parte, ambos botones miden 40 × 40 px, abren el importador y descargan el CSV, y en escritorio/tablet la fila de acciones sigue igual.

## 2. Pruebas E2E

- [x] 2.1 En `e2e/accounts-movements.spec.ts`, sustituir las aserciones `toHaveText('Exportar')` y `toHaveText('Importar')` por comprobaciones de botón solo-icono: sin texto visible, nombre accesible intacto y caja de al menos 40 × 40 px; verificar con `npm run e2e:worktree -- accounts-movements.spec.ts` en el proyecto móvil.
- [x] 2.2 Confirmar que `e2e/csv-import.spec.ts` y `e2e/dashboard.spec.ts` siguen localizando «Importar movimientos» por nombre accesible sin cambios; verificar con la ejecución de e2e completa (`npm run e2e:worktree`).

## 3. Documentación de UI

- [x] 3.1 Actualizar la fila de Movimientos de la sección de pantallas de `docs/desarrollo/ui-design-system.md` para describir el hero móvil con acciones compactas solo-icono junto al título.
- [x] 3.2 Añadir la decisión correspondiente al registro de `docs/desarrollo/ui-design-system.md` (acciones secundarias de Movimientos en móvil como `IconButton` de 40 px con nombre accesible) y verificar que `npm test` sigue pasando el catálogo de componentes.

## 4. Verificación final

- [x] 4.1 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` en el worktree y dejar constancia del resultado en la PR.

## Workflow follow-up

- Archivar el change tras la revisión y abrir la PR con `node scripts/kan-sync.mjs done compact-import-export --pr <url>`.
