# Tasks

## 1. Barra de acciones del modal

- [x] 1.1 Convertir el pie de `Modal` en una barra `sticky` al borde inferior dentro del área desplazable, sin padding después de ella; verificar que el contenido deja de mostrar una franja nítida por debajo de los botones.
- [x] 1.2 Exponer `data-modal-scroll`, `data-modal-body` y `data-modal-footer` y comprobar que la barra es hermana del contenido dentro del contenedor con scroll.
- [x] 1.3 Aplicar a la barra `bg-surface-raised/80` y `backdrop-blur-md`, manteniendo las acciones con ancho natural, `justify-end`, `gap-2` y `flex-wrap`; verificar en la prueba unitaria que la barra declara ambos estilos.
- [x] 1.4 Trasladar el `env(safe-area-inset-bottom)` del panel de `BottomSheet` a la barra; verificar en la prueba unitaria que la barra de la hoja recibe el área segura y el panel no.

## 2. Selector Gasto/Ingreso

- [x] 2.1 Sustituir `SegmentedControl` por `TabSwitch` en `movement-form.tsx` y añadir soporte de `disabled` a `TabSwitch`; verificar que la prueba de solo lectura de `movement-form.test.tsx` sigue deshabilitando el selector.
- [x] 2.2 Actualizar las pruebas E2E que consultaban el selector como `group`/`button` para usar `tablist`/`tab` y `aria-selected`; verificar con `npx playwright test --list e2e/movement-detail.spec.ts e2e/movement-dialog.spec.ts`.

## 3. Pruebas

- [x] 3.1 Actualizar `packages/ui/src/feedback.test.tsx` para comprobar la barra fija, translúcida y fuera del contenido, además del caso sin acciones; verificar con `npx vitest run packages/ui/src/feedback.test.tsx`.
- [x] 3.2 Actualizar la comprobación geométrica de `e2e/overlays.spec.ts` para usar el contenedor con scroll y validar el desenfoque y el fondo translúcido; verificar que compila con `npx playwright test --list e2e/overlays.spec.ts`.

## 4. Verificación de integración

- [x] 4.1 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` y comprobar que terminan sin errores.
