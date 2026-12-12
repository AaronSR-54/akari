# Tasks

## 1. Dependencia y cliente de auth

- [x] 1.1 Añadir `@capacitor/browser` a `apps/web/package.json` con la misma línea de versión que el resto de paquetes de Capacitor y comprobar que `npm install` termina y `npm ls @capacitor/browser` resuelve una sola versión.
- [x] 1.2 Fijar `flowType: 'pkce'` en el `createClient` de `apps/web/src/lib/supabase.ts` y comprobar con las pruebas existentes del cliente (y `npm run typecheck`) que la configuración sigue siendo válida.

## 2. Origen del flujo según plataforma

- [x] 2.1 Extraer a un helper puro (`apps/web/src/lib/native-auth.ts`) la decisión de `redirectTo` (`com.akarifinance.app://auth-callback` en nativo, `<origin>/entrar` en web) y el canje de parámetros del callback; cubrirlo con pruebas unitarias de ambos casos y de una URL inválida.
- [x] 2.2 Ajustar `signInWithGoogle` en `apps/web/src/components/cloud-provider.tsx` para, en nativo, pedir la URL con `skipBrowserRedirect` y abrirla con `Browser.open()`, y añadir una prueba que verifique que en nativo no se navega el WebView y que en web se mantiene el comportamiento actual.

## 3. Retorno por deep link

- [x] 3.1 Añadir `completeNativeSignIn(url)` al contexto de nube: canjea el código con `exchangeCodeForSession`, conserva la intención de datos locales, expone un error comprensible si falla y navega a `/entrar`; cubrirlo con pruebas del provider para éxito, canje fallido y URL sin código.
- [x] 3.2 Crear `NativeAuthDeepLink` con el patrón de `NativeBackHandler` (comprobación de plataforma e import dinámico de `@capacitor/app`), atendiendo `getLaunchUrl()` y `appUrlOpen`, y montarlo en `Providers` dentro de `CloudProvider`; verificar con una prueba con mocks que una URL recibida llama a `completeNativeSignIn` y que en web no se importa Capacitor.
- [x] 3.3 Verificar el destino tras el acceso: con intención de alta se llega al asistente y con una cuenta existente al resumen, sin volver a pedir credenciales, mediante prueba del flujo de `LoginScreen` con sesión simulada.

## 4. Proyecto Android regenerable

- [x] 4.1 Crear `scripts/native-android-oauth.mjs` que añada el `intent-filter` del esquema (`VIEW`/`DEFAULT`/`BROWSABLE` + host `auth-callback`) y asegure `launchMode="singleTask"` en la actividad principal, con mensaje claro si falta `apps/web/android/`; verificar ejecutándolo dos veces seguidas sobre un proyecto generado y comprobando que el manifiesto no se duplica.
- [x] 4.2 Enganchar el script al flujo nativo en `apps/web/package.json` (junto a `native:assets` o en un `native:patch` documentado) y comprobar que los comandos de la raíz invocan el script sin error.
- [x] 4.3 Documentar en `docs/desarrollo/pwa-nativa.md` el esquema, la allowlist de *Redirect URLs* de Supabase, el paso reproducible y la comprobación manual en dispositivo; verificar que las rutas y comandos citados existen en el repositorio.

## 5. Verificación de integración

- [x] 5.1 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` y confirmar que pasan sin errores.
- [x] 5.2 Revisar que ningún cambio introduce valores visuales literales ni componentes nuevos sin catalogar en `docs/desarrollo/ui-design-system.md`; si aparece un componente nuevo de UI, documentarlo en el mismo cambio.

## Workflow follow-up

- Añadir `com.akarifinance.app://auth-callback` a las *Redirect URLs* del proyecto de Supabase de cada entorno antes de publicar la app.
- Regenerar el proyecto Android y comprobar en dispositivo o emulador el acceso con Google con la app abierta y con la app cerrada.
- Archivar el change tras la revisión y abrir la PR.
