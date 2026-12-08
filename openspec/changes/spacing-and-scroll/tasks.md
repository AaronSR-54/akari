# Tasks

## 1. Separación única

- [x] 1.1 Unificar el padding superior de `<main>` al del Resumen en `apps/web/src/components/shell/app-shell.tsx` para ambas variantes del shell; verificar con prueba de componente o E2E que Resumen, Movimientos, Pagos, Grupos y Ajustes comparten la misma separación en escritorio.
- [x] 1.2 Actualizar la documentación de UI afectada (`docs/desarrollo/ui-design-system.md` y `docs/desarrollo/arquitectura.md`) y verificar que la descripción coincide con el comportamiento implementado.

## 2. Hero de Pagos

- [x] 2.1 Mover «Compromiso mensual · mes» debajo del importe en `apps/web/src/components/pages/payments.tsx` con la tipografía del Resumen; verificar con prueba de componente que el importe precede al subtítulo y que el texto se mantiene.

## 3. Rueda del trackpad

- [x] 3.1 Cambiar `wheelDelta` a `deltaX` en `apps/web/src/lib/carousel.ts` y actualizar sus pruebas unitarias.
- [x] 3.2 Hacer que `useCarousel` capture solo el gesto horizontal y libere el vertical; actualizar las pruebas del hook (horizontal pagina, vertical no se previene, extremos y enfriamiento).
- [x] 3.3 Actualizar el E2E de carruseles (`e2e/dashboard.spec.ts`) para paginar con `mouse.wheel(deltaX, 0)` y comprobar que la rueda vertical no cambia la página.

## 4. Verificación

- [x] 4.1 Ejecutar `npm run typecheck` y `npm run lint` sin errores.
- [x] 4.2 Ejecutar `npm test` con todas las pruebas en verde.
- [x] 4.3 Ejecutar `npm run build` correctamente.
- [ ] 4.4 Ejecutar `npm run e2e:worktree` cuando la persona lo pida y confirmar carruseles y separación.

## Workflow follow-up

- Archivar el change cuando la persona lo pida explícitamente.
- Abrir la PR con `node scripts/kan-sync.mjs pr-body spacing-and-scroll` como borrador y mover las tarjetas a DONE tras publicarla.
