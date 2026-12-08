# Tasks

## 1. Dominio y ajustes

- [x] 1.1 Añadir `dismissedNotificationIds?: string[]` a `Settings` en `packages/domain/src/types.ts` con comentario de propósito y verificar `npm test -- notifications` sin regresiones.
- [x] 1.2 Extender `buildNotifications` con `dismissedIds` y excluir los avisos descartados antes de ordenar; verificar con pruebas unitarias de avisos descartados y avisos con identificador nuevo en `test/packages/domain/src/notifications.test.ts`.

## 2. App web

- [x] 2.1 Leer `dismissedNotificationIds` en `useNotifications` y añadir `useClearNotifications` (mezcla sin duplicados, recorte a 200, marca como vistos); verificar con prueba del hook o de integración del shell.
- [x] 2.2 Añadir el botón «Limpiar notificaciones» a la cabecera del panel, a la izquierda de la ✕ y solo con avisos, conectado a `onClear` desde `app-shell.tsx`; verificar que tras pulsarlo la lista queda vacía y se llama a la limpieza en la prueba de componente.
- [x] 2.3 Cambiar el fondo del disco del icono a `bg-surface-raised/90` y comprobar en la prueba de componente que la fila conserva su tono y el icono usa la utilidad del panel.
- [x] 2.4 Retirar el enlace «Ver todos los pagos» y su prueba, y actualizar las pruebas del panel (cabecera, limpieza, estado vacío, accesibilidad) en `test/apps/web/src/components/shell/notifications-panel.test.tsx`.

## 3. Documentación y E2E

- [x] 3.1 Anotar en `docs/desarrollo/ui-design-system.md` la decisión de limpieza del panel de avisos y el fondo elevado de los iconos.
- [x] 3.2 Actualizar `e2e/overlays.spec.ts` con un escenario que abra el panel, pulse «Limpiar notificaciones», compruebe el estado vacío y verifique que al reabrir sigue vacío.

## 4. Verificación

- [x] 4.1 Ejecutar `npm run typecheck` y `npm run lint` sin errores.
- [x] 4.2 Ejecutar `npm test` con todas las pruebas en verde.
- [x] 4.3 Ejecutar `npm run build` correctamente.
- [ ] 4.4 Ejecutar `npm run e2e:worktree` cuando la persona lo pida y confirmar el escenario de limpieza.

## Workflow follow-up

- Archivar el change cuando la persona lo pida explícitamente.
- Abrir la PR con `node scripts/kan-sync.mjs pr-body notifications-panel` como borrador y mover las tarjetas a DONE tras publicarla.
