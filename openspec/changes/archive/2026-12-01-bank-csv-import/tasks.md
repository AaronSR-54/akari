# Tasks

## 1. Núcleo CSV en `domain`

- [x] 1.1 Crear `packages/domain/src/csv.ts` con el tokenizador (`parseCsv`) que detecta `,`, `;` y tabulador, respeta comillas escapadas y saltos internos, y verificar con pruebas unitarias de delimitadores, comillas y campos vacíos.
- [x] 1.2 Añadir los presets de bancos y `inferCsvMapping(header)` con puntuación por alias normalizados, empate explícito y asignación inicial; verificar con pruebas de cabecera conocida, ambigua y desconocida.
- [x] 1.3 Implementar `normalizeCsvRows(mapping, rows)` con fechas `YYYY-MM-DD`, importes a unidad menor vía `parseAmountToMinor`, tipo por columna o signo, categoría desde CSV y motivo de error por fila; verificar con pruebas de fechas imposibles, importes `1.234,56`/`1,234.56`, negativos y categoría desconocida.
- [x] 1.4 Exportar los tipos y funciones CSV desde `packages/domain/src/index.ts` y verificar que `npm run typecheck` compila el paquete.

## 2. Caso de uso e importación masiva

- [x] 2.1 Añadir `CsvImportProfile` a `Settings` en `packages/domain/src/types.ts` y los casos de uso `saveCsvImportProfile` / `deleteCsvImportProfile` con validación y límite de 20 perfiles; verificar con pruebas de guardado, actualización, borrado y perfil inválido.
- [x] 2.2 Implementar `importMovements` en `packages/domain/src/services.ts` con validación de cuenta/divisa, deduplicación por cuenta+fecha+tipo+importe+concepto (incluido el propio lote) y escritura transaccional; verificar con pruebas de importación nueva, duplicado contra base, duplicado interno, cuenta inexistente y divisa distinta.
- [x] 2.3 Extraer los helpers de validación de movimiento que comparte `recordMovement` para que ambos casos de uso apliquen las mismas reglas; verificar que las pruebas existentes de `recordMovement` siguen pasando.

## 3. Lectura de archivos en `apps/web`

- [x] 3.1 Crear `apps/web/src/lib/csv-file.ts` con lectura por `arrayBuffer`, intento UTF-8 fatal y reserva Windows-1252, límite de 5 MB/5.000 filas y limpieza de BOM; verificar con pruebas unitarias de UTF-8 con acentos, Windows-1252, archivo vacío y archivo sobredimensionado.
- [x] 3.2 Añadir un hook headless para el flujo (leer archivo, detectar preset, recalcular vista previa, confirmar) que use `useAccounts`, `useSettings`, `useCategories` y los casos de uso de dominio; verificar con prueba de componente del hook o de la pantalla que cubra el paso de vista previa.

## 4. Flujo de importación en la UI

- [x] 4.1 Crear `ImportCsvProvider` y `useImportCsv` en `apps/web/src/components/import-csv-composer.tsx`, montarlo en `app-shell.tsx` junto a `MovementComposerProvider` y cerrar el flujo al cambiar de ruta; verificar que ambas pantallas pueden abrirlo sin errores de contexto.
- [x] 4.2 Implementar el modal de pasos (archivo, formato, vista previa, resultado) con `Modal width="wide"`, `SelectField`, `Button` y `Banner`, incluida la tabla de vista previa con filas inválidas y el resumen final; verificar con pruebas de componente de selección de archivo, mapeo manual, vista previa y confirmación.
- [x] 4.3 Añadir `IconUpload` a `packages/ui/src/icons.tsx` y verificar con la prueba existente de iconos que renderiza sin errores.

## 5. Puntos de entrada y textos

- [x] 5.1 Añadir «Importar» a las acciones de Movimientos en escritorio/tablet y al hero móvil junto a «Exportar CSV»; verificar en `movements` que el botón abre el modal y que el listado se actualiza tras importar.
- [x] 5.2 Añadir «Importar» a las acciones del dashboard solo cuando hay cuentas; verificar con prueba de componente que aparece con datos y no aparece sin cuentas.
- [x] 5.3 Actualizar el texto del paso `banks` de onboarding para dejar de prometer «próximamente» y explicar los dos accesos; verificar con la prueba de onboarding existente.

