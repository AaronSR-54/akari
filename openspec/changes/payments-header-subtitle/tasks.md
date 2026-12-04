# Tasks

## 1. Cabecera de Pagos

- [x] 1.1 Retirar la prop `description` de `PageHeaderResponsive` en `apps/web/src/components/pages/payments.tsx`; verificar con `npm run typecheck` que la página compila y que el `h1` «Pagos» sigue siendo el único título.
- [x] 1.2 Añadir en `e2e/shell.spec.ts` una prueba de que la cabecera de `/pagos` muestra «Pagos» sin subtítulo descriptivo; verificar con `npm run e2e -- e2e/shell.spec.ts` (o `npm run e2e:worktree -- e2e/shell.spec.ts`).

## 2. Verificación de integración

- [x] 2.1 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` y confirmar que pasan sin errores.
- [ ] 2.2 Revisar `/pagos` en la preview del worktree en escritorio (sidebar y header) y en móvil y confirmar que el cuerpo conserva hero, filtro y calendario.

## Workflow follow-up

- Ejecutar `openspec validate payments-header-subtitle --strict` antes de archivar.
- Archivar, publicar la rama y abrir la PR; después `node scripts/kan-sync.mjs done payments-header-subtitle --pr <url>`.
