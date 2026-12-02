# Tasks

## 1. Base de dominio y componentes

- [x] 1.1 Añadir a `packages/domain/src/accounts.ts` el cálculo del saldo de una cuenta después de un movimiento, con orden por fecha, `createdAt` e `id`, y exportarlo; verificar con pruebas unitarias de movimientos del mismo día y de otra cuenta.
- [x] 1.2 Añadir `DetailField` a `packages/ui/src/layout.tsx` con fondo `surface-inverse`, etiqueta, valor truncado y `className`; ajustar `DetailColumns` al reparto 35/65 y a la referencia de la columna lateral; verificar con una prueba de `layout.test.tsx` que el bloque y la rejilla renderizan y conservan el texto.
- [x] 1.3 Ampliar `layout.test.tsx` para cubrir que los componentes de UI siguen sin colores hexadecimales literales.

## 2. Detalles de Pagos, recurrencia y cuota

- [x] 2.1 Migrar el detalle de recurrencia a `DetailColumns` con 35/65 y sus datos a una rejilla flexible de `DetailField`; verificar que `recurrence-detail.test.tsx` sigue pasando y que la pantalla muestra los mismos datos.
- [x] 2.2 Migrar el detalle de cuota a `DetailColumns` y `DetailField` con el mismo patrón; verificar que `installment-detail.test.tsx` sigue pasando.
- [x] 2.3 Ajustar la pantalla de Pagos al nuevo `DetailColumns` y comprobar que mantiene la columna sticky y el scroll propio; verificar con `payments.test.tsx`.

## 3. Página de detalle de movimiento

- [x] 3.1 Crear la ruta `apps/web/app/(app)/movimientos/[id]/page.tsx` y la pantalla `movement-detail.tsx` con cabecera de importe, concepto y acciones, `DetailColumns` y los bloques de dato, incluido el saldo tras el movimiento; verificar que la pantalla renderiza un movimiento existente y el estado de no encontrado.
- [x] 3.2 Implementar la edición dentro de la página con `MovementForm` y `updateMovement`, y el borrado con confirmación en la página, deshacer y vuelta al listado; verificar con pruebas de la pantalla y de las acciones.
- [x] 3.3 Reemplazar los accesos de la modal en el listado de movimientos, el resumen y el detalle de cuenta por enlaces a `/movimientos/<id>`; retirar `MovementDetailDialog` y sus usos; verificar que no quedan referencias y que `movements`, `dashboard` y `account-detail` pasan sus pruebas.
- [x] 3.4 Añadir o actualizar las pruebas E2E del acceso al detalle desde las tres listas, la edición en página y el borrado con deshacer.

## 4. Fechas completas y navegación lateral

- [x] 4.1 Cambiar `formatLongDate` a «2 de enero de 2026» y sustituir las fechas de texto de detalles, filas y metadatos; conservar abreviaturas en calendario, ejes y etiquetas compactas; verificar con pruebas de `format` y de las pantallas afectadas.
- [x] 4.2 Centrar el icono y la etiqueta de cada destino de la sidebar y retirar el centrado de la cabecera superior alternativa; verificar con `sidebar.test.tsx` que los destinos conservan href, estado activo y texto accesible.
- [x] 4.3 Actualizar `docs/desarrollo/arquitectura.md` y `docs/desarrollo/desviaciones.md` con la ruta de detalle de movimiento, el patrón de detalle y el formato de fecha; verificar que la documentación describe las rutas y componentes implementados.

## 5. Verificación de integración

- [x] 5.1 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` en el worktree y corregir lo que falle.
- [x] 5.2 Ejecutar `npm run preview:worktree` y revisar manualmente Pagos, una recurrencia, una cuota y un movimiento en escritorio y móvil.

## Workflow follow-up

- Archivar el change cuando la revisión esté aprobada.
- Publicar la rama y abrir la PR contra `main` sin mergear.
