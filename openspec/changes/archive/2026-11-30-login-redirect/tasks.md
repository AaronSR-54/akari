# Tasks

## 1. Sesión temporal local

- [x] 1.1 Crear `apps/web/src/lib/temporary-session.ts` con lectura, creación idempotente y borrado de `{ id, startedAt }` en `localStorage`, tolerante a almacenamiento bloqueado; verificar con pruebas unitarias de crear, releer y borrar.
- [x] 1.2 Cubrir el caso de `localStorage` no disponible comprobando que la sesión sigue funcionando en memoria y que leer/borrar no lanza; verificar con `npm test`.

## 2. Estado de sesión y compuerta

- [x] 2.1 Ampliar `CloudProvider` con `temporarySession`, `sessionReady`, `hasUser` y `startTemporarySession()`; descartar la sesión temporal al conectar una cuenta y al cerrar sesión; verificar con `npm run typecheck` y una prueba unitaria del helper puro de decisión.
- [x] 2.2 Añadir el helper puro de compuerta (`sessionReady`, `demoMode`, `hasUser` → redirigir o no) y aplicarlo en `AppShell` para redirigir a `/entrar`, evaluando el onboarding solo después; verificar que `showApp` no pinta contenido sin usuario y que las pruebas del helper pasan.
- [x] 2.3 Hacer que «Continuar sin registrarte» y el final del onboarding sin cuenta creen la sesión temporal, y que el modo demo quede exento; verificar con las pruebas de `access-intent` existentes y `npm test`.

## 3. Flujos y cobertura E2E

- [x] 3.1 Actualizar `e2e/helpers.ts` y `e2e/login.spec.ts` para limpiar la sesión temporal, comprobar que un dispositivo nuevo abre `/entrar`, que «Continuar sin registrarte» lleva al onboarding o al resumen y que una recarga mantiene el acceso; verificar con `npm run e2e` cuando se solicite.
- [x] 3.2 Actualizar `e2e/onboarding.spec.ts` para el nuevo primer arranque y comprobar que completar u omitir el onboarding sin cuenta deja la sesión temporal activa; verificar con `npm run e2e` cuando se solicite.
- [x] 3.3 Actualizar `docs/desarrollo/nube-supabase.md` y `docs/desarrollo/arquitectura.md` con la compuerta, la sesión temporal y la migración de dispositivos existentes; verificar que las rutas y el flujo descritos coinciden con el código.

## 4. Verificación final

- [x] 4.1 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` y corregir cualquier fallo.
- [x] 4.2 Revisar `git status` y confirmar que no se incluyen `docs/diseno/`, `design/` ni artefactos ignorados.

## 5. Ajuste del loader en el acceso

- [x] 5.1 Centrar el spinner del `Button` con posición absoluta para que no desplace el contenido; verificar con la prueba de `buttons.test.tsx`.
- [x] 5.2 Mostrar el indicador de carga solo en la acción pulsada de `CloudAuthForm` (entrar/crear, Google o continuar con datos locales); verificar con `account-panel.test.tsx`.

## Workflow follow-up

- Dejar el frontal de revisión preparado con `npm run preview:worktree` cuando se pida aplicar.
- Ejecutar los E2E solo cuando la persona lo solicite.
- No archivar ni abrir la PR hasta que la persona lo pida explícitamente.
