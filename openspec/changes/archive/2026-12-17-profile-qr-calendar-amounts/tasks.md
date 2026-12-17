# Tasks

## 1. Invitación de contacto compartida

- [x] 1.1 Crear el hook headless `useContactInvite` en `apps/web/src/hooks/screens/` con la resolución del nombre visible, la lectura de `Settings.contactCode`, la generación con deduplicación de una sola promesa en curso por repositorios, la construcción del token y el copiado con confirmación; verificar con pruebas unitarias en `test/apps/web/src/hooks/screens/use-contact-invite.test.ts` que reutiliza un código guardado, genera uno estable si falta, no lo regenera al cambiar el nombre y no duplica el código con dos montajes concurrentes.
- [x] 1.2 Hacer que `useContactsManager` componga `useContactInvite` en lugar de mantener su propio `useEffect`, `invite` y `copyInvite`; verificar que las pruebas existentes del diálogo de contactos y del alta de miembro siguen pasando y que el código persistido apenas se escribe una vez.

## 2. Invitación en la tarjeta de usuario

- [x] 2.1 Mostrar en `SettingsIdentityCard` solo el QR clicable y, al pulsarlo, abrir el modal «Tu invitación» con `ContactInvitePanel` (QR grande, código de 8 dígitos y copiar); verificar con la prueba de `test/apps/web/src/components/pages/settings.test.tsx` que la tarjeta no muestra el código hasta abrir el detalle y que «Editar» sigue abriendo el diálogo de perfil.
- [x] 2.2 Ajustar la composición responsive de la tarjeta de perfil para que el QR conviva con la identidad en escritorio y se apile en móvil, dejando como información solo la divisa principal y el correo cuando exista cuenta conectada, sin tocar el esquema de datos; verificar con pruebas de renderizado y con la revisión de las clases de tokens usadas (sin valores arbitrarios).
- [x] 2.3 Actualizar `e2e/questions-settings.spec.ts` y `e2e/contacts.spec.ts` para cubrir el QR y código en la tarjeta de perfil, el copiado y la propagación al cambiar el nombre; actualizar `docs/desarrollo/ui-design-system.md` y `docs/desarrollo/arquitectura.md` con la decisión de la tarjeta de usuario y el hook compartido; verificar por revisión de los selectores y de la documentación (la ejecución de E2E queda pendiente de petición explícita).
- [x] 2.4 Reorganizar Ajustes en escritorio en dos columnas: tarjeta de perfil fija a la izquierda y todos los demás apartados apilados en una columna derecha con scroll propio; verificar con pruebas de renderizado y un E2E de geometría que la tarjeta no se mueve al scrollear la columna derecha, y actualizar la documentación de UI y arquitectura.
- [x] 2.5 Completar la tarjeta de perfil con el estado de cuenta y sincronización (badge y detalle de cambios o última sync), el día del ingreso principal junto a la divisa y el correo cuando hay cuenta conectada; verificar con las pruebas de `settings.test.tsx` y actualizar documentación, specs y E2E.
- [x] 2.6 Ordenar los apartados de Ajustes: Apariencia, Pagos, Contactos, Privacidad, Almacenamiento, Datos y copia y Aplicación; verificar con la prueba de orden de `settings.test.tsx` y actualizar la documentación de UI y arquitectura.

## 3. Importes compactos en el calendario de pagos

- [x] 3.1 Implementar el formateador puro de importes de celda en `apps/web/src/lib/payment-calendar.ts` usando `minorDigits`/`factorFor`: mantener la abreviatura actual por debajo de 1000, redondear y abreviar desde 1000 con `k`/`M`, normalizar el acarreo y conservar la divisa solo cuando corresponda; verificar con pruebas en `test/apps/web/src/lib/payment-calendar.test.ts` para importes sin compactar, cuatro cifras, cinco y seis cifras, millones, divisas de 0/2/3 decimales, variante `hideCurrency` y varias divisas en un mismo día.
- [x] 3.2 Aplicar el formateador en `paymentDayBadges` manteniendo el importe exacto en `ariaLabel` y `details`; verificar con pruebas en `test/apps/web/src/components/payment-calendar.test.tsx` y `test/apps/web/src/components/upcoming-installments.test.tsx` que la etiqueta visual compacta y el detalle del día y el resumen exacto siguen disponibles.
- [x] 3.3 Acotar la etiqueta del día en `packages/ui/src/calendar.tsx` con ancho y desbordamiento contenidos (`min-w-0`, `w-full`, `overflow-hidden`, `truncate`) y añadir una prueba en `test/packages/ui/src/calendar.test.tsx` con una etiqueta larga; verificar que las pruebas del calendario y de tokens pasan.
- [x] 3.4 Actualizar `e2e/payments.spec.ts` y `e2e/dashboard.spec.ts` con un pago de cuatro cifras o más que compruebe la etiqueta compacta en la celda y el importe exacto en el resumen del día; actualizar `docs/desarrollo/ui-design-system.md` y `docs/desarrollo/arquitectura.md` con la regla de compactado y verificar por revisión de los selectores y de la documentación (la ejecución de E2E queda pendiente de petición explícita).

## 4. Verificación de integración

- [x] 4.1 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` y comprobar que terminan sin errores.
- [x] 4.2 Ejecutar solo los specs E2E potencialmente afectados por el change (`questions-settings`, `contacts`, `shell`, `payments`, `dashboard`, `onboarding`, `pwa`, `legal`, `vault` y `a11y`) y dejar la suite completa para el cierre/PR.

## Workflow follow-up

- Ejecutar `npm run e2e` cuando la persona lo pida expresamente y corregir cualquier selector o expectativa que falle.
- Archivar el change y abrir la PR solo cuando la persona lo solicite explícitamente.
