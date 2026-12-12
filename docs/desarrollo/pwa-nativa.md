# PWA y app nativa

akari se distribuye como aplicación web instalable y se prepara para envolverse como app nativa con Capacitor. La fuente de verdad de los datos sigue siendo IndexedDB en el dispositivo; la nube es opcional.

## Instalación como aplicación

- `apps/web/app/manifest.ts` sirve `/manifest.webmanifest` con el nombre, `start_url` y `scope` en `/`, `display: standalone`, idioma `es`, colores de `@akari/tokens` e iconos.
- Los iconos viven en `apps/web/public/icons/` (`icon-192.png`, `icon-512.png` e `icon-maskable-512.png`) y el de Apple en `apps/web/app/apple-icon.png`. Se generan desde `apps/web/app/icon.svg` con fondo de lienzo y el logotipo dentro de la zona segura del maskable.
- El layout raíz declara `viewport-fit=cover`, `theme-color` claro/oscuro, `color-scheme` y `appleWebApp`. El shell usa `safe-top` y `safe-bottom` para las áreas seguras.
- En `/ajustes`, la tarjeta «Aplicación» ofrece «Instalar app» cuando el navegador emite `beforeinstallprompt`, explica Compartir → Añadir a inicio en iOS y muestra el estado real cuando ya está instalada o se ejecuta en Capacitor.

Regenerar los iconos (requiere ImageMagick y `rsvg-convert`):

```bash
rsvg-convert -w 1024 -h 1024 apps/web/app/icon.svg -o /tmp/akari-logo.png
magick -size 1024x1024 canvas:'#F7F2E9' /tmp/akari-logo.png -composite /tmp/akari-icon.png
magick /tmp/akari-icon.png -resize 512x512 -depth 8 apps/web/public/icons/icon-512.png
magick /tmp/akari-icon.png -resize 192x192 -depth 8 apps/web/public/icons/icon-192.png
magick /tmp/akari-icon.png -resize 180x180 -depth 8 apps/web/app/apple-icon.png
magick -size 1024x1024 canvas:'#F7F2E9' \( /tmp/akari-logo.png -resize 800x800 \) -gravity center -composite /tmp/akari-maskable.png
magick /tmp/akari-maskable.png -resize 512x512 -depth 8 apps/web/public/icons/icon-maskable-512.png
```

## Service worker y caché

`apps/web/public/sw.js` es un service worker propio, sin plugin de build. `ServiceWorkerRegistrar` lo registra solo en producción; en desarrollo desregistra versiones previas y borra las cachés `akari-*` para que `next dev` no sirva código viejo.

| Petición | Estrategia |
| --- | --- |
| Navegación (`mode: navigate`) | Red primero; respaldo en la caché de la URL, luego `/` y, por último, un HTML mínimo de «Sin conexión» |
| Payloads RSC (`?_rsc` o cabecera `RSC`) | Red primero con respaldo en caché |
| `/_next/static/**`, `/icons/**`, `/banks/**` | Caché primero con revalidación en segundo plano |
| Otros GET del mismo origen | Red primero con respaldo en caché |
| Otros métodos, Supabase y orígenes distintos | Sin interceptar |

- En `install` se precargan `/`, el manifest y los iconos; después se lee el HTML del shell para cachear sus `/_next/static/**` y las fuentes referenciadas por el CSS. Los fallos individuales se ignoran con `Promise.allSettled`, así que un recurso opcional no invalida la instalación.
- En `activate` se eliminan las cachés `akari-*` que no corresponden a `SW_VERSION` y se hace `clients.claim()`.
- `next.config.mjs` sirve `/sw.js` con `Cache-Control: no-cache, no-store, must-revalidate` y `Service-Worker-Allowed: /`, y el manifest con `no-cache`.
- La caché contiene HTML, JS, CSS, fuentes e imágenes públicas. No contiene importes, entidades ni respuestas de Supabase.

### Límite sin conexión

Funcionan sin red el shell y las pantallas que ya se hayan visitado con el service worker controlando la página. Una pantalla que nunca se abrió puede no tener su HTML o su payload RSC en caché; en ese caso se muestra el respaldo de «Sin conexión». Los datos que sí están en IndexedDB siguen disponibles y los movimientos creados sin red se guardan con normalidad.

### Comprobación manual

1. Abrir la app con red y esperar a que el service worker esté activo (DevTools → Application → Service Workers).
2. Visitar las pantallas que se quieran probar sin conexión.
3. Activar «Offline» en DevTools o cortar la red y recargar. Debe verse el shell y la pantalla visitada.
4. Navegar a otra pantalla visitada; debe seguir funcionando. Una pantalla no visitada puede caer en el respaldo.
5. Desactivar «Offline» y recargar para recuperar la versión de red.

### Actualizaciones y rollback

- Al cambiar la estrategia o querer invalidar cachés, subir `SW_VERSION` en `apps/web/public/sw.js`. La versión nueva se activa con `skipWaiting`, borra las cachés anteriores y conserva IndexedDB, el vault y los ajustes.
- Rollback de emergencia: publicar un `sw.js` que ejecute `self.registration.unregister()`, borre las cachés `akari-*` y no intercepte `fetch`. La siguiente visita deja el navegador sin controlador; los datos locales no se tocan.

