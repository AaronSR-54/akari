# Proposal

## Why

Para compartir gastos con otra persona hace falta primero poder añadirla de forma sencilla. Hoy los grupos son locales y los miembros se escriben a mano; no existe una libreta de contactos ni una invitación que se pueda compartir. Además, el detalle del grupo mantiene un acceso redundante a la lista de grupos.

## What Changes

- Nueva libreta de contactos local, cifrada como el resto de datos, con nombre, código de invitación numérico de 8 dígitos, origen (QR o código) y estado pendiente.
- Un modal «Contactos» con dos apartados separados:
  - **Tu invitación**: tu QR y tu código numérico de invitación, listos para copiar;
  - **Añadir contacto**: alta pegando solo el código o escaneando el QR con la cámara; el nombre se resuelve desde el QR o al sincronizar;
  - debajo, la lista de contactos añadidos y la acción de eliminar.
- Acceso al modal desde la pestaña **Grupos** y desde **Ajustes**.
- Las modales animan el cambio de alto al ajustarse al contenido, con una altura explícita mientras están abiertas y respetando el movimiento reducido.
- Los contactos quedan como «Pendientes»: la sincronización real de grupos y cuentas conjuntas llegará en un change posterior.
- Se elimina el botón «Todos los grupos» del detalle de grupo; la navegación de vuelta queda en la navegación principal.
- Sin cambios de sincronización remota, autenticación ni RLS. El código de invitación es local a este dispositivo.

## Capabilities

### New Capabilities

- `producto/contactos`: libreta local, invitación propia por QR/código, alta por QR o código y eliminación.

### Modified Capabilities

- `producto/gastos-grupales`: el detalle de grupo deja de mostrar el acceso redundante «Todos los grupos».

## Impact

- `packages/domain`: entidad `Contact`, codificación/decodificación de invitaciones y casos de uso de alta y borrado.
- `packages/data`: tabla `contacts` cifrada, repositorio, migración de esquema v8 y copias de seguridad.
- `apps/web`: modal de contactos, hook de gestión, accesos en Grupos y Ajustes, retirada del botón «Todos los grupos».
- `packages/ui`: iconos `qr` y `camera`; altura de contenido y animación del cambio de alto en `Modal`.
- Pruebas unitarias, E2E de contactos y documentación de diseño/arquitectura.
- Dependencias nuevas: `qrcode.react` y `@zxing/browser`.
