# Proposal

## Why

La tarjeta «Perfil» de Ajustes es la tarjeta de usuario de la app, pero el QR de contacto propio solo se ve dentro del modal de Contactos y de «Añadir miembro». Además, en los calendarios de pagos los importes de cuatro cifras o más no caben en la celda y sobresalen del cuadrado, aunque el detalle del día sí muestre el importe completo.

## What Changes

- La tarjeta «Perfil» de Ajustes («tarjeta de usuario») muestra solo el QR de contacto propio; al pulsarlo se abre el detalle de invitación ya existente con el QR grande, el código numérico de 8 dígitos y la acción de copiarlo.
- La tarjeta de usuario muestra de forma compacta el estado de cuenta y sincronización (badge y detalle de cambios pendientes o última sincronización), la divisa principal, el día de ingreso principal y, cuando hay cuenta conectada, el correo; desaparecen el subtítulo y los bloques densos de cuenta y sincronización.
- En escritorio, Ajustes se organiza en dos columnas: la tarjeta de perfil con el QR queda fija a la izquierda y todos los demás apartados se apilan en una columna derecha con scroll propio; en móvil se apilan.
- Editar el nombre de usuario desde la tarjeta mantiene las validaciones actuales (obligatorio, máximo 40 caracteres) y actualiza a la vez el shell, el saludo, el texto del QR y el propio QR sin recargar ni reabrir la app.
- El modal de Contactos y el diálogo «Añadir miembro» conservan su invitación con QR y código; ambas superficies comparten el mismo estado, de modo que el código no cambia ni se genera por duplicado.
- En los calendarios de pagos (panel de Pagos, detalle de recurrencia y de plan, y calendario del resumen) los importes visibles en cada día se redondean y compactan a partir de mil unidades con notación abreviada (`1,2k`, `12k`, `1,2M`) para que quepan en la celda sin tocar sus bordes.
- El importe exacto sigue disponible para lectores de pantalla, en el resumen de detalles del día al pasar el ratón y en el resumen del día seleccionado; solo se compacta la etiqueta visual de la celda.

## Capabilities

### New Capabilities

<!-- Ninguna. -->

### Modified Capabilities

- `producto/contactos`: la invitación propia se abre desde el QR de la tarjeta de perfil de Ajustes y comparte nombre y código estable con el modal de Contactos.
- `producto/shell-web`: el panel unificado de perfil y ajustes muestra en la tarjeta de usuario el QR de contacto, el estado de cuenta y sincronización, la divisa principal, el día de ingreso y el correo cuando exista, y refleja la edición del nombre en ella.
- `producto/finanzas-personales`: el calendario de pagos compacta y redondea los importes de las celdas para que no sobresalgan, manteniendo el importe exacto accesible.

## Impact

- `apps/web/src/components/settings-identity-card.tsx`: tarjeta de usuario reducida a QR clicable, divisa principal y correo.
- `apps/web/src/components/contact-invite-panel.tsx`: vista previa del QR para la tarjeta y presentación reutilizable del detalle de invitación en modal y alta de miembro.
- `apps/web/src/components/pages/settings.tsx`: modal «Tu invitación» abierto desde el QR de la tarjeta.
- `apps/web/src/hooks/screens/use-contacts-manager.ts` y un hook compartido de invitación: generación y lectura del código estable sin duplicarlo.
- `apps/web/src/hooks/screens/use-settings-screen.ts`, `apps/web/src/components/pages/settings.tsx` y `apps/web/src/components/settings-contacts-card.tsx`: composición de la tarjeta de perfil y acceso a contactos.
- `apps/web/src/lib/payment-calendar.ts` y `apps/web/src/components/payment-calendar.tsx`: formato compacto de importes por día.
- `packages/ui/src/calendar.tsx`: contención del texto de la etiqueta dentro de la celda del día.
- Pruebas unitarias y E2E en `test/apps/web`, `test/packages/ui` y `e2e/questions-settings.spec.ts`, `e2e/contacts.spec.ts`, `e2e/payments.spec.ts` y `e2e/dashboard.spec.ts`.
- `docs/desarrollo/ui-design-system.md` y `docs/desarrollo/arquitectura.md`: catálogo y decisiones de la tarjeta de usuario y de los importes compactos del calendario.
