# Design

## Context

La app es un Next.js 16 (App Router, webpack) con todas las pantallas como componentes cliente y rutas dinámicas con identificadores (`/movimientos/[id]`, `/cuentas/[id]`, `/cuotas/[id]`, `/grupos/[id]`, `/recurrentes/[id]`). Los datos viven en IndexedDB cifrada y la nube es opcional; no hay API propia. Los assets públicos son imágenes de bancos y el icono SVG de la app. No existe manifest, service worker, icono PNG ni metadatos de instalación.

El shell ya usa `env(safe-area-inset-bottom)` en `apps/web/app/globals.css` y en las hojas de `packages/ui`, pero el documento no declara `viewport-fit=cover`, así que iOS no aplica esas inserciones. El E2E arranca con `next build && next start`, es decir, en producción, y Playwright usa un contexto nuevo por prueba.

El despliegue a Vercel está en un change aparte (`vercel-deploy`) y todavía no hay URL pública estable. La app nativa se prepara como contenedor de la URL desplegada, no como export estático: las rutas dinámicas impiden `output: 'export'` sin refactorizar URLs y datos.

## Goals / Non-Goals

**Goals:**

- Que akari se pueda instalar desde Chrome/Android, Safari/iOS y escritorio, y se abra en modo `standalone`.
- Que el shell y las pantallas visitadas funcionen sin conexión, sin tocar la fuente de verdad local ni el cifrado.
- Que Ajustes explique el estado real de instalación en cada plataforma, sin botones que no hagan nada.
- Dejar un contenedor Capacitor reproducible, con scripts y documentación, que use la URL desplegada y respete las áreas seguras y el botón atrás.
- Mantener `npm run typecheck`, `lint`, `test`, `build` y `e2e` en Linux, sin exigir Xcode ni Android Studio en CI.

**Non-Goals:**

- No se refactorizan rutas dinámicas ni se hace `output: 'export'`.
- No se versionan `apps/web/android` ni `apps/web/ios`, ni se configuran firmas, tiendas o publicación.
- No se añaden push, notificaciones nativas, widgets ni una app React Native.
- No se cachean datos financieros ni respuestas de Supabase en la caché HTTP.
- No se implementa una pantalla de actualización con aviso al usuario; el service worker se actualiza solo.
- No se resuelve el rechazo potencial de Apple a apps que solo envuelven una web; es un riesgo de producto documentado.

## Decisions

### Manifest como ruta de Next y colores desde tokens

`apps/web/app/manifest.ts` exporta `MetadataRoute.Manifest` y lee los colores de `@akari/tokens` (`surface/canvas`, `text/primary`, `accent/default`) para no duplicar la paleta. Next sirve `/manifest.webmanifest` y enlaza el manifest automáticamente. El layout raíz añade `viewport` con `viewportFit: 'cover'`, `themeColor` claro/oscuro por `prefers-color-scheme`, `appleWebApp` y el icono de Apple.

Los iconos se generan una vez desde `apps/web/app/icon.svg` y se versionan como PNG: 192, 512, maskable 512 y Apple 180. La variante maskable usa fondo de lienzo y el logotipo dentro de la zona segura. Se documenta el comando de generación con ImageMagick; no se añade una dependencia de build solo para eso.

*Alternativa descartada:* manifest estático en `public/`. La ruta de Next permite tipar y reutilizar tokens, y no obliga a mantener colores a mano.

### Service worker propio, sin plugin

Se escribe `apps/web/public/sw.js` en JavaScript sin build. Evita añadir `next-pwa`/Serwist y su integración con webpack y Next 16, y deja explícitas las reglas que importan: qué se precarga, qué nunca se cachea y cómo se limpia. El coste es mantener una versión propia y bumpear `SW_VERSION` cuando cambie la estrategia.

**Estrategia:**

| Petición | Estrategia |
| --- | --- |
| Navegación (`mode: navigate`) | Red primero; si falla, caché de la URL; si no, `/` cacheado; último recurso, HTML mínimo de «Sin conexión» |
| Payloads RSC (`?_rsc` o cabecera `RSC`) | Red primero con respaldo en caché, para que las pantallas visitadas naveguen sin red |
| `/_next/static/**`, `/icons/**`, `/banks/**`, fuentes | Caché primero con revalidación en segundo plano |
| Otros GET del mismo origen | Red primero con respaldo en caché |
| Otros métodos, Supabase y cualquier origen distinto | Sin interceptar: los gestiona el navegador |

