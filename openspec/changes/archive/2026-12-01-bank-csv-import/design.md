# Design

## Context

Ver `proposal.md` para la motivación y `specs/producto/importacion-csv/spec.md` para el contrato de comportamiento.

Piezas existentes que condicionan el diseño:

- `packages/domain` es puro (sin React, Next ni Dexie) y ya concentra cálculo y casos de uso.
- `recordMovement` valida importe, fecha, concepto y miembros, y escribe dentro de `repositories.transaction` cuando existe.
- `Settings` es una fila única local; el motor de sincronización no la replica, pero `packages/data/src/backup.ts` la incluye en la copia JSON.
- `apps/web` es la única capa que lee archivos (`settings.tsx` ya usa `File.text()`) y compone hooks, modales y pantallas.
- El catálogo de bancos es local (`bankCatalog`) y los bancos españoles comparten cabeceras muy parecidas, así que la detección por cabecera no siempre identifica un único banco.

## Goals / Non-Goals

**Goals:**

- Mantener el parser y las reglas de negocio en `domain`, testeables sin navegador.
- Un único flujo reutilizable desde Movimientos y desde el dashboard.
- Que un archivo desconocido nunca bloquee: siempre queda el mapeo manual.
- Reutilizar `parseAmountToMinor`, `createId` y la validación existente en lugar de duplicar reglas.

**Non-Goals:**

- Conciliación inteligente, reglas por comercio, auto-categorización con IA o aprendizaje.
- Importar recurrencias, plazos o gastos de grupo desde el CSV.
- Sincronizar los perfiles de mapeo entre dispositivos.
- Soportar PDF u OFX/QIF.

## Decisions

### 1. Núcleo CSV puro en `packages/domain/src/csv.ts`

El módulo recibe texto ya decodificado y no toca `File`, `Blob` ni red. Expone:

- `parseCsv(text)` → matriz de celdas, con detección de separador (`,` `;` `\t`) y soporte de comillas dobles escapadas y saltos internos.
- `inferCsvMapping(header)` → preset candidato(s) y asignación inicial.
- `normalizeCsvRows(mapping, rows)` → filas con fecha `YYYY-MM-DD`, importe en unidad menor, tipo, concepto y categoría normalizados, más el motivo de error por fila.
- Tipos `CsvMapping`, `CsvPreset`, `CsvPreviewRow`, `CsvImportResult`.

**Alternativa descartada:** parsear en `apps/web`. Reutilizar el parser desde la app móvil futura y poder probarlo sin DOM pesa más.

### 2. Presets por firma de cabecera, con desambiguación honesta

Cada preset declara un banco, un separador y un mapa de alias de cabecera. `inferCsvMapping` normaliza la cabecera (minúsculas, sin acentos, sin signos) y puntúa cada preset por columnas coincidentes.

- Un único preset con la mejor puntuación → se aplica y se muestra el banco detectado.
- Varios empatados (caso habitual en bancos españoles) → se muestran como opciones, más «Mapeo manual».
- Ninguno → mapeo manual con asignación inicial inferida por nombres de columna.

**Alternativa descartada:** elegir el primer preset que coincida. Atribuir un CSV de Santander a BBVA sería peor que preguntar.

Los presets iniciales cubren los bancos del catálogo con formatos exportables conocidos (BBVA, Santander, CaixaBank, Sabadell, Bankinter, Unicaja, Ibercaja, Abanca, Kutxabank, imagin, Revolut, Pibank, Trade Republic). Añadir o ajustar un preset después no cambia la spec, solo la tabla de datos.

### 3. Perfiles de mapeo guardados en `Settings`

Se añade a `Settings` un campo opcional:

```ts
type CsvImportProfile = {
  id: string;            // `bank:<bankId>` o `custom:<slug>`
  label: string;         // nombre visible
  bankId?: BankId;
  delimiter?: ',' | ';' | '\t';
  dateFormat: CsvDateFormat;
  amountFormat: 'locale' | 'plain';
  columns: CsvMapping;
  updatedAt: string;
};

csvImportProfiles?: CsvImportProfile[];
```

Motivos: no requiere migración Dexie (la fila de ajustes no está indexada), entra en la copia JSON sin tocar `backup.ts` y no se sincroniza. La escritura se hace con `updateProfilePreferences`-style: un caso de uso `saveCsvImportProfile` / `deleteCsvImportProfile` en `domain` que valida y recorta la lista (máximo 20 perfiles).

