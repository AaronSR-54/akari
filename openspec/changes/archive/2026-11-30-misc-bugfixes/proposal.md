# Proposal

## Why

Varias incidencias pequeñas comparten la misma causa: valores de ejemplo, fechas fijas y composiciones visuales de la demo se filtran a la experiencia real. Agruparlas en un solo change permite corregirlas con una única rama y una única PR sin mezclar cambios de alcance mayor.

## What Changes

- El reloj de la aplicación usa por defecto la fecha real del dispositivo; `NEXT_PUBLIC_AKARI_NOW` sigue permitiendo fijar una fecha para demos y E2E.
- El saldo del resumen, del listado de movimientos y del compromiso mensual de Pagos muestra `0,00 €` en la divisa principal cuando todavía no hay importes, en lugar de `—`.
- El nombre de la demo («Marta») deja de ser el nombre por defecto de cualquier perfil real y no se envía al perfil remoto. El nombre se resuelve con el perfil local, el remoto o, en su defecto, el correo de la cuenta.
- Se retira la tarjeta «Primeros pasos» del resumen, la invitación de una cuenta sin movimientos y el banner «Primer paso completado» del detalle de cuenta.
- El fondo de la modal de avisos se difumina a pantalla completa, incluida la cabecera, dejando nítidos solo la campana y el panel.
- La tarjeta de últimos movimientos del resumen ocupa el alto completo de su columna en escritorio aunque haya pocos o ningún movimiento.

## Capabilities

### New Capabilities

_Ninguna._

### Modified Capabilities

- `producto/dashboard-hero`: la fecha del saldo deja de ser fija, el saldo sin importes muestra cero y últimos movimientos ocupa el alto completo de su columna.
- `producto/finanzas-personales`: el saldo dinámico del listado y el compromiso mensual muestran cero en lugar de un guion cuando no hay importes.
- `producto/datos-locales`: el nombre del perfil deja de caer en el nombre de la demo y el seed de ejemplo conserva «Marta» solo en modo demo.
- `producto/nube-supabase`: el perfil remoto no recibe el nombre de la demo y desaparece la guía de «Primeros pasos» dentro de la app.
- `producto/avisos`: el desenfoque del fondo cubre todo el viewport y toda la cabecera salvo la campana y el panel.

## Impact

- `apps/web`: `lib/clock.ts`, `lib/profile.ts`, `components/cloud-provider.tsx`, `components/shell/sidebar.tsx`, `components/shell/notifications-panel.tsx`, `components/pages/dashboard.tsx`, `components/pages/movements.tsx`, `components/pages/payments.tsx`, `components/pages/account-detail.tsx` y `components/pages/settings.tsx`.
- `packages/domain`: `defaultSettings` deja de incluir un nombre de perfil.
- `packages/data`: `loadDemoDatabase` fija «Marta» solo para la demo y se revisa la versión del seed.
- `playwright.config.ts`: fija `NEXT_PUBLIC_AKARI_NOW` para que el E2E siga siendo determinista.
- Documentación en `docs/desarrollo/` sobre el reloj y la demo.
