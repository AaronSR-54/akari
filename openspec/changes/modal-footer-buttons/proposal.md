# Proposal

## Why

En algunos modales, el pie con las acciones «Guardar» o «Aceptar» vive dentro de la zona desplazable y conserva un margen inferior. Al hacer scroll, el contenido asoma por debajo de los botones y el pie parece flotar sobre el fondo, lo que rompe la sensación de panel cerrado y hace más difícil localizar las acciones.

## What Changes

- El pie del modal pasa a ser una barra de acciones fija al borde inferior visible, translúcida y con desenfoque del contenido que se desplaza por detrás.
- Se elimina el hueco inferior que dejaba ver el contenido nítido detrás de los botones.
- Los botones conservan su tamaño natural y su alineación a la derecha, como ahora; no se estiran ni cambian de orden.
- En hojas inferiores, la barra respeta el área segura del dispositivo.
- El selector Gasto/Ingreso del formulario de movimiento usa el mismo control deslizante que el login, sin cambiar su comportamiento.
- No cambia la API pública del componente `Modal`: quien lo usa sigue pasando las acciones por `footer`, y los modales sin pie mantienen el cuerpo a altura completa.

## Capabilities

### New Capabilities

<!-- Ninguna. -->

### Modified Capabilities

- `producto/componentes`: se añade el comportamiento del pie de acciones de los overlays modales, que debe quedar fijo al fondo del panel y separado del contenido desplazable.

## Impact

- `packages/ui/src/feedback.tsx`: estructura del componente `Modal` y de `BottomSheet`.
- `packages/ui/src/feedback.test.tsx`: pruebas de la nueva disposición del pie.
- `packages/ui/src/segmented.tsx`: soporte de deshabilitado en `TabSwitch`.
- `apps/web/src/components/forms/movement-form.tsx`: selector Gasto/Ingreso con `TabSwitch`.
- `e2e/overlays.spec.ts`: comprobación en navegador de un modal con cuerpo largo.
- Sin cambios en los datos ni en el resto de pantallas que consumen `Modal`.
