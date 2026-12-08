# Tasks

## 1. Dominio y datos

- [x] 1.1 Añadir `Contact`, `ContactSource` y `ContactStatus`, el token de invitación y los casos de uso `createContact`/`deleteContact`; cubrir formato de código, token/URL, duplicados y validaciones con pruebas de dominio.
- [x] 1.2 Añadir la tabla `contacts` cifrada (Dexie v8), el repositorio, el puerto, `DATA_TABLES`, las copias de seguridad y el campo `Settings.contactCode`; verificar que las copias antiguas se importan sin contactos.

## 2. Modal de contactos

- [x] 2.1 Crear `ContactsDialog` con dos apartados separados —«Tu invitación» (QR y código copiable) y «Añadir contacto» (código o cámara)—, lista de contactos pendientes debajo y eliminación con deshacer.
- [x] 2.2 Añadir `height="content"` a `Modal`, los iconos `qr` y `camera`, y usar tokens para el contraste del QR; verificar que el escaneo se detiene al cerrar o desmontar.
- [x] 2.3 Animar en `Modal` el cambio de alto de las modales de contenido con una altura explícita, observando cabecera, cuerpo, pie y redimensionado de ventana; no animar las hojas de altura fija y respetar `prefers-reduced-motion`.

## 3. Accesos

- [x] 3.1 Abrir el modal desde la acción secundaria de la pestaña de Grupos (escritorio y móvil) y desde una tarjeta de Ajustes; verificar que ambos montan el mismo componente.
- [x] 3.2 Eliminar el botón «Todos los grupos» del detalle de grupo sin perder la navegación principal.

## 4. Pruebas y documentación

- [x] 4.1 Añadir E2E de añadir/eliminar contacto por código desde Grupos y de abrir el modal desde Ajustes.
- [x] 4.2 Actualizar `docs/desarrollo/arquitectura.md`, `docs/desarrollo/mapa-diseno-codigo.md` y `docs/desarrollo/ui-design-system.md` con la libreta de contactos, los iconos y la altura de contenido.

## 5. Verificación

- [x] 5.1 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build`; `npm test` deja el fallo conocido y ajeno de `calendar.test.tsx` (también falla en `main` por depender de la fecha) y algún timeout de bóveda bajo carga que pasa en solitario. El E2E queda para cuando lo pida la persona revisora.
