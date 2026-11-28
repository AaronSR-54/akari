# Proposal

## Why

El saldo del resumen y el del detalle de cuenta se presentan con dos composiciones distintas: en el resumen la etiqueta «Saldo total · fecha» va encima del importe y el bloque mide 85 px, mientras que el detalle coloca el importe arriba, la etiqueta debajo y arranca pegado bajo la cabecera con 107 px. Al pasar de una pantalla a la otra el saldo salta de posición, cambia de orden y deja de leerse como el mismo dato. El detalle de cuenta ya fijó el patrón correcto: cifra grande primero, etiqueta debajo y contenido a sangre bajo la cabecera.

## What Changes

- El bloque de saldo del resumen invierte su orden: el importe va primero y «Saldo total · fecha» debajo, con el mismo `gap` de 4 px que el detalle de cuenta.
- En escritorio el bloque añade 12 px de aire arriba y abajo (`pt-3`/`pb-3`), de modo que mide 107 px, igual que el saldo del detalle de cuenta; en tablet y móvil conserva su altura natural y el centrado.
- El resumen pasa a ser una ruta de contenido a sangre, como `/cuentas/[id]`: en escritorio el `main` arranca a 56 px (bajo la cabecera fija) y el saludo deja de reservar un hueco de altura cero en `lg`, así el bloque de saldo empieza a la misma altura que en el detalle.
- La gráfica del resumen reserva los mismos 10 px superiores que la del detalle de cuenta, de modo que el punto más alto y su marcador no quedan ocultos bajo la cabecera fija.
- Sin cambios en la gráfica, en la tarjeta de balance, en los accesos rápidos ni en el panel de últimas cuentas: la gráfica sigue ajustando su altura a la columna izquierda y absorbe el crecimiento del saldo.
- Sin cambios de datos, dominio ni persistencia.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `producto/dashboard-hero`: el saldo del resumen replica la composición, altura y posición del saldo del detalle de cuenta.

## Impact

- Código: `apps/web/src/components/pages/dashboard.tsx` (orden y clases del bloque de saldo, saludo oculto en `lg`) y `apps/web/src/components/shell/app-shell.tsx` (`/` como ruta a sangre).
- Pruebas: comprobación E2E en `e2e/dashboard.spec.ts` del orden importe-etiqueta y de la geometría de escritorio.
- Specs: delta en `producto/dashboard-hero`.
- Documentación: `docs/desarrollo/arquitectura.md` describe el arranque a sangre del resumen.
- Sin cambios en `packages/domain`, `packages/data` ni `packages/tokens`; sin migraciones.