**Alternativa descartada:** tabla Dexie `importProfiles`. Añadir `SCHEMA_VERSION = 7` y una migración solo para una preferencia local no compensa.

### 4. Lectura de archivo y codificación en `apps/web`

`readMovementFile(file)` en `apps/web/src/lib/import-file.ts` decide el lector según la extensión/MIME y devuelve `{ table, kind }`, donde `kind` es `'csv' | 'xlsx' | 'xls'`. La UI usa `kind` solo para ocultar el separador en Excel.

Para CSV, `readCsvFile(file)` en `apps/web/src/lib/csv-file.ts`:

1. Rechaza archivos de más de 5 MB o más de 5.000 filas de datos.
2. Lee `arrayBuffer()` e intenta `TextDecoder('utf-8', { fatal: true })`.
3. Si falla, decodifica con `TextDecoder('windows-1252')`, habitual en exportaciones bancarias españolas.
4. Elimina BOM y devuelve el texto al parser.

**Alternativa descartada:** `file.text()` siempre. Pierde acentos en Windows-1252 y no hay forma de reintentar sin volver a leer el archivo.

### 9. Lectura de Excel (`.xlsx` y `.xls`) en `apps/web`

Para `.xlsx` se usa `read-excel-file` (MIT, unos 2,6 MB) en su entrada `read-excel-file/browser`, que lee el archivo en un Web Worker interno. Para `.xls` se usa `@e965/xlsx` 0.20.3 (Apache-2.0, republicación parcheada de SheetJS 0.20.3), importado dinámicamente solo cuando el archivo es `.xls` para no cargarlo en el camino habitual. Se descartaron `xlsx` 0.18.5 (versión antigua con avisos de seguridad), `exceljs` (no lee `.xls` y pesa unos 22 MB) y convertir el libro a CSV (perdería los tipos de celda).

`apps/web/src/lib/spreadsheet.ts`:

1. Detecta el tipo por extensión/MIME: `.xlsx` o `.xls`; ambos se tratan como Excel y se leen con su librería correspondiente.
2. Aplica los mismos límites de 5 MB y 5.000 filas.
3. Lee solo la primera hoja.
4. Convierte cada celda a texto. En `.xlsx`, las `Date` llegan a medianoche UTC y se formatean con getters UTC. En `.xls`, SheetJS devuelve la fecha a medianoche local, así que se normalizan sus componentes locales a medianoche UTC antes de formatear; de este modo el día no cambia con la zona horaria. Los números se convierten con `String(value)` (punto decimal, sin separadores de miles); booleanos y nulos se resuelven de forma explícita.
5. Localiza la cabecera con `findHeaderRowIndex(rows)` de `domain`: escanea las primeras 30 filas y elige la primera que tenga al menos dos alias de fecha/concepto/importe, o tres alias en total; si no hay coincidencia, la primera fila con dos o más celdas. Así se saltan las filas de título de los extractos.
6. Recorta las columnas vacías de la derecha y devuelve un `CsvTable` con `delimiter: ';'` (valor neutro; el separador no se usa en Excel).

El importe numérico de Excel se interpreta con el mismo normalizador local: un número con punto decimal (`-12.5`) pasa por `parseAmountToMinor` sin problemas, y la vista previa sigue siendo obligatoria para detectar celdas de texto con formato inesperado. `findHeaderRowIndex` vive en `packages/domain/src/csv.ts` para poder probarlo sin navegador.

**Alternativa descartada:** usar una sola librería para ambos formatos. `read-excel-file` no lee el BIFF de `.xls` y `@e965/xlsx` pesa bastante más; separar los lectores mantiene el `.xlsx` ligero y carga el `.xls` solo cuando hace falta.

### 5. Normalización de fechas e importes

