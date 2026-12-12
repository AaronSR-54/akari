# Design

## Context

Ver `proposal.md` para el motivo. Estado actual relevante:

- La app nativa es un contenedor Capacitor de la URL desplegada (`server.url`), así que el WebView comparte origen, cookies e IndexedDB con la web.
- `signInWithGoogle` llama a `supabase.auth.signInWithOAuth({ redirectTo: '<origin>/entrar' })`, que navega el WebView o abre un navegador sin forma de volver a la app.
- Supabase Auth usa PKCE: el *code verifier* se guarda en el `localStorage` del origen del WebView.
- `apps/web/android/` e `apps/web/ios/` no se versionan: el proyecto nativo se regenera y ya hay precedente de parches idempotentes (`scripts/native-android-splash.mjs`).
- La intención de datos locales (`upload`/`download`) vive en `localStorage` (`akari:connect-intent`), así que sobrevive al viaje al navegador.
- `LoginScreen` decide el destino (`/onboarding` o `/`) cuando `cloud.user` aparece; `CloudProvider` adopta la sesión con el evento `SIGNED_IN` y aplica la intención guardada.

## Goals / Non-Goals

**Goals:**

- El acceso y el alta con Google terminan dentro de la app nativa, también si Android mató el proceso mientras se completaba el flujo.
- Un único camino de decisión del destino tras el acceso, reutilizando el de `/entrar`.
- Que el retorno funcione tras borrar y regenerar el proyecto Android.

**Non-Goals:**

- iOS (se documenta la equivalencia, pero no se puede compilar en Linux y no se valida en este change).
- App Links verificados (`https://` + `assetlinks.json`), firma, publicación en tiendas y cambios en el proveedor de Google.
- Sustituir la sesión de Supabase o cambiar el modelo de datos: la sesión se canjea en el mismo cliente y origen.

## Decisions

### Esquema propio frente a App Links

Se registra `com.akarifinance.app://auth-callback` como deep link y se usa como `redirectTo` en nativo. Un App Link `https://<dominio>/auth/callback` exigiría servir `assetlinks.json` con la huella de firma (distinta en debug y release) y verificación de dominio; el esquema propio no depende de la firma, funciona en builds de depuración y no toca el despliegue web. Contrapartida: cualquier app puede declarar el mismo esquema; se acepta por ahora y se deja App Links como evolución.

### Navegador del sistema con `@capacitor/browser`

Google rechaza los WebView embebidos para OAuth (`disallowed_useragent`). Por eso, en nativo se llama a `signInWithOAuth({ skipBrowserRedirect: true })` para obtener la URL de autorización y se abre con `Browser.open()`, dejando el WebView intacto en `/entrar`. La web sigue con el comportamiento actual.

Alternativa descartada: navegar el WebView a la URL de autorización; Google puede bloquearlo y, aunque no lo hiciera, el retorno seguiría siendo una página web.

### Canje en el WebView con PKCE

Al recibir la URL de retorno se extrae el `code` y se llama a `exchangeCodeForSession`. El *code verifier* está en el `localStorage` del WebView porque el flujo se inició allí y el callback no abre una pestaña nueva del mismo origen. Se fija `flowType: 'pkce'` de forma explícita en `createClient` para no depender del valor por defecto.

Alternativa descartada: completar el canje en el navegador del sistema y pasar los tokens por el deep link; reparte la sesión entre dos contextos y expone tokens en la URL.

### Escucha en un componente dentro del `CloudProvider`

Se añade `NativeAuthDeepLink` (cliente, montado en `Providers` dentro de `CloudProvider`) con el mismo patrón que `NativeBackHandler`: comprueba `Capacitor.isNativePlatform()` e importa `@capacitor/app` de forma dinámica. Atiende `App.getLaunchUrl()` (arranque en frío) y el evento `appUrlOpen` (app en caliente), y delega en un método nuevo del contexto de nube, `completeNativeSignIn(url)`, que canjea el código, actualiza estado/errores y navega a `/entrar`. `LoginScreen` ya reacciona a `cloud.user` y decide el destino con la intención de alta y el estado del asistente.

Alternativa descartada: meter la lógica de plataforma en `CloudProvider`; mezcla el dominio de auth con el contenedor y complica las pruebas.

### Parche nativo reproducible

`scripts/native-android-oauth.mjs` añade de forma idempotente el `intent-filter` (`VIEW` + `DEFAULT` + `BROWSABLE`, esquema `com.akarifinance.app`, host `auth-callback`) a la actividad principal y asegura `android:launchMode="singleTask"` para que un segundo intent no cree otra instancia. Se engancha al flujo nativo documentado junto a `native:assets`, de modo que regenerar `android/` conserva el retorno. El mismo script valida que la actividad existe y avisa con instrucciones si falta el proyecto.

## Risks / Trade-offs

- [La allowlist de Supabase no incluye el esquema y el flujo falla al volver] → documentar el alta en `pwa-nativa.md`, comprobar la URL de retorno en la comprobación manual y mostrar un error claro al canjear.
- [Cambio solo verificable en dispositivo real o emulador; CI no compila Android] → pruebas unitarias del helper de plataforma y del canje con mocks, y checklist manual en `docs/desarrollo/pwa-nativa.md`.
- [Secuestro del esquema por otra app] → riesgo aceptado; App Links como trabajo futuro.
- [Arranque en frío en `/` en lugar de `/entrar`] → el manejador navega a `/entrar` tras canjear para reutilizar la decisión de destino existente.
- [Cancelar el flujo deja el botón de Google sin respuesta visible] → al volver sin callback no hay sesión y la pantalla sigue en el formulario; la prueba manual cubre el caso.

## Migration Plan

1. Añadir `com.akarifinance.app://auth-callback` a las *Redirect URLs* de Supabase (por entorno).
2. Publicar la web: sin app nativa el comportamiento no cambia.
3. Regenerar y compilar la app Android con el parche del esquema e instalar la versión nueva.
4. Rollback: la versión anterior de la app sigue funcionando con el acceso por email; retirar la entrada de la allowlist no afecta a la web.

## Open Questions

Ninguna pendiente que cambie el alcance; la paridad con iOS queda para un change que pueda validarla.