## 6. Documentación

- [x] 6.1 Documentar el módulo CSV, los presets, los perfiles guardados y el flujo en `docs/desarrollo/arquitectura.md`; verificar que las rutas y capas descritas coinciden con el código.
- [x] 6.2 Actualizar `docs/desarrollo/nube-supabase.md` y `docs/desarrollo/desviaciones.md` para eliminar la nota de «importación CSV próximamente» y registrar que el mapeo es local y entra en la copia; verificar que no quedan afirmaciones obsoletas con `rg -in "csv.*próximamente|próximamente.*csv" docs`.

## 7. Integración y verificación final

- [x] 7.1 Añadir un fixture CSV a `e2e/fixtures/` y un E2E que importe desde Movimientos, compruebe la vista previa, confirme y vea los movimientos en el listado; verificar con `npm run e2e`.
- [x] 7.2 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` y corregir cualquier regresión.

## 8. Soporte de Excel (`.xlsx`)

- [x] 8.1 Añadir `read-excel-file` a `@akari/web` y comprobar que Next lo compila en el cliente sin romper el build.
- [x] 8.2 Añadir `findHeaderRowIndex(rows)` puro a `packages/domain/src/csv.ts` para localizar la cabecera tras filas de título, con pruebas de cabecera conocida, desconocida, primera fila y sin cabecera reconocible.
- [x] 8.3 Crear `apps/web/src/lib/spreadsheet.ts` con la lectura de la primera hoja, conversión de celdas (`Date` a `DD/MM/YYYY` UTC, números a decimal), localización de cabecera, límites y salida `CsvTable`; verificar con pruebas unitarias de filas de título, fechas y números.
- [x] 8.4 Añadir `readMovementFile(file)` que despache CSV o `.xlsx`, rechace `.xls` antiguo y devuelva `{ table, kind }`; actualizar `useCsvImportFlow` para exponer `fileKind` y verificar con pruebas de ambos caminos.
- [x] 8.5 Actualizar el modal para aceptar `.xlsx`, explicar los formatos admitidos y ocultar el separador en Excel; verificar con prueba de componente de carga de un `.xlsx`.
- [x] 8.6 Añadir un fixture `.xlsx` tipo Santander con filas de título y un E2E que lo importe desde Movimientos; actualizar la documentación y ejecutar `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` y `npm run e2e`.

## 9. Soporte de Excel antiguo (`.xls`)

- [x] 9.1 Añadir `@e965/xlsx` a `@akari/web` y verificar que Next compila el import dinámico sin romper el build.
- [x] 9.2 Extender `spreadsheet.ts` para detectar `.xlsx`/`.xls`, leer el `.xls` con SheetJS, normalizar sus fechas locales a UTC, usar la misma detección de cabecera y devolver la misma `CsvTable`; verificar con pruebas unitarias de fechas y celdas.
- [x] 9.3 Actualizar `readMovementFile` y `MovementFileKind` para aceptar `.xls` sin rechazarlo; verificar con prueba de despacho de CSV, `.xlsx` y `.xls`.
- [x] 9.4 Actualizar el modal (`accept`, copia y ocultación del separador) para `.xls` y verificar con prueba de componente.
- [x] 9.5 Añadir un fixture `.xls` tipo Santander y un E2E que lo importe desde Movimientos; verificar en desktop, tablet y móvil.
- [x] 9.6 Actualizar la documentación y ejecutar `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` y `npm run e2e`.

## 10. Vista previa con lenguaje de movimientos

- [x] 10.1 Rehacer la vista previa con el mismo formato del listado de movimientos: agrupación por día con cabecera, una tarjeta por día, tabla con celdas compactas, cuenta destino informada una sola vez sobre la lista con su distintivo, concepto, categoría e importe; todo dentro de una caja `sunken` con scroll interno y motivo de error en las filas inválidas.
- [x] 10.2 Verificar con prueba de componente que la caja tiene fondo hundido, scroll y agrupación por día, y ejecutar `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` y los E2E de importación.

## 11. Edición de categorías y selector de cuenta

- [x] 11.1 Cambiar la categoría de cada fila desde la vista previa con un selector en línea y aplicar la elección a la importación, descartándola si cambia el mapeo.
- [x] 11.2 Usar `AccountPicker` con tarjetas y saldo para la cuenta destino, igual que en el detalle de cuenta, sin opción vacía y con el banco de la cuenta en el disparador cerrado.
- [x] 11.3 Añadir pruebas de componente y E2E del cambio de categoría, y actualizar la documentación.

## 12. Control de duplicados y suscripciones

- [x] 12.1 Marcar duplicados exactos y posibles en la vista previa con una marca compacta, el motivo como ayuda y decisión por fila, omitidos por defecto y con opción de importarlos igualmente.
- [x] 12.2 Detectar posibles suscripciones por importe y concepto similar, con ventana de fechas según la frecuencia de la recurrencia.
- [x] 12.3 Hacer idempotente `payRecurrence` para la misma recurrencia y fecha, sin avanzar dos veces la próxima fecha.
- [x] 12.4 Añadir pruebas de dominio, hook, componente y E2E, y actualizar specs y documentación.

## 13. Categoría inferida desde el concepto

- [x] 13.1 Inferir la categoría con reglas locales de palabras clave cuando el archivo no trae columna de categoría o la celda está vacía, respetando siempre la categoría explícita.
- [x] 13.2 Usar «Ingresos» para ingresos sin coincidencia y «Otros» solo como último recurso, sin inventar categorías ausentes del catálogo.
- [x] 13.3 Añadir pruebas de normalización y actualizar la spec, el diseño y la documentación.

## 14. Tipo deducido e ingresos positivos

- [x] 14.1 Detectar ingresos en importes positivos sin columna de tipo cuando el concepto lo indica (nómina, salario, transferencia recibida, bizum recibido, etc.).
- [x] 14.2 Respetar signos explícitos `+`, `-`, paréntesis y sufijos `D`/`H`, y mantener los ingresos siempre en positivo en la vista previa y en el listado.
- [x] 14.3 Añadir pruebas de normalización y E2E de importes positivos y negativos.

## 15. Patrones de extractos y limpieza de conceptos

- [x] 15.1 Limpiar el concepto antes de inferir: prefijos de operación (`Compra`, `Pago móvil en`, `Recibo`, `Transferencia de`, `Bizum de`), datos de tarjeta, comisión y ruido bancario.
- [x] 15.2 Admitir plurales y variantes de comercio («Mcdonalds», «Cinesa», «Linea Directa») sin falsos positivos por subcadenas.
- [x] 15.3 Ampliar el catálogo con telefonía (Simyo), seguros de coche (Línea Directa), PayPal, devoluciones de comercios y devolver la categoría del comercio en ingresos cuando corresponda.
- [x] 15.4 Añadir pruebas con conceptos reales de extractos Santander.

## 16. Asociación con movimientos y recurrencias

- [x] 16.1 Permitir asociar cualquier fila válida a un movimiento existente o a una recurrencia de la misma cuenta desde un selector con búsqueda.
- [x] 16.2 Guardar el patrón (concepto normalizado, importe, tipo y divisa) en `Settings.csvImportLinks`; un movimiento omite la fila y una recurrencia la importa vinculada y avanza su próxima fecha.
- [x] 16.3 Reconocer el patrón en importaciones posteriores: el movimiento se omite y la recurrencia se propone para importarse vinculada, aunque cambie el importe.
- [x] 16.4 Permitir quitar el vínculo y volver a importar o desasociar la fila.
- [x] 16.5 Añadir pruebas de dominio, hook, componente y E2E, y actualizar spec, diseño y documentación.

## 19. Asociación con menú flotante

- [x] 19.1 Sustituir el diálogo de asociación por un menú flotante anclado a la fila, con la fila de origen, buscador y candidatos, sin sustituir la vista previa ni abrir otro diálogo.
- [x] 19.2 Proponer «Parece “X”» con «Vincular» y «Cambiar» cuando una fila nueva coincide por concepto con una única recurrencia compatible, sin abrir el menú.
- [x] 19.3 Añadir pruebas unitarias del menú y de la sugerencia, actualizar los E2E y refrescar spec, diseño y documentación.
- [x] 19.4 Oscurecer el fondo mientras el menú está abierto y mantener iluminada la acción que lo abrió; el clic en el velo solo cierra el menú.

## 20. Menús flotantes de los selectores

- [x] 20.1 Abrir las opciones de `SelectField`, `SelectInline` y `AccountPicker` en un menú flotante anclado al campo también en móvil, sin sustituir el contenido del modal ni apilar otra hoja.
- [x] 20.2 Mantener el mismo desplegable en escritorio, cerrar al elegir, al pulsar fuera o con Escape, y seguir al campo al hacer scroll.
- [x] 20.3 Añadir pruebas del selector en móvil y de los E2E de importación, y actualizar spec, diseño y documentación.
- [x] 20.4 Oscurecer el fondo mientras el selector está abierto y mantener iluminado el campo que lo abrió; el clic en el velo solo cierra el menú.
- [x] 20.5 Alinear el menú con el campo, adaptar su ancho al contenido en escritorio y al disponible en móvil, ajustar la altura hasta el borde, abrir hacia el lado con más espacio y mostrar cada categoría con su punto de color.

## 21. Pie del modal de importación

- [x] 21.1 Agrupar las acciones secundarias en una fila en móvil y dejar la principal a ancho completo, sin apilar tres botones.
- [x] 21.2 Quitar la línea separadora del pie del modal en móvil y escritorio.
- [x] 21.3 Centrar «Ajustar mapeo» bajo la lista en móvil y llevarlo a la izquierda del pie en escritorio, con «Cancelar» y «Confirmar» en la misma línea.
- [x] 21.4 Hacer que la lista ocupe el alto restante del modal y unir contadores y aviso de «sin movimientos nuevos» en una línea.
- [x] 21.5 Reducir el aire entre la lista, «Ajustar mapeo» y el pie con el espaciado compacto del modal.
- [x] 21.6 Renombrar la acción principal de la vista previa a «Confirmar».
- [x] 21.7 Unificar el espaciado del formulario de mapeo y agrupar todos sus campos en un contenedor con fondo hundido.
- [x] 21.8 Desplazar el formulario de mapeo dentro de su contenedor, centrar «Cambiar archivo» debajo en móvil, llevarlo a la izquierda del pie en escritorio y poner «Cancelar» y «Ver vista previa» en la misma línea.
- [x] 21.9 Sustituir la tarjeta de aviso del formato por texto plano, sin un contenedor adicional.

## 17. Acciones de importar y exportar

- [x] 17.1 Mostrar «Importar» y «Exportar» con icono y texto visible en todos los anchos de Movimientos, incluida una fila bajo el título en móvil.
- [x] 17.2 Retirar el atajo «Exportar» de los accesos rápidos del resumen; la copia se sigue descargando desde Ajustes.
- [x] 17.3 Actualizar los E2E de dashboard y movimientos, la spec de accesos rápidos y la del resumen.

## 18. Modal reutilizable responsive

- [x] 18.1 Unificar `Modal` para que sea centrado en escritorio y hoja inferior en móvil, con altura máxima hasta la cabecera y pie de acciones fijo.
- [x] 18.2 Migrar `BottomSheet` y todos los diálogos actuales (altas, ediciones, confirmaciones, filtros, selectores y selector de cuenta) al mismo `Modal`.
- [x] 18.3 Añadir pruebas de las variantes responsive e inferior y ejecutar los E2E de modales y hojas inferiores.

## Workflow follow-up

- Archivar el change con `openspec archive` tras la revisión.
- Detener el preview del worktree y abrir la PR con `node scripts/kan-sync.mjs pr-body bank-csv-import`.
- Mover la tarjeta a `DONE` con `node scripts/kan-sync.mjs done bank-csv-import --pr <url>`.