- Fechas: se aceptan `DD/MM/AAAA`, `DD-MM-AAAA`, `DD.MM.AAAA`, `AAAA-MM-DD` y `AAAA/MM/DD`; se valida que la fecha exista (rechaza 31/02) y se convierte a `YYYY-MM-DD`.
- Importes: se limpian símbolos de divisa, espacios y separadores de miles; se respetan negativos con `-`, paréntesis y sufijo `D`/`H`. El valor limpio se pasa a `parseAmountToMinor` para no reimplementar la conversión a unidad menor.
- Tipo: si hay columna de tipo, se mapean tokens de ingreso (`ingreso`, `abono`, `entrada`, `crédito`, `C`, `H`, `+`) y gasto (`gasto`, `cargo`, `salida`, `débito`, `D`, `-`). Si no, manda el signo explícito del importe (incluidos `+`, `-`, paréntesis y sufijos `D`/`H`). Cuando el archivo contiene importes negativos, el signo es la convención y cualquier positivo sin signo se interpreta como ingreso; así «Transferencia de…», «Bizum de…» o «Retrocesión…» no caen como gasto. Cuando todas las filas son positivas, el tipo se deduce del concepto (`Nómina`, `Salario`, `Transferencia recibida`, `Bizum de`, `Devolución`, etc.) y el resto se trata como gasto.
- Categoría: búsqueda en `categories.list()` por nombre normalizado (minúsculas, sin acentos). Si el archivo no trae columna o la celda está vacía, se infiere del concepto; si tampoco hay coincidencia, `Otros`. Un ingreso sin categoría inferida usa `Ingresos` si existe.

### 5.1. Inferencia de categoría por concepto

`inferCategoryFromConcept` y `cleanBankConcept` viven en `packages/domain/src/category-inference.ts` y aplican reglas locales ordenadas de más específica a más general:

1. Limpieza del concepto: se quita el prefijo de la operación (`Compra`, `Compra internet en`, `Pago móvil en`, `Recibo`, `Transferencia de`, `Bizum de`, `Devolución compra en`, `Retrocesión de`…), los datos de tarjeta (`Tarjeta…`, `Tarj.`, `Comisión`, `Concepto:`, `Ref.`) y el ruido (`www`, `com`, `SL`, `S.A.R.L.`, números de tarjeta, ciudades habituales). «Compra Www.amazon*tg2112315, Luxembourg, Tarjeta…» queda en «amazon».
2. Nombre de una categoría del catálogo presente en el concepto limpio (también sirve para categorías personalizadas).
3. Palabras clave de ingresos, suscripciones, salud, alimentación, vivienda, transporte, ocio, compras y plazos.
4. `Ingresos` como respaldo cuando el tipo es ingreso y no hay otra coincidencia.
5. `Otros` como último recurso.

La comparación usa el texto normalizado (sin acentos, minúsculas, solo letras y números) y exige palabras completas. Las palabras de una sola pieza admiten el plural habitual del extracto («Mcdonalds» → «McDonald»); las de varias palabras se comparan como frase («Linea Directa», «El Corte Ingles», «Uber Eats»). Solo devuelve categorías que existan en el catálogo local: si la persona ha borrado «Suscripciones», Netflix no se inventa esa categoría. La columna explícita del archivo siempre tiene prioridad, aunque su valor sea desconocido; en ese caso se mantiene el comportamiento de `Otros`.

Un ingreso comprueba primero sus señales fuertes (`Nómina`, `Transferencia de`, `Bizum de`, `Retrocesión`, `Devolución de Hacienda`…) y, si no, intenta conservar la categoría del comercio para las devoluciones («Devolución… Cinesa» → Ocio); solo si nada coincide usa `Ingresos`.

### 6. Caso de uso `importMovements` en `domain`

Entrada: `{ accountId, rows: CsvImportRow[] }`, donde solo viajan filas válidas y cada fila puede llevar la decisión `allowDuplicate`, `skip` o la recurrencia asociada `recurrenceId`. El caso de uso:

1. Comprueba que la cuenta existe y que la divisa de las filas coincide con la de la cuenta.
2. Carga los movimientos existentes y las recurrencias de la cuenta; calcula una clave de duplicado: `cuenta | fecha | tipo | importeMinor | concepto normalizado`.
3. Cuenta como omitidas las filas que la persona ha dejado en `skip`.
4. Descarta duplicados contra la base y dentro del propio lote salvo que la fila lleve `allowDuplicate`.
5. Construye movimientos con `createId('mov')`, `createdAt` actual y, si la fila trae `recurrenceId`, con ese vínculo; valida que la recurrencia exista, sea de la cuenta y coincida en tipo y divisa.
6. Tras crear todos los movimientos, avanza cada recurrencia vinculada a la primera ocurrencia posterior a la fecha más reciente importada; si supera su fecha de fin, la elimina.
7. Escribe todo dentro de `repositories.transaction` si está disponible.
8. Devuelve `{ imported, skipped, rejected }`.

