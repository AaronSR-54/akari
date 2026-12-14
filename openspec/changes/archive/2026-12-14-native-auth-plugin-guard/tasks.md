# Tasks

## 1. Detección y mensaje

- [x] 1.1 Añadir a `apps/web/src/lib/native-auth.ts` la comprobación `hasBrowserPlugin()` (lectura opcional de `Capacitor.isPluginAvailable`) y la constante del mensaje de actualización, con pruebas unitarias de nativo con complemento, nativo sin complemento y web.
- [x] 1.2 En `signInWithGoogle` (`apps/web/src/components/cloud-provider.tsx`), cortar antes de `signInWithOAuth` cuando la app es nativa y falta el complemento, y lanzar el mensaje de actualización; verificar con una prueba del provider que no se llama al SDK ni se abre nada y que el error es el esperado.

## 2. Compatibilidad del flujo actual

- [x] 2.1 Ajustar las pruebas existentes de nativo para simular el bridge con y sin `isPluginAvailable`, y confirmar que la app actual sigue abriendo el navegador del sistema y que la web no se ve afectada.

## 3. Verificación

- [x] 3.1 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` y confirmar que pasan sin errores.
