# Tasks

## 1. Manifest, iconos y metadatos

- [x] 1.1 Generar desde `apps/web/app/icon.svg` los PNG versionados `apps/web/public/icons/icon-192.png`, `icon-512.png` e `icon-maskable-512.png` (fondo de lienzo y logotipo dentro de la zona segura) y `apps/web/app/apple-icon.png` de 180 px; verificar con `identify` que cada archivo tiene el tamaño y el modo de color esperados y que el maskable deja margen suficiente.
- [x] 1.2 Crear `apps/web/app/manifest.ts` con nombre, nombre corto, descripción, `start_url` y `scope` en `/`, `display: standalone`, idioma `es`, colores leídos de `@akari/tokens` y los iconos anteriores con sus `purpose`; verificar con una prueba unitaria que el manifest devuelve los campos, tamaños y colores esperados.
- [x] 1.3 Añadir al `apps/web/app/layout.tsx` el `viewport` con `viewportFit: 'cover'` y `themeColor` claro/oscuro, y los metadatos `appleWebApp` y de iconos; añadir en `apps/web/next.config.mjs` las cabeceras `no-cache` de `/manifest.webmanifest`; verificar con `e2e/pwa.spec.ts` que el HTML enlaza el manifest, declara `theme-color` y `apple-touch-icon`, y que el manifest responde con los campos correctos.
- [x] 1.4 Documentar en `docs/desarrollo/arquitectura.md` la capa PWA (manifest, iconos, metadatos) y en `docs/desarrollo/desviaciones.md` que la app móvil se prepara como PWA y contenedor Capacitor, no como React Native; verificar que los documentos nombran los mismos archivos y comandos que el código.

## 2. Shell sin conexión

- [x] 2.1 Escribir `apps/web/public/sw.js` con `SW_VERSION`, precarga de `/` y del manifest, extracción de los `/_next/static/**` del HTML, navegación con red primero y respaldo en caché, RSC con red primero, assets estáticos con caché primero y revalidación, exclusión de orígenes distintos y de métodos que no sean GET, limpieza de cachés antiguas en `activate` y HTML mínimo de emergencia; añadir en `apps/web/next.config.mjs` las cabeceras `no-cache` y `Service-Worker-Allowed` de `/sw.js`; verificar con `npm run build` y una comprobación manual de las cabeceras con el servidor de producción.
- [x] 2.2 Crear `apps/web/src/components/service-worker-registrar.tsx` y montarlo en el layout raíz: registra `/sw.js` solo en producción y, en desarrollo, desregistra un service worker previo y limpia sus cachés; verificar con pruebas unitarias de ambos caminos usando un `navigator.serviceWorker` simulado.
- [x] 2.3 Ampliar `e2e/pwa.spec.ts` para esperar a `navigator.serviceWorker.ready` y al controlador, comprobar que el service worker registrado es el esperado y que, tras cargar la demo, `context.setOffline(true)` con recarga y navegación a una pantalla visitada siguen mostrando el shell y los datos locales, restaurando la conexión al final; verificar con `npm run e2e -- e2e/pwa.spec.ts`.
- [x] 2.4 Documentar en `docs/desarrollo/pwa-nativa.md` la estrategia de caché, el límite de las pantallas no visitadas, el rollback con un service worker de desregistro y la comprobación manual sin conexión; verificar que el documento coincide con `sw.js` y con las cabeceras de `next.config.mjs`.

## 3. Instalación en Ajustes

- [x] 3.1 Crear `apps/web/src/hooks/use-install-prompt.ts` con detección de `beforeinstallprompt`, `appinstalled`, `display-mode: standalone`, `navigator.standalone`, iOS/iPadOS y Capacitor, y una acción `promptInstall()` que resuelva el resultado; verificar con pruebas unitarias de prompt disponible, aceptado, rechazado, iOS, instalada, nativa y navegador sin prompt.
- [x] 3.2 Crear `apps/web/src/components/settings-install-card.tsx` y añadirlo a `/ajustes` como tarjeta de ancho completo, con botón, instrucciones de iOS, estado instalado, estado nativo y explicación del menú del navegador; verificar con pruebas de componente de cada estado y con `e2e/pwa.spec.ts` en Chromium headless y con un `beforeinstallprompt` simulado.
- [x] 3.3 Actualizar `docs/desarrollo/ui-design-system.md` con el patrón de la tarjeta «Aplicación» y el uso de `safe-top`/`safe-bottom` en la app instalada; verificar que `npm test` sigue pasando la comprobación del catálogo de componentes.

## 4. Contenedor nativo con Capacitor

- [x] 4.1 Añadir a `apps/web/package.json` `@capacitor/core` y `@capacitor/app` en `dependencies` y `@capacitor/cli`, `@capacitor/android` y `@capacitor/ios` en `devDependencies`, crear `apps/web/capacitor.config.ts` con `com.akarifinance.app`, `akari`, `webDir` y `server.url` desde `CAPACITOR_SERVER_URL` (fallo claro si falta), añadir los scripts `native:add:*`, `native:sync` y `native:open:*`, y excluir `apps/web/android` y `apps/web/ios` en `.gitignore`; instalar las dependencias en el checkout principal y reparar los enlaces del worktree si hace falta; verificar con `npm run typecheck`, `npm run lint` y una ejecución de `native:sync` sin URL que falla con el mensaje esperado.
- [x] 4.2 Crear `apps/web/src/components/native-back-handler.tsx` y montarlo en el layout raíz: importa `@capacitor/core` y `@capacitor/app` de forma dinámica, retrocede con `history.back()` cuando hay historial y sale con `App.exitApp()` en la raíz; añadir la utilidad `safe-top` y aplicarla a la cabecera móvil; verificar con pruebas unitarias del manejador (web, historial y raíz) y con el E2E móvil de desbordamiento del shell.
- [x] 4.3 Completar `docs/desarrollo/pwa-nativa.md` con los requisitos de Android Studio/Xcode, el flujo `android`/`ios`, la variable `CAPACITOR_SERVER_URL`, el primer arranque con red, las áreas seguras, el botón atrás y el riesgo de la guía 4.2 de Apple; actualizar `docs/desarrollo/arquitectura.md` y `docs/desarrollo/desviaciones.md`; verificar que cada comando documentado existe en los scripts y que las carpetas nativas siguen ignoradas por Git.

## 5. Verificación integrada

- [x] 5.1 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` y corregir cualquier fallo introducido por el cambio hasta que los cuatro comandos terminen correctamente.
- [x] 5.2 Ejecutar `npm run e2e` completo y confirmar que las pruebas nuevas de PWA no interfieren con las existentes y que el service worker no deja caché entre contextos.
- [x] 5.3 Revisar el frontal con `npm run preview:worktree` en escritorio y móvil: manifest e iconos, Ajustes con la tarjeta de instalación, recarga sin conexión tras la primera visita y ausencia de desbordes o solapes con `viewport-fit=cover`; si hay SDK nativo disponible, generar Android/iOS con los scripts y comprobar áreas seguras y botón atrás.

## Workflow follow-up

- Archivar el change y abrir la PR solo cuando la persona lo pida.
- Ejecutar el E2E completo y la revisión manual antes de archivar.
- No versionar `apps/web/android`, `apps/web/ios` ni artefactos nativos generados.