No se reutiliza `recordMovement` porque este abre su propia transacción y crea recurrencias; la validación de campos se extrae a helpers compartidos para no divergir.

**Alternativa descartada:** llamar a `recordMovement` en bucle. Multiplica transacciones, impide el rollback conjunto y arrastra la lógica de recurrencias.

### 6.1. Detección de duplicados y vínculos

`markCsvDuplicates` en `packages/domain/src/csv-duplicates.ts` enriquece la vista previa sin escribir nada:

- **Exacto:** misma clave que `importMovements` contra un movimiento existente o contra una fila anterior del archivo.
- **Posible:** mismo tipo, divisa e importe y concepto similar por palabras significativas (sin acentos, números de tarjeta ni ruido bancario como `PAYPAL`, `COMPRA` o `TARJETA`). La fecha se compara con una ventana que depende de la frecuencia de la recurrencia (`weekly` 2 días, `monthly` 7, `yearly` 15) o, para movimientos sueltos y suscripciones sin recurrencia, 2 y 7 días respectivamente.
- **Asociado:** la persona puede asociar una fila a un movimiento existente de la misma cuenta, tipo y divisa. Se guarda en `Settings.csvImportLinks` el concepto del banco, su clave normalizada, el importe, el tipo y la divisa. En las siguientes importaciones se compara sin depender de la fecha y, si coinciden concepto e importe, la fila se marca como «Asociado a un gasto» y se omite. «Quitar vínculo» elimina la regla.
- **Recurrencia:** el selector incluye las recurrencias de la cuenta. Al elegir una, la fila no se omite: se importa como pago vinculado y se guarda el patrón en `Settings.csvImportLinks`. En las próximas importaciones el patrón se reconoce por concepto, sin exigir el mismo importe (suscripciones y nóminas pueden cambiar de precio), y la fila aparece como «Recurrencia …» para importarse vinculada por defecto. Al confirmar, `importMovements` avanza la fecha de la recurrencia.
- Las coincidencias con movimientos que llevan `recurrenceId` se explican como «de una recurrencia», y el contexto incluye las recurrencias de la cuenta para resolver la frecuencia.

La vista previa muestra la marca de duplicado o vínculo con el motivo como ayuda y una acción por fila. Exactos, posibles y asociados a movimientos se omiten por defecto; las filas asociadas a una recurrencia se importan. «Importar igualmente» cambia la decisión de las omitidas y el recuento de listos. Al confirmar se envían todas las filas con `skip`, `allowDuplicate` o `recurrenceId`, de modo que el resumen coincide con lo revisado.

El selector de destino no es un diálogo aparte ni sustituye la vista previa: es un menú flotante anclado a la fila, con buscador y candidatos, que se cierra al elegir, al pulsar fuera o con Escape. Mientras está abierto, un velo oscurece el resto del modal y la acción que lo abrió se mantiene por encima, iluminada. Así la asociación se siente como una acción contextual y no como una capa apilada. Además, `suggestCsvRecurrence` propone una recurrencia solo cuando hay un único candidato compatible por concepto en la misma cuenta, tipo y divisa; la fila muestra «Parece “X”» con «Vincular» y «Cambiar», de modo que el caso habitual se resuelve con un clic sin abrir el menú.

**Alternativa descartada:** usar solo la clave exacta. Las suscripciones cambian de fecha por fines de semana y el concepto del banco varía; además, los movimientos generados por recurrencias no se reconocían. También se descarta usar la categoría «Suscripciones» como única señal, porque la persona puede cambiarla.

**Idempotencia de recurrencias:** `payRecurrence` comprueba si ya existe un movimiento con el mismo `recurrenceId` y fecha antes de crear otro, usa un id determinista `mov_rec_<recurrenceId>_<fecha>` y solo avanza `nextDate` una vez.

### 7. Flujo de UI en un modal de pasos

Nuevo `ImportCsvProvider` en `app-shell.tsx`, junto a `MovementComposerProvider`, que expone `useImportCsv(): (options?: { accountId?: string }) => void`. El modal (`width="wide"`) tiene cuatro pasos:

