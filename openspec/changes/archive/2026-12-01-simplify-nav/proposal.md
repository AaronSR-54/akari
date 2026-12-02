# Proposal

## Why

La navegación principal ofrece cinco destinos en móvil y en escritorio, y uno de ellos, «Cuentas», no lleva a una pantalla de cuentas: abre siempre el detalle de la cuenta activa más antigua, sin listado y sin pista visual de cuál va a abrir. La barra promete plural y entrega una cuenta concreta.

Además, con cinco destinos y el botón central, la barra inferior móvil reparte tres destinos en el grupo derecho y deja a cada uno unos 33 px de ancho a 390 px de viewport. La spec exige 44 px.

Las cuentas ya tienen un acceso más completo en el panel del Resumen, que muestra todas con su saldo y abre cada detalle, y en el buscador global.

## What Changes

- La navegación principal pasa a **cuatro destinos**: Resumen, Movimientos, Grupos y Pagos, en la sidebar de escritorio, la cabecera superior, la cabecera de tablet y la barra inferior móvil.
- **BREAKING**: «Cuentas» deja de ser destino de la navegación principal. Quien lo usaba como atajo debe entrar por el panel del Resumen o el buscador.
- Se retira el enlace dinámico de «Cuentas» hacia la primera cuenta activa y su regla de resolución, junto con el estado activo propio que mantenía en la sección de cuentas.
- Las rutas `/cuentas/{id}` y `/cuentas/{id}/editar` quedan bajo el destino activo **Resumen**, que es donde viven las cuentas.
- El acceso a las cuentas se cubre con el panel de Cuentas del Resumen, el buscador global y los enlaces contextuales existentes (detalle de movimiento, cuota, recurrencia y avisos). No se añade ningún atajo nuevo.
- El aspecto de la barra no cambia: misma superficie flotante, misma píldora que crece al doble, misma etiqueta solo en el activo, mismo botón central y misma fijación al hacer scroll. Solo cambia la lista de destinos.
- Se actualiza `docs/desarrollo/arquitectura.md`, que hoy describe una navegación de cuatro destinos distinta de la implementada.

## Capabilities

### New Capabilities

Ninguna. El cambio no introduce capacidades nuevas.

### Modified Capabilities

- `producto/shell-web`: cambian los destinos de la navegación principal en todas las variantes, desaparece el requisito de acceso directo a cuentas desde la navegación y se define qué destino queda activo en las rutas de cuenta y en la barra inferior móvil.

## Impact

- `apps/web/src/components/nav.ts`: lista de destinos, resolución del enlace de cuentas y regla de destino activo.
- `apps/web/src/components/shell/sidebar.tsx`: `NavList`, `HeaderNav`, `TabletHeader` y `MobileNav`.
- `apps/web/src/components/shell/app-shell.tsx`: deja de calcular y propagar el enlace de cuentas.
- Pruebas: `apps/web/src/components/nav.test.ts`, `apps/web/src/components/shell/sidebar.test.tsx` y `e2e/shell.spec.ts`.
- Documentación: `docs/desarrollo/arquitectura.md`.
- No toca `packages/*`, el esquema de datos, la sincronización ni Supabase.
