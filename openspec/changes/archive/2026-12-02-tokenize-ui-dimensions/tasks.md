# Tasks

## 1. Fase mecánica (sin cambio visual)

- [x] 1.1 Sustituir en `packages/ui` y `apps/web` los `[Npx]` que ya equivalen a la escala generada (`h-[72px]`→`h-18`, `h-[52px]`→`h-13`, `h-[40px]`→`h-10`, `h-[56px]`→`h-14`, `h-[80px]`→`h-20`, `h-[22px]`→`h-5.5`, `h-[18px]`→`h-4.5`, `h-[6px]`→`h-1.5`, `h-[2px]`→`h-0.5` y sus `w`/`gap`) y verificar que no cambia el HTML renderizado.
- [x] 1.2 Ejecutar `npm run typecheck`, `npm run lint` y `npm test` y confirmar que siguen en verde.

## 2. Tokens semánticos

- [x] 2.1 Añadir a `packages/tokens/src/tokens.ts` los grupos `sizes` ampliados, `letterSpacing`, `screens` y `brandSizes`, y verificar con `npm run -w @akari/tokens test`.
- [x] 2.2 Extender `packages/tokens/scripts/generate.ts` para emitir `letterSpacing`, `screens` y las utilidades de `brandSizes`, y regenerar `packages/tokens/generated/*` (verificar que `npm run -w @akari/tokens build` o el script de generación no deja diferencias inesperadas).
- [x] 2.3 Migrar `logo.tsx`, `avatar.tsx`, `segmented.tsx`, `sidebar.tsx`, `app-shell.tsx`, `top-expenses*.tsx`, `layout.tsx` y `account-panel.tsx` a los tokens nuevos, y verificar que desaparecen los `-[Npx]` correspondientes.
- [x] 2.4 Reemplazar el `20px` inline de `account-panel.tsx` y los `#000` de máscaras por el token o variable equivalente; documentar las excepciones que queden.

## 3. Tipografía con QA visual

- [x] 3.1 Mapear cada `text-[Npx]` a `text-ui-*` o `text-display-xl` comprobando peso y `line-height`; aplicar solo donde el resultado sea equivalente y verificar en las pantallas afectadas.
- [x] 3.2 Ejecutar `npm run e2e` (o los flujos tocados) y comparar capturas de dashboard, movimientos, pagos, detalle y onboarding; confirmar que no hay saltos de altura ni de peso.

## 4. Ópticos y guard

- [x] 4.1 Revisar `mt-[23px]/[31px]/[41px]`, `translate-y-[1px]` y `rounded-[1px]` con capturas; tokenizar o añadir a la allowlist con motivo.
- [x] 4.2 Añadir el guard `no-arbitrary` con allowlist y mensaje de error que explique cómo justificar una excepción; verificar que falla con un `-[Npx]` de prueba y pasa con el árbol actual.
- [x] 4.3 Actualizar `docs/desarrollo/ui-design-system.md` (tokens nuevos, política de excepciones y checklist) y `docs/desarrollo/desviaciones.md` si cambia alguna lectura visual.
- [x] 4.4 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` y confirmar que siguen en verde.

## Workflow follow-up

- Archivar el change y abrir la PR con `node scripts/kan-sync.mjs pr-body tokenize-ui-dimensions`.
- Tras el merge confirmado, ejecutar `node scripts/kan-sync.mjs cleanup tokenize-ui-dimensions`.