1. **Archivo**: cuenta destino con el selector de cuentas de tarjetas (`AccountPicker`, el mismo desplegable que en el detalle de cuenta; solo cuentas reales, con el banco visible en el disparador y preseleccionada si se abrió desde una cuenta), arrastrar/elegir CSV o Excel y leer el archivo.
2. **Formato**: banco detectado, perfil guardado o mapeo manual con `SelectField` para cada columna y formato, todo dentro de un contenedor hundido con espaciado uniforme y scroll propio; el estado del formato se muestra como texto, sin tarjeta de aviso; el separador se oculta cuando el archivo es Excel; botón «Guardar este mapeo» con nombre/banco; «Cambiar archivo» queda centrado bajo el formulario en móvil y a la izquierda del pie en escritorio, en la misma fila que «Cancelar» y «Ver vista previa».
3. **Vista previa**: misma presentación que el listado de movimientos dentro de una caja hundida con scroll interno que ocupa el alto restante del modal; la cuenta destino se informa una sola vez sobre la lista con su distintivo y el aviso de dónde se guardarán los movimientos; agrupación por día con cabecera, una tarjeta por día, concepto, categoría editable con un selector en línea (`SelectInline`), importe en cada fila, motivo en rojo para las filas inválidas, marca compacta de duplicado exacto o posible con su motivo como ayuda y acción «Importar igualmente»/«Omitir», acción «Asociar» en cada fila válida que abre un menú flotante anclado a la fila con buscador y candidatos de movimientos y recurrencias (sin sustituir la vista previa ni abrir otro diálogo), y «Quitar vínculo» cuando la fila está asociada; si una fila nueva coincide por concepto con una única recurrencia, se propone «Parece “X”» con «Vincular» y «Cambiar» para resolverlo sin abrir el menú; las filas con recurrencia muestran que se importarán vinculadas. Recuento de listos y, solo cuando existen, de duplicados, posibles y rechazadas, en la misma línea que el aviso de que no hay movimientos nuevos cuando aplica. «Ajustar mapeo» queda centrado debajo de la lista en móvil y a la izquierda del pie en escritorio, en la misma fila que «Cancelar» y «Confirmar».
4. **Resultado**: resumen de importados, omitidos y rechazados y acción «Ver movimientos».

El pie del modal usa `Button` con la acción principal deshabilitada hasta que el paso es válido. En móvil las acciones secundarias comparten una fila y la principal ocupa el ancho completo, para no apilar tres botones; en escritorio se alinean a la derecha. En la vista previa, «Cancelar» y «Confirmar» comparten una fila en el pie y «Ajustar mapeo» vive centrado bajo la lista en móvil o a la izquierda del pie en escritorio. En el mapeo, «Cancelar» y «Ver vista previa» comparten fila y «Cambiar archivo» sigue el mismo patrón: centrado bajo el formulario en móvil y a la izquierda del pie en escritorio. Cerrar con la X no escribe nada.

Los selectores del flujo (cuenta destino, columnas, formatos y categoría por fila) abren sus opciones en el mismo menú flotante anclado al campo que en escritorio, también en móvil, sin sustituir el contenido del modal ni apilar otra hoja. El menú se cierra al elegir, al pulsar fuera o con Escape, y el valor se aplica sin perder el resto del formulario a la vista. Mientras está abierto, un velo oscurece el formulario y el campo que lo abrió se mantiene por encima, iluminado.

El panel se alinea con el borde izquierdo del campo y ajusta su altura al contenido. En escritorio su ancho se adapta al contenido, con un mínimo legible y sin pasar del modal; en móvil ocupa el ancho disponible con 16 px de margen. Si cabe entero debajo, se abre hacia abajo; si no, hacia arriba; y si no cabe en ninguno de los dos lados, se abre hacia el que tiene más espacio y hace scroll dentro de él, sin centrarse en la pantalla. El selector de categoría pinta cada opción con su punto de color, de modo que las diez categorías por defecto caben enteras o, si el alto es justo, con un scroll de como mucho una fila.

Puntos de entrada:

- `apps/web/src/components/pages/movements.tsx`: botones «Importar» y «Exportar» con icono y texto visible en `actionButtons` (escritorio/tablet) y en una fila bajo el título del hero móvil.
- `apps/web/src/components/pages/dashboard.tsx`: acción «Importar» en la cabecera en escritorio/tablet y en los accesos rápidos en todos los anchos cuando `overview.accounts.length > 0`; en móvil la cabecera no muestra el botón. Se retira el atajo «Exportar», que sigue disponible en Ajustes.

