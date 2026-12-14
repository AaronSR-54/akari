# Proposal

## Why

La app Android 1.0.7 ya instalada carga el JS nuevo de la web, pero su binario no incluye el complemento de navegador del sistema ni el esquema de retorno. Al pulsar «Iniciar sesión con Google» la llamada al complemento falla y el formulario muestra un banner genérico («No se ha podido abrir el acceso con Google»), sin explicar que hace falta actualizar la app.

## What Changes

- La app nativa comprueba si el complemento de navegador del sistema está disponible antes de iniciar el flujo OAuth.
- Si falta, no se abre nada y el formulario explica que hay que actualizar akari para usar el acceso con Google.
- El resto de plataformas y la app actual no cambian: siguen abriendo el navegador del sistema y volviendo por deep link.

## Capabilities

### New Capabilities

_(ninguna)_

### Modified Capabilities

- `producto/nube-supabase`: el acceso con Google en una app nativa sin el complemento de navegador SHALL avisar de la actualización en lugar de fallar con un error genérico.

## Impact

- Código: `apps/web/src/lib/native-auth.ts` (detección del complemento y mensaje) y `apps/web/src/components/cloud-provider.tsx` (`signInWithGoogle`).
- Pruebas: unitarias del helper y del provider en nativo con y sin complemento.
- Sin dependencias nuevas, sin cambios de base de datos y sin cambios en la app que ya lleva el complemento.
