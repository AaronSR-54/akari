# Proposal

## Why

En la app nativa de Android, «Iniciar sesión con Google» abre el flujo OAuth y Supabase devuelve a `https://<akari>/entrar` en el navegador del sistema: la sesión queda iniciada allí y la app sigue cerrada, así que la persona tiene que entrar otra vez y el acceso rápido con Google no sirve. La app nativa es un contenedor Capacitor de la URL desplegada y necesita un deep link que devuelva el callback a la aplicación.

## What Changes

- El acceso con Google en la app nativa abre el flujo en el navegador del sistema (Custom Tab) sin navegar el WebView, y usa un `redirectTo` con esquema propio (`com.akarifinance.app://auth-callback`) en lugar de la URL web.
- La app captura el retorno por deep link —tanto en caliente (`appUrlOpen`) como con la app cerrada (`App.getLaunchUrl()`)—, canjea el código por una sesión en el mismo origen y continúa el flujo existente (asistente o resumen) conservando la elección de datos locales.
- Se cancela el flujo y se muestra un error comprensible si la persona cierra el navegador o el canje falla.
- Se añade un parche idempotente del proyecto Android generado (`scripts/native-android-oauth.mjs`) que registra el intent-filter del esquema y el `launchMode` necesario, porque `apps/web/android/` no se versiona.
- Se documenta el alta del esquema en la allowlist de redirects de Supabase y la comprobación manual en dispositivo.
- Nueva dependencia `@capacitor/browser` en la app web. La web de escritorio y móvil en navegador mantienen el comportamiento actual.

## Capabilities

### New Capabilities

_(ninguna)_

### Modified Capabilities

- `producto/nube-supabase`: el acceso y el alta con Google SHALL completarse dentro de la app nativa al volver del flujo OAuth.
- `producto/pwa`: el contenedor nativo SHALL recibir deep links de retorno de autenticación y SHALL reanudar la sesión en la app.

## Impact

- Código: `apps/web/src/components/cloud-provider.tsx` (`signInWithGoogle`), un componente/hook de deep links montado en el shell junto a `NativeBackHandler`, helpers en `apps/web/src/lib/` y ajustes en `apps/web/src/lib/supabase.ts`.
- Dependencias: `@capacitor/browser` (la app ya usa `@capacitor/app` y `@capacitor/core`).
- Scripts y build: nuevo `scripts/native-android-oauth.mjs` y gancho en `apps/web/package.json`; `apps/web/android/` sigue fuera de Git.
- Configuración externa: allowlist de *Redirect URLs* en Supabase (`com.akarifinance.app://auth-callback`).
- Pruebas: unitarias del helper de plataforma/`redirectTo` y del canje, y comprobación manual en dispositivo Android; sin cambios en base de datos ni migraciones SQL.
