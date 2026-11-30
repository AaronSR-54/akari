# Proposal

## Why

Hoy cualquier ruta de la app se puede abrir sin haber entrado: si no hay sesión de Supabase, el shell muestra los datos locales y solo el onboarding decide el destino. Eso deja pasar sesiones caducadas, cierres de sesión y dispositivos nuevos directamente al resumen, y difumina quién está usando Akari.

## What Changes

- Añadir una compuerta de acceso en las rutas de la app: si no hay usuario de nube **ni** una sesión temporal local, se redirige siempre a `/entrar`.
- Introducir una **sesión temporal local** («usuario temporal») que se crea al pulsar «Continuar sin registrarte» y al terminar el onboarding sin cuenta. Se guarda en el dispositivo para sobrevivir a recargas y permite probar la app sin registrarse.
- Hacer que `/entrar` sea la primera pantalla de un dispositivo nuevo, también cuando Supabase no está configurado (la ruta muestra el aviso actual y la salida sin cuenta).
- Mantener `/onboarding` accesible sin usuario para completar el perfil y el modo demo de desarrollo exento de la compuerta.
- Al conectar una cuenta, descartar la sesión temporal; al cerrar sesión o al perderse la sesión de nube, volver a `/entrar` conservando los datos locales.
- Actualizar pruebas unitarias y E2E, la documentación de acceso y las specs afectadas.

## Capabilities

### New Capabilities

- `producto/acceso`: sesión de entrada de Akari (usuario de nube o sesión temporal local), compuerta de rutas y destinos al entrar, salir o perder la sesión.

### Modified Capabilities

- `producto/nube-supabase`: «Continuar sin registrarte» pasa a crear una sesión temporal; el cierre de sesión y la ausencia de usuario llevan a `/entrar`; el destino tras el acceso respeta la compuerta.
- `producto/datos-locales`: la primera apertura ya no entra directa al onboarding, sino que pasa primero por el acceso; la sesión temporal no altera la propiedad ni los datos locales.
- `desarrollo/modo-demo`: el modo demo de desarrollo sigue abriendo la app sin pasar por `/entrar`.

## Impact

- Código: `apps/web/src/components/cloud-provider.tsx`, `app-shell.tsx`, `pages/login.tsx`, `pages/onboarding.tsx`, `lib/access-intent.ts` y un módulo nuevo de sesión temporal en `apps/web/src/lib/`.
- Pruebas: unitarias de la compuerta y de la sesión temporal; E2E de login, onboarding y primer arranque sin Supabase.
- Documentación: `docs/desarrollo/nube-supabase.md` y `docs/desarrollo/arquitectura.md`.
- Sin cambios de esquema remoto, migraciones SQL ni dependencias nuevas.