Se añade `IconUpload` a `packages/ui/src/icons.tsx` para no invertir visualmente `IconDownload`.

**Alternativa descartada:** ruta `/importar` independiente. El flujo es corto y contextual; un modal evita perder el listado y encaja con el resto de altas.

### 8. Copia de onboarding

Se actualiza el texto del paso `banks` de `onboarding.tsx` para indicar que ya se puede importar desde Movimientos o el dashboard, sin añadir el flujo dentro del asistente (decisión de alcance del proposal).

### 10. Modal reutilizable responsive

Se consolida un único `Modal` en `packages/ui`: en `md` y superiores se centra con ancho máximo (`max-w-modal` o `max-w-2xl`) y bordes redondeados; por debajo de `md` se ancla abajo, ocupa todo el ancho y el 90 % del alto del viewport, redondea solo las esquinas superiores y coloca el pie de acciones en el borde inferior. La cabecera del modal y el pie de acciones quedan fuera del área desplazable, de modo que el cuerpo ocupa el espacio restante y hace scroll mientras las acciones siguen visibles. En móvil los botones del pie se apilan a ancho completo; en el importador, las acciones secundarias comparten fila para no acumular tres botones y la principal ocupa el ancho completo. En escritorio se alinean a la derecha. El pie no lleva línea separadora. El espacio inferior respeta `env(safe-area-inset-bottom)`.

Se retira `BottomSheet`: todas las altas, ediciones, confirmaciones, filtros, selectores y el selector de cuenta usan `Modal`. Las hojas de fecha y de rango de `fields.tsx` siguen montándose solo en móvil, pero con el mismo componente.

Los selectores de opciones no apilan otra hoja ni sustituyen el contenido del modal: usan el mismo panel flotante anclado al campo en todos los tamaños. El panel se coloca encima o debajo según el espacio, sigue al campo al hacer scroll, limita su altura y se cierra al elegir, al pulsar fuera o con Escape. Mientras está abierto, un velo oscurece el contenido y el campo que lo abrió queda por encima del velo; el clic en el velo solo cierra el menú. Es el patrón de `SelectField`, `SelectInline` y del selector de cuenta.

## Risks / Trade-offs

- **Cabeceras bancarias ambiguas** → puntuar presets y mostrar opciones en caso de empate; el mapeo manual siempre está disponible y se puede guardar.
- **Formatos de importe locales** (`1.234,56` vs `1,234.56`) → normalización explícita y vista previa obligatoria antes de escribir.
- **CSV grandes** → límite de 5 MB / 5.000 filas y aviso claro; suficiente para extractos personales y evita bloquear el hilo principal.
- **Excel con cabecera escondida** → se escanean las primeras filas buscando alias conocidos; si no se reconoce, siempre queda el mapeo manual.
- **Fechas Excel cerca de medianoche** → en `.xlsx` se formatean con componentes UTC y en `.xls` se normaliza la medianoche local a UTC, para no desplazar el día según la zona horaria del navegador.
- **Peso de la librería `.xls`** → `@e965/xlsx` se importa dinámicamente solo al elegir un `.xls`; el resto de importaciones no lo descargan.
- **Perfiles guardados obsoletos** cuando el banco cambia el formato → la vista previa mostrará errores y el usuario puede corregir y actualizar el perfil; el perfil se puede borrar.
- **Categorías personalizadas renombradas** → la resolución cae en «Otros» sin romper la importación; el movimiento se puede recategorizar después.
- **Duplicados semánticos** (mismo gasto con otro concepto) no se detectan → fuera de alcance por spec; el usuario puede borrar el sobrante.

## Migration Plan

1. El campo `csvImportProfiles` es opcional; instalaciones existentes lo leen como `undefined` y los ajustes siguen funcionando.
2. No hay cambio de `SCHEMA_VERSION` ni migración Dexie.
3. La copia JSON incluye `settings`; al restaurar una copia antigua simplemente no habrá perfiles.
4. Rollback: retirar la UI y el campo opcional; los movimientos ya importados son movimientos normales y no requieren limpieza.
