# Tasks

> Todo el refactor vive en la rama `refactor`, junto al resto de changes.

## 1. Base

- [x] 1.1 Crear `lib/onboarding.ts` con pasos, metadatos, símbolos y lectura del día de ingreso.
- [x] 1.2 Crear `hooks/use-onboarding-layout.ts` con las dos mediciones de altura.

## 2. Estado y pasos

- [x] 2.1 Crear `hooks/use-onboarding.ts` con inicialización, redirecciones, guardado, demo y cierre.
- [x] 2.2 Extraer `onboarding-stepper.tsx`.
- [x] 2.3 Extraer los pasos `name`, `currency`, `income`, `banks` y `cloud` como componentes presentacionales.
- [x] 2.4 Dejar `pages/onboarding.tsx` como composición.

## 3. Cierre

- [x] 3.1 Añadir pruebas de la utilidad y de la página (recorrido completo y datos de ejemplo).
- [x] 3.2 Ejecutar `typecheck`, `lint`, `test` y `build`; revisar el asistente en escritorio y móvil.
