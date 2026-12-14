# Design

## Context

Ver `proposal.md` para el motivo. Tras el change `android-oauth-deeplink`, la web detecta la plataforma nativa con `isNativePlatform()` y abre el OAuth con `@capacitor/browser`. Las apps instaladas anteriores a ese cambio cargan el JS nuevo (la app envuelve la URL desplegada) pero no exponen el complemento en el bridge nativo, así que la llamada falla.

## Goals / Non-Goals

**Goals:**

- Distinguir «no puedo abrir el navegador» de «el proveedor ha fallado» sin cambios de API.
- Mantener intacto el flujo de la app actual y de la web.

**Non-Goals:**

- Publicar una build nueva (ya hecho: 1.0.8, versionCode 9).
- Reintentar el acceso con otro método en apps antiguas: el retorno por deep link no existe en esos binarios.

## Decisions

### Comprobar la disponibilidad del complemento antes de iniciar el flujo

`Capacitor.isPluginAvailable('Browser')` es síncrono y lee el bridge inyectado, así que se puede consultar en un helper puro junto a `isNativePlatform()`. La comprobación va al principio de `signInWithGoogle`, antes de `signInWithOAuth`, para no pedir una URL que luego no se puede abrir ni registrar intención de datos.

Alternativa descartada: dejar que `Browser.open` falle y traducir el error. Llegaría tarde, obliga a abrir un viaje al SDK y mezcla causas distintas en el mismo mensaje.

### Mensaje único y explícito

Se usa una constante en `native-auth.ts` («Actualiza akari a la última versión para iniciar sesión con Google.») que el formulario pinta en su banner. No se toca `cloudAuthMessage`, que traduce errores de Supabase.

## Risks / Trade-offs

- [`isPluginAvailable` no existe en bridges antiguos] → se comprueba con opcionalidad (`?.`) y, sin función, se trata como complemento ausente; el peor caso es el mensaje de actualización en una app que sí podría abrirlo.
- [Mensaje que no se puede cumplir de inmediato si Play tarda en revisar] → la release 1.0.8 ya está en revisión; el mensaje dice «actualiza» porque la actualización existe.

## Migration Plan

Desplegar la web. No hay migración de datos ni cambios en Supabase.
