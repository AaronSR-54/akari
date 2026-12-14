# Tasks

## 1. Lógica del gesto

- [x] 1.1 Crear `packages/ui/src/sheet-drag.ts` con un hook que gestione `pointerdown/move/up/cancel`, captura del puntero, seguimiento de `translateY`, cálculo de velocidad y decisión de cierre (25 % de la altura o 0,5 px/ms); verificar con pruebas unitarias del hook.

## 2. Integración en `Modal`

- [x] 2.1 Activar el gesto solo en hojas ancladas abajo en móvil: `placement="bottom"` o `placement="responsive"` con `useMediaQuery(MOBILE_MEDIA_QUERY)`; verificar que `placement="center"` y escritorio no lo activan.
- [x] 2.2 Aplicar el gesto al contenedor de la cabecera (asa incluida) con `touch-action: none`, ignorando los `pointerdown` sobre controles interactivos; verificar que la ✕ sigue cerrando.
- [x] 2.3 Animar el retorno o la salida con `duration-base`, desactivar la transición de altura durante el gesto y cerrar de inmediato con `prefers-reduced-motion`; verificar que el cierre por Escape y por scrim no cambia.

## 3. Pruebas

- [x] 3.1 Añadir pruebas unitarias en `test/packages/ui/src/feedback.test.tsx`: arrastre largo que cierra, arrastre rápido y corto que cierra, arrastre corto que vuelve, arrastre desde el cuerpo que no cierra y ausencia del gesto en escritorio y en `center`.
- [x] 3.2 Añadir una prueba E2E en `e2e/overlays.spec.ts` que abra una hoja en móvil, la arrastre desde la cabecera y compruebe que desaparece.

## 4. Documentación

- [x] 4.1 Documentar el gesto en `docs/desarrollo/ui-design-system.md` (catálogo de `Modal` y decisión nueva) con umbrales y exclusiones.

## 5. Verificación de integración

- [x] 5.1 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` y comprobar que terminan sin errores.
- [x] 5.2 Ejecutar `npm run e2e:worktree` para validar el gesto en navegador móvil.