En `install` se precarga `/` y el manifest, se lee el HTML de `/` para extraer los `/_next/static/**` referenciados y se cachean con `Promise.allSettled`, de modo que un asset opcional caído no invalide la instalación. En `activate` se borran las cachés que no coinciden con `SW_VERSION` y se hace `clients.claim()`. Se usa `self.skipWaiting()` para que una versión nueva tome el control al recargar; el riesgo de un chunk viejo en una pestaña abierta se acepta y se mitiga manteniendo la navegación con red primero.

`next.config.mjs` añade cabeceras para que `/sw.js` y `/manifest.webmanifest` se sirvan con `Cache-Control: no-cache` y `Service-Worker-Allowed: /`, y el SW no se quede pegado tras un despliegue.

*Alternativas descartadas:* plugin de PWA (más dependencias y menos control sobre RSC y Supabase) y generar el SW en postbuild (Next no expone de forma estable la lista de chunks del App Router).

### Registro solo en producción y limpieza en desarrollo

`ServiceWorkerRegistrar` es un componente cliente montado en el layout raíz. En producción registra `/sw.js`; en desarrollo, si encuentra un SW previo en el mismo origen, lo desregistra y limpia sus cachés para que un build de producción anterior no contamine `next dev`. No muestra UI ni bloquea el render.

### Hook headless para la instalación y tarjeta en Ajustes

`useInstallPrompt` concentra la lógica: `beforeinstallprompt` (con `preventDefault` y evento guardado), `appinstalled`, `display-mode: standalone`, `navigator.standalone`, detección de iOS/iPadOS y detección de Capacitor vía `window.Capacitor?.isNativePlatform?.()`. Expone `canPrompt`, `isStandalone`, `isNative`, `platform` y `promptInstall()`.

`SettingsInstallCard` solo presenta: botón cuando hay prompt, instrucciones cuando es iOS, estado «ya instalada» en `standalone`, estado «app nativa» en Capacitor y explicación del menú del navegador en el resto. Se añade a la rejilla de `/ajustes` como tarjeta de ancho completo para no romper las filas existentes. Usa `Card`, `SectionHeader`, `Button` y `Banner` de `@akari/ui`, sin valores literales.

*Alternativa descartada:* botón global de instalación en el shell. Ajustes es el sitio donde ya vive la configuración del dispositivo y evita ruido en la navegación principal.

### Capacitor como contenedor remoto, no como export estático

`apps/web/capacitor.config.ts` declara `appId: 'com.akarifinance.app'`, `appName: 'akari', `webDir: 'public'` y `server.url` leída de `CAPACITOR_SERVER_URL`. Si la variable falta, el arranque del CLI falla con un mensaje claro: sin URL no hay app que cargar y no se debe empaquetar una carpeta de imágenes de bancos como si fuera la app. La URL debe ser HTTPS; solo se activa `cleartext` para URLs `http://` de desarrollo.

Se añaden scripts en `apps/web/package.json` (`native:add:android`, `native:add:ios`, `native:sync`, `native:open:android`, `native:open:ios`) y envoltorios en la raíz. Las carpetas `apps/web/android` y `apps/web/ios` se generan con `cap add` y quedan en `.gitignore`; la documentación explica que requieren Android Studio o Xcode y que CI no las construye.

`NativeBackHandler`, componente cliente montado en el layout raíz, importa `@capacitor/core` y `@capacitor/app` de forma dinámica, escucha `backButton` y hace `history.back()` si `canGoBack`; en la raíz llama a `App.exitApp()`. No se ejecuta nada en web normal.

**Áreas seguras:** el layout declara `viewport-fit=cover`; se añade una utilidad `safe-top` para la cabecera móvil y se conserva `safe-bottom` para la barra inferior y las hojas. En iOS se configura `contentInset: 'never'` para no duplicar la inserción: la gestiona el CSS con `env(safe-area-inset-*)`.

**Service worker en nativo:** se mantiene el registro también dentro del WebView. La URL remota es HTTPS y el SW permite abrir el shell sin red tras la primera carga; la app nativa no usa una base distinta, así que IndexedDB sigue siendo la fuente de verdad. Si un día se opta por assets empaquetados, este diseño se revisa.