## App nativa con Capacitor

La app nativa se prepara como contenedor de la URL desplegada, no como export estático: las rutas dinámicas (`/movimientos/<id>`, `/cuentas/<id>`…) impiden `output: 'export'` sin cambiar las URLs. Capacitor carga la URL de producción en un WebView y conserva la misma app, las mismas rutas y la misma IndexedDB del dispositivo.

### Requisitos

- Android: Android Studio con el SDK y un emulador o dispositivo.
- iOS: macOS con Xcode y CocoaPods. En Linux se puede generar el proyecto, pero no compilar ni abrir el simulador de iOS.
- Node y las dependencias del monorepo ya instaladas.

### Configuración

`apps/web/capacitor.config.ts` declara `appId: 'com.akarifinance.app'`, `appName: 'akari', `webDir: 'public'`, `backgroundColor` del lienzo y `server.url` desde `CAPACITOR_SERVER_URL`. La variable es obligatoria: sin URL el CLI falla con un mensaje claro en lugar de empaquetar la carpeta de imágenes de bancos como si fuera la app.

```bash
export CAPACITOR_SERVER_URL=https://akari.example.com
npm run native:add:android
npm run native:add:ios
npm run native:sync
npm run native:open:android   # requiere Android Studio
npm run native:open:ios       # requiere Xcode en macOS
```

- La URL debe ser HTTPS. Solo se permite HTTP en `localhost`/`127.0.0.1` para desarrollo.
- `npm run native:sync` copia `apps/web/public` al proyecto nativo y actualiza los plugins; con `server.url` la app carga la URL remota, así que `webDir` solo satisface al CLI.
- `apps/web/android/` y `apps/web/ios/` se generan con `native:add:*` y están en `.gitignore`. Se pueden borrar y regenerar; no se versionan.
- La firma, los identificadores de tienda y la publicación quedan fuera de este change.

### Acceso con Google

Dentro de la app nativa, «Iniciar sesión con Google» abre el flujo en el navegador del sistema (Google rechaza los WebView embebidos) y vuelve a la app por un esquema propio, `com.akarifinance.app://auth-callback`. El WebView no navega: queda en `/entrar` y, al canjear el código, la ruta de acceso decide el destino como en el retorno web.

- **Allowlist de Supabase.** Añade `com.akarifinance.app://auth-callback` a *Redirect URLs* del proyecto (Authentication → URL Configuration) en cada entorno. Sin esa entrada el proveedor rechaza el retorno y la app muestra un error al canjear el código.
- **Registro en Android.** `npm run native:oauth` aplica `scripts/native-android-oauth.mjs`, que añade de forma idempotente el `intent-filter` del esquema (`VIEW`/`DEFAULT`/`BROWSABLE` + host `auth-callback`) y `android:launchMode="singleTask"` a la actividad principal. `npm run native:assets` también lo ejecuta al final, así que el flujo `native:add:android` → `native:assets` → `native:sync` conserva el retorno tras regenerar `android/`.
- **Código.** `signInWithGoogle` usa `skipBrowserRedirect` y abre la URL con `@capacitor/browser`; `NativeAuthDeepLink` (montado en `Providers` dentro de `CloudProvider`) atiende `App.getLaunchUrl()` y `appUrlOpen` y llama a `completeNativeSignIn`, que canjea el código, conserva la intención de datos locales y navega a `/entrar`.
- **Comprobación manual.** Requiere un dispositivo o emulador con el proyecto regenerado: (1) con la app abierta en `/entrar`, pulsar «Iniciar sesión con Google» y confirmar que la sesión termina en la app y no en el navegador; (2) repetir cerrando la app mientras se completa el flujo y confirmar que el arranque canjea el retorno; (3) cancelar el flujo y confirmar que la app sigue en el formulario. CI no compila Android, así que estas comprobaciones no se automatizan.

### Icono y splash

- `apps/web/assets/` guarda las fuentes de marca: `icon-only.png` (1024²), `icon-foreground.png` e `icon-background.png` para el icono adaptativo, `splash.png` / `splash-dark.png` (2732²) y el wordmark del splash en dos piezas: `splash-icon.png` / `splash-icon-dark.png` (lienzo de 1152² con «akari.» centrado) y `splash-logo.png` / `splash-logo-dark.png` (el mismo wordmark recortado, 652×256).
- El splash nativo usa las variantes **compactas** de esas piezas: `splash-icon-compact.png` / `splash-icon-compact-dark.png` (1152²) y `splash-logo-compact.png` / `splash-logo-compact-dark.png` (652×256). Se recortan del primer fotograma del loader web (la `ı` y el punto), con el mismo tamaño y la misma posición que tendrá la marca al empezar la animación.
- El wordmark se compone como el loader web: Inter 700 a 64 px, «akar» con `letter-spacing: -0.03em`, la `ı` y el punto de acento a 0.2 em. A xxxhdpi son 4× píxeles, así que se pinta a 64 dp, el mismo tamaño que la pantalla de carga de la app.
- `npm run native:assets` genera todas las densidades con `@capacitor/assets` y después aplica `scripts/native-android-splash.mjs`:
  - fija `windowSplashScreenBackground` claro/oscuro para el arranque que sigue al sistema y añade las variantes explícitas `AppTheme.NoActionBarLaunch.Light` / `.Dark` para cuando la app tiene fijado un tema distinto;
  - pinta el mismo wordmark como `android:windowBackground` (claro, oscuro y variantes explícitas), para cubrir el hueco hasta que el WebView pinta;
  - quita el `android:background="@drawable/splash"` cuadrado (se estiraba como fondo de vistas) y el `android:roundIcon` heredado;
  - reescribe `MainActivity` para conservar el splash del sistema hasta que el WebView termina de cargar (`SplashScreen.setKeepOnScreenCondition`), dejar el WebView transparente para que se vea el wordmark de `windowBackground` mientras carga y retirar el splash sin animación (`setOnExitAnimationListener`) cuando la web ya ha pintado.
