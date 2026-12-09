# Proposal

## Why

Hoy los movimientos solo pueden darse de alta uno a uno o restaurando una copia completa, y el onboarding anuncia una importación CSV que todavía no existe. Quien llega con meses de historial en el extracto de su banco no tiene un atajo razonable para empezar, así que la app arranca vacía o exige teclear cada gasto.

## What Changes

- Añadir un flujo de importación de movimientos desde un archivo CSV o Excel (`.xlsx` y `.xls`), lanzable desde **Movimientos** y desde el **dashboard**.
- Detectar automáticamente el formato de los bancos habituales del catálogo mediante presets de cabecera, sin descargar nada ni depender de servicios remotos. En Excel se lee la primera hoja y se localiza la fila de cabecera aunque el extracto traiga títulos encima.
- Ofrecer un **mapeo manual** cuando el archivo no coincide con ningún preset: elegir delimitador, columnas de fecha, concepto, importe, tipo y categoría, y formato de fecha e importe.
- Mostrar una **vista previa** de las filas interpretadas (fecha, concepto, importe, tipo, categoría y errores) antes de confirmar, en ambos caminos (preset y mapeo manual).
- **Guardar la configuración de mapeo para un banco concreto** y reutilizarla en la siguiente importación de ese mismo banco.
- Elegir la cuenta destino; la categoría se toma de la columna del CSV y se resuelve contra el catálogo local. Si el archivo no trae categoría, se infiere del concepto con un catálogo local de palabras clave (supermercados, suscripciones, transporte, suministros, comercios, cines, restaurantes, etc.) y se usa «Otros» solo cuando no hay coincidencia.
- Deducir el tipo por la columna, el signo explícito o el concepto: si el extracto mezcla importes negativos, el positivo sin signo es ingreso; si todo es positivo, el concepto decide. Los ingresos como la nómina se muestran siempre en positivo.
- **Revisar duplicados** antes de importar: marcar los exactos (misma cuenta, fecha, tipo, importe y concepto) y los posibles (suscripciones con fecha o concepto del banco distinto), omitirlos por defecto y permitir importarlos igualmente fila a fila. Cualquier fila se puede asociar a un movimiento existente (se omite y se recuerda) o a una recurrencia (se importa vinculada, avanza su próxima fecha y se recuerda para las próximas importaciones).
- Hacer **idempotente el pago de una recurrencia** para la misma fecha, sin duplicar el movimiento ni avanzar dos veces la próxima fecha.
- Procesar el archivo íntegramente en el navegador, sin subirlo a ningún servicio.
- Actualizar la copia del paso de bancos para que deje de prometer «próximamente» cuando ya exista la importación (solo desde Movimientos y dashboard, no dentro del asistente).
- Mostrar siempre «Importar» y «Exportar» con texto visible también en móvil, y retirar el atajo «Exportar» del panel de accesos rápidos del resumen: la copia de seguridad se descarga desde Ajustes.
- Unificar todos los diálogos en un **modal reutilizable responsive**: centrado en escritorio y hoja inferior en móvil, con altura máxima hasta la cabecera.

**Fuera de alcance:** PDF, OFX/QIF, importación de grupos o gastos compartidos, conciliación automática que enlace el movimiento importado con su recurrencia o con una referencia bancaria, cifrado de la copia y sincronización del mapeo entre dispositivos.

## Capabilities

### New Capabilities

- `producto/importacion-csv`: lectura y normalización de archivos CSV y Excel (`.xlsx` y `.xls`) bancarios, detección de presets, mapeo manual reutilizable, vista previa, validación y alta masiva de movimientos con omisión de duplicados.

### Modified Capabilities

- `producto/finanzas-personales`: el listado de movimientos incorpora la acción «Importar» junto a «Exportar», ambos con texto visible en todos los anchos, refleja el resultado en la lista y el pago de una recurrencia deja de duplicarse para la misma fecha.
- `producto/dashboard-hero`: el resumen incorpora el acceso a la importación CSV desde sus acciones, sin alterar la composición del hero.
- `producto/accesos-rapidos`: el panel pierde el atajo «Exportar»; la copia de seguridad se descarga desde Ajustes.
- `producto/componentes`: un único modal reutilizable se muestra centrado en escritorio y como hoja inferior en móvil, con la altura máxima hasta la cabecera.

## Impact

- `packages/domain`: nuevo módulo puro de CSV (tokenizador, detección de preset, localización de la fila de cabecera, normalización de fechas e importes, resolución de categorías), detección de duplicados exactos y posibles con ventanas por frecuencia, caso de uso de importación masiva con `ValidationError` y pago de recurrencia idempotente.
- `apps/web`: nuevas dependencias `read-excel-file` (MIT) para `.xlsx` y `@e965/xlsx` (Apache-2.0, republicación parcheada de SheetJS) para `.xls`; ambos lectores convierten el libro a la misma tabla que usa el flujo CSV, sin enviarlo a ningún servicio.
- `packages/domain/src/types.ts`: tipo de configuración de mapeo guardada en `Settings`; sin cambio de esquema Dexie.
- `packages/data`: sin tablas nuevas; el mapeo viaja en la fila de ajustes y entra en la copia JSON.
- `packages/ui`: si el flujo necesita piezas presentacionales nuevas (tabla de vista previa o selector de columnas), reutilizando `Modal`, `SelectField`, `Button` y `Banner`.
- `apps/web`: modal/página de importación en Movimientos y dashboard, lectura del archivo con `File`, hooks headless y copia de onboarding.
- Pruebas: unitarias del parser, de la conversión Excel y del caso de uso en `packages/domain`/`apps/web`, pruebas de la UI de previsualización y E2E del flujo completo desde Movimientos con CSV, `.xlsx` y `.xls`.
