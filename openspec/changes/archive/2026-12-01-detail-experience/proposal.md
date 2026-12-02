# Proposal

## Why

Las pantallas de detalle han crecido por separado: el detalle de un movimiento vive en una modal que oculta el contexto y no se puede enlazar, los datos de recurrencias y cuotas se muestran como filas con borde que no encajan con el resto de la app, y las fechas aparecen a veces abreviadas. Un patrón único de detalle —columnas, bloques de datos y fechas completas— hace la app más legible y reutiliza lo que ya funciona en Pagos.

## What Changes

- El detalle de un movimiento deja de ser una modal y pasa a ser una página en `/movimientos/<id>`, con el mismo esquema de detalle que Pagos, recurrencias y cuotas. La modal de alta de movimiento se mantiene; el detalle, la edición y el borrado ocurren en la página.
- El detalle muestra los saldos de la cuenta antes y después del movimiento, calculados con el mismo orden cronológico que usa la app para el saldo diario, el calendario del mes con el día seleccionado y el contexto del día, del mes y de sus vínculos.
- El esquema de dos columnas de detalle se centraliza en `DetailColumns` con columna lateral al 35 % y contenido al 65 % en escritorio.
- Los datos de los detalles pasan a bloques hundidos con etiqueta y valor, en una rejilla de como máximo tres columnas.
- Las fechas mostradas como texto usan el formato completo «2 de enero de 2026» en toda la app; el calendario, los ejes y las etiquetas compactas conservan su formato corto por espacio.
- La navegación lateral centra el icono y la etiqueta de cada destino.
- **BREAKING**: los enlaces al detalle de movimiento pasan de abrir una modal a navegar a `/movimientos/<id>`; se retira `MovementDetailDialog`.

## Capabilities

### New Capabilities

- Ninguna: el detalle de movimiento ya pertenece a `producto/finanzas-personales`.

### Modified Capabilities

- `producto/finanzas-personales`: el detalle de movimiento pasa a página con edición y borrado en la propia pantalla, muestra el saldo tras el movimiento y conserva las acciones de alta en modal.
- `producto/componentes`: se define la presentación de fechas completas en texto y el bloque de dato oscuro reutilizable de los detalles.
- `producto/shell-web`: la navegación lateral centra sus destinos.

## Impact

- `apps/web`: nueva ruta `app/(app)/movimientos/[id]`, pantalla de detalle, enlaces desde listado, resumen y detalle de cuenta, y retirada de la modal de detalle.
- `packages/ui`: `DetailColumns` y `DetailField` (bloques de dato), y el formato de fecha completo compartido.
- `packages/domain`: cálculo del saldo de la cuenta después de un movimiento.
- `docs/desarrollo/arquitectura.md` y `docs/desarrollo/desviaciones.md`: rutas y patrón de detalle.
- Pruebas: unitarias del saldo tras el movimiento y de los componentes de detalle, y E2E del acceso al detalle desde las tres listas.
