# Proposal

## Why

akari ya funciona como app local-first en el navegador, pero hoy solo se puede usar como web: no hay manifest, iconos de instalación ni service worker. Por eso no se puede añadir a la pantalla de inicio, no arranca como aplicación y una caída de red impide cargar la interfaz aunque los datos sigan en el dispositivo. La tarjeta pide preparar la distribución como PWA y como app nativa para iOS y Android.

## What Changes

- **PWA instalable**: manifest en `/manifest.webmanifest` con nombre, colores, iconos de 192/512 px y una variante maskable, metadatos de viewport (`viewport-fit=cover`), `theme-color` claro/oscuro, icono de Apple y metadatos `apple-mobile-web-app`.
- **Shell disponible sin conexión**: service worker en producción que precarga el shell y sus assets, sirve navegación con red primero y respaldo en caché, actualiza assets estáticos con la estrategia adecuada, limpia cachés antiguas y MUST NOT cachear peticiones a Supabase ni respuestas con datos privados.
- **Acción «Instalar app» en Ajustes**: tarjeta que usa `beforeinstallprompt` en Android/Chrome, muestra instrucciones en iOS (Compartir → Añadir a inicio), indica cuándo la app ya está instalada o se ejecuta como app nativa y no deja un botón muerto cuando el navegador no permite instalar.
- **Contenedor nativo preparado con Capacitor**: configuración que carga la URL desplegada en un WebView, identificador y nombre de app, scripts para añadir/abrir Android e iOS, manejo del botón atrás de Android y respeto de las áreas seguras. Las carpetas `android/` e `ios/` se generan con un comando y no se versionan.
- **Documentación y pruebas**: nueva guía de PWA y app nativa, actualización de la arquitectura y de las desviaciones, pruebas unitarias del manifest y del hook de instalación, y E2E de manifest, registro del service worker y recarga sin conexión.

## Capabilities

### New Capabilities

- `producto/pwa`: instalación de akari como aplicación, funcionamiento sin conexión del shell, acción de instalación dentro de Ajustes y experiencia dentro del contenedor nativo.

### Modified Capabilities

<!-- Ninguna: el comportamiento existente de shell, datos locales y sincronización se mantiene; la nueva capa se especifica en `producto/pwa`. -->

## Impact

- `apps/web`: `app/manifest.ts`, metadatos del layout raíz, iconos PNG, `public/sw.js`, registro del service worker, hook de instalación, tarjeta de Ajustes, manejador del botón atrás nativo y `capacitor.config.ts`.
- `apps/web/package.json`, `package.json` y `package-lock.json`: dependencias y scripts de Capacitor.
- `.gitignore`: exclusión de `apps/web/android` y `apps/web/ios`.
- `docs/desarrollo`: nueva guía `pwa-nativa.md` y actualización de `arquitectura.md`, `desviaciones.md` y, si la tarjeta lo requiere, `ui-design-system.md`.
- `e2e` y pruebas unitarias de `apps/web`.
- Sin cambios en `packages/domain`, `packages/data`, Dexie, Supabase, copias de seguridad ni esquema remoto.