- **Tema claro/oscuro desde el primer frame.** Android no puede leer el `localStorage` del WebView, así que la web comparte la preferencia antes de hidratar (script del layout) y al cambiarla (`ThemeProvider`) mediante `AkariNative.setTheme`. `MainActivity` la guarda en `SharedPreferences` (`akari_native_theme`), elige la variante de splash y de `windowBackground` antes de instalarlo y ajusta los iconos de las barras del sistema. Así el arranque es limpio aunque la app esté en oscuro con el sistema en claro (o al contrario); en el primer arranque tras instalar esta versión se usa el tema del sistema hasta que la web guarda la preferencia.
- **Arranque desde el buscador del launcher.** El teclado sigue abierto y reduce la altura del WebView, por lo que el loader se centraba más arriba y saltaba al centro real al cerrarse. La actividad arranca con `SOFT_INPUT_ADJUST_NOTHING` para mantener la altura completa; cuando el loader termina, la web llama a `AkariNative.bootDone` y se restaura `adjustResize` para que los formularios sigan comportándose como siempre. Hay un temporizador de seguridad por si la web no llega a avisar.
- El splash nativo pinta el wordmark **compacto** (la `ı` y el punto), el mismo fotograma con el que arranca el ciclo del loader. Así se puede ver la animación completa sin que la marca cambie de tamaño: el punto bota, la `ı` se tumba, la palabra crece hasta «akarı.» y se congela abierta.
- El loader de arranque usa `LoadingScreen boot`: reproduce ese ciclo desde el primer fotograma y se detiene cuando la palabra está completamente abierta (`LOADER_FREEZE_MS`, ~1,4 s); tras 250 ms con el logo completo (`LOADER_BOOT_MIN_MS`, ~1,65 s) la app entra sin que la marca vuelva a compactarse. La salida sube la cortina entera —fondo y marca— durante `LOADER_EXIT_MS` (~420 ms) y deja ver la app que ya está pintada debajo: no se funde el fondo ni se desmonta antes de tiempo, así no se cruzan el logo centrado con el de la cabecera ni queda un hueco de repintado, y la marca sale con la cortina como en el splash nativo. El desbloqueo del espacio local usa `LoadingScreen compact`: se queda congelado en el primer fotograma mientras se abre la bóveda, para que el relevo desde el splash no cambie de imagen. Con `prefers-reduced-motion` se mantiene el fotograma compacto y no se retiene la entrada.
- El parche es necesario porque `android/` no se versiona: hay que ejecutar `native:assets` después de `native:add:android` y antes de compilar.

### Comportamiento en el dispositivo

- **Primer arranque:** necesita red para cargar la URL. Después, el service worker permite abrir el shell y las pantallas visitadas sin conexión, igual que en la PWA.
- **Áreas seguras:** el layout declara `viewport-fit=cover`; `safe-top` protege la cabecera móvil y `safe-bottom` la barra inferior y las hojas. En iOS, `contentInset: 'never'` evita duplicar la inserción: la gestiona el CSS con `env(safe-area-inset-*)`.
- **Botón atrás:** `NativeBackHandler` escucha el evento `backButton` de Capacitor, retrocede en el historial cuando hay navegación y llama a `App.exitApp()` en la raíz.
- **Datos:** la app nativa usa el mismo origen y la misma IndexedDB que la URL cargada; no hay una base distinta ni una copia de los datos.

### Riesgos conocidos

- Capacitor documenta `server.url` para recarga en vivo, no como mecanismo de producción; aquí se usa porque el contenedor necesita la app completa. Si se migra a assets empaquetados, el diseño de rutas debe revisarse.
- Apple puede rechazar una app que solo envuelve una web (guía 4.2). Es un riesgo de producto y de tienda que se decide fuera de este change.
- CI (Linux) valida tipos, lint, pruebas y build web, pero no compila Android ni iOS.

## Documentos relacionados

- [Arquitectura](./arquitectura.md)
- [Puesta en marcha](./puesta-en-marcha.md)
- [Desviaciones y alcance diferido](./desviaciones.md)