*Alternativas descartadas:* export estático con refactor de rutas (demasiado alcance y cambio de URLs) y versión nativa con carpetas versionadas (miles de ficheros generados que CI no puede validar).

### Dependencias y worktrees

Capacitor añade dependencias a `apps/web/package.json`: `@capacitor/core` y `@capacitor/app` en `dependencies`; `@capacitor/cli`, `@capacitor/android` y `@capacitor/ios` en `devDependencies`. El `package-lock.json` se regenera en el checkout principal, nunca ejecutando `npm install` dentro del worktree, porque eso reescribiría los enlaces de `node_modules`. Si el worktree necesita reparar los enlaces tras instalar, se repite `claim` sobre el mismo change.

### Pruebas

- Unitarias: `manifest.ts` devuelve los iconos, colores y `display` esperados; `useInstallPrompt` cubre prompt disponible, iOS, `standalone`, nativo, `appinstalled` y navegador sin prompt.
- E2E (`e2e/pwa.spec.ts`): el documento enlaza el manifest y sus campos son correctos; el SW se registra y controla la página; tras cargar con datos demo, `context.setOffline(true)` y recargar se ve el shell; Ajustes muestra la tarjeta y el texto adecuado en Chromium headless (sin `beforeinstallprompt`) y con un `beforeinstallprompt` simulado.
- La prueba de offline espera a `navigator.serviceWorker.ready` y a que haya controlador, y restaura la conexión al terminar. Cada prueba usa un contexto nuevo, así que la caché no se filtra.

## Risks / Trade-offs

- **Caché obsoleta tras un despliegue** → navegación con red primero, `SW_VERSION` versionado y cabeceras `no-cache` para `/sw.js`; una versión nueva limpia las cachés anteriores.
- **Chunk viejo en una pestaña abierta durante el despliegue** → `skipWaiting` puede activar el SW nuevo mientras queda una pestaña con el build anterior. Se acepta porque la app se recarga con frecuencia y los assets antiguos permanecen en la caché anterior hasta la activación; si aparece un fallo de chunk, una recarga lo resuelve.
- **Offline limitado a lo visitado** → las pantallas no visitadas pueden no tener su payload RSC en caché. Se documenta en la guía y la spec lo permite explícitamente.
- **RSC cacheado y datos de nube** → solo se cachean respuestas del mismo origen; Supabase es cross-origin y queda fuera. La caché contiene HTML/JS público, no importes ni entidades.
- **iOS no ofrece prompt de instalación** → la tarjeta muestra instrucciones manuales; no se simula un botón.
- **Apple puede rechazar un wrapper web (guía 4.2)** → es un riesgo de producto y de tienda, no técnico; se documenta y la publicación queda fuera de este change.
- **La app nativa necesita red en el primer arranque** → la URL es remota y el SW aún no tiene caché. Tras la primera carga funciona sin red; la guía lo explica.
- **`viewport-fit=cover` en Safari web** → puede solapar la cabecera con el notch si falta inserción superior. Se añade `safe-top` a la cabecera móvil y se revisa en el E2E móvil.
- **Capacitor no se puede verificar en CI Linux** → CI valida tipos, lint, tests y build web; la generación y apertura nativa es una verificación manual documentada.
- **Dependencias nuevas y worktrees** → se instalan en el checkout principal y se repara el claim si hace falta; se documenta en la guía.
- **Service worker en desarrollo** → un SW de producción en el mismo puerto puede servir código viejo. El registro se limita a producción y el componente desregistra en desarrollo.

## Migration Plan

- Cambio aditivo: no hay migración de Dexie, Supabase ni copias. Al desplegar, los clientes reciben el manifest y el SW en la siguiente carga; el SW se activa y limpia cachés antiguas.
- Rollback: retirar el registro y publicar un `sw.js` que se desregistre y borre sus cachés (kill switch), o volver a la versión anterior y asumir que el SW antiguo sigue controlando hasta que el navegador lo actualice. Los datos locales no se tocan en ningún caso.
- App nativa: no hay nada desplegado; las carpetas generadas se pueden borrar y regenerar con los scripts. La URL se cambia solo con `CAPACITOR_SERVER_URL`.

## Open Questions

Ninguna que cambie el alcance, el enfoque o el desglose de tareas. La URL definitiva de Vercel se toma de `CAPACITOR_SERVER_URL` cuando el change de despliegue esté disponible.
