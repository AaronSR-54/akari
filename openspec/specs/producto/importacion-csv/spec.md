# producto/importacion-csv Specification

## Purpose

Permite incorporar a akari movimientos de un extracto bancario CSV o Excel (`.xlsx` y `.xls`), detectando formatos conocidos o guiando un mapeo manual, con vista previa y sin duplicar lo ya registrado.

## Requirements

### Requirement: Lectura local de archivos CSV

La aplicación SHALL leer archivos CSV de hasta un tamaño razonable directamente en el navegador, SHALL aceptar como separadores coma, punto y coma y tabulador y SHALL respetar campos entrecomillados con comas o saltos de línea internos. Los archivos MUST NOT enviarse a ningún servidor ni servicio externo.

#### Scenario: Archivo con punto y coma y comillas

- **WHEN** la persona elige un CSV con cabecera y filas separadas por punto y coma que contiene un concepto entrecomillado con un punto y coma dentro
- **THEN** la aplicación interpreta esa fila como un único movimiento y conserva el concepto completo

#### Scenario: Archivo con tabulador

- **WHEN** el archivo usa tabuladores como separador
- **THEN** la aplicación reconoce las columnas sin pedir un mapeo de separador

#### Scenario: Codificación no UTF-8

- **WHEN** el archivo está codificado en Windows-1252 y contiene acentos
- **THEN** los conceptos se muestran con los acentos correctos y no con caracteres de reemplazo

#### Scenario: Archivo vacío o ilegible

- **WHEN** el archivo no contiene filas de datos o no se puede leer
- **THEN** la aplicación muestra un error comprensible y no crea ningún movimiento

### Requirement: Lectura local de archivos Excel

La aplicación SHALL leer libros Excel `.xlsx` y `.xls` directamente en el navegador, SHALL leer la primera hoja, SHALL localizar la fila de cabecera aunque haya filas de título antes y SHALL convertir las fechas y los números de las celdas al mismo formato normalizado que usa el flujo CSV. Los archivos MUST NOT enviarse a ningún servidor ni servicio externo.

#### Scenario: Archivo Excel con filas de título

- **WHEN** la persona elige un `.xlsx` o un `.xls` que trae el nombre del banco y la cuenta en las primeras filas y la cabecera de columnas más abajo
- **THEN** la aplicación localiza la cabecera, interpreta las fechas y los importes de las celdas y muestra la vista previa sin pedir un separador

#### Scenario: Libro con varias hojas

- **WHEN** el libro Excel contiene más de una hoja
- **THEN** la aplicación lee la primera hoja y no mezcla filas de las demás

#### Scenario: Formato Excel antiguo

- **WHEN** la persona elige un archivo `.xls` de Excel 97-2003
- **THEN** la aplicación lo lee con el mismo flujo, interpreta sus fechas y no crea ningún movimiento hasta que se confirme la vista previa

#### Scenario: Excel ilegible

- **WHEN** el archivo Excel está dañado o no contiene filas de datos
- **THEN** la aplicación muestra un error comprensible y no crea ningún movimiento

### Requirement: Detección automática de bancos conocidos

La aplicación SHALL reconocer por la cabecera del archivo (CSV o Excel) los formatos de los bancos del catálogo local que tengan preset y SHALL proponer ese preset sin que la persona tenga que mapear columnas. Si la cabecera no coincide con ningún preset, SHALL ofrecer el mapeo manual. La detección MUST NOT depender de la red ni del nombre del archivo.

#### Scenario: Cabecera de un banco con preset

- **WHEN** se carga un CSV o un Excel cuya cabecera coincide con el preset de un banco del catálogo
- **THEN** la aplicación indica el banco detectado y muestra directamente la vista previa con las columnas ya asignadas

#### Scenario: Cabecera desconocida

- **WHEN** la cabecera no coincide con ningún preset
- **THEN** la aplicación abre el mapeo manual con las columnas del archivo y propone una asignación inicial cuando puede inferirla

### Requirement: Mapeo manual de columnas

La aplicación SHALL permitir asignar a mano las columnas de fecha, concepto e importe, y opcionalmente las de tipo y categoría, así como el formato de fecha y el formato del importe. SHALL permitir corregir la asignación y volver a generar la vista previa sin salir del flujo. El formulario de mapeo SHALL agruparse en un contenedor con fondo hundido y un espaciado uniforme entre campos. En un archivo Excel (`.xlsx` o `.xls`) el separador no aplica y la aplicación MUST NOT pedirlo.

#### Scenario: Asignación mínima

- **WHEN** la persona asigna fecha, concepto e importe y deja el tipo sin asignar
- **THEN** la aplicación deduce el tipo por el signo del importe o, si el importe es positivo sin signo, por el concepto y genera la vista previa

### Requirement: Presentación del formulario de mapeo

El formulario SHALL desplazarse dentro de su contenedor hundido, no con el cuerpo del modal. En móvil «Cambiar archivo» SHALL quedar centrado bajo el formulario; en escritorio SHALL ir a la izquierda del pie, en la misma fila que «Ver vista previa». El estado del formato SHALL mostrarse como texto, sin una tarjeta de aviso adicional.

#### Scenario: Formulario con scroll propio

- **WHEN** el formulario no cabe en el alto disponible
- **THEN** se desplaza dentro del contenedor hundido y el pie permanece visible

#### Scenario: Estado sin tarjeta

- **WHEN** el archivo no trae una cabecera reconocida
- **THEN** el título y la explicación del formato se muestran como texto, sin una tarjeta de aviso

### Requirement: Tipo por columna o signo

La aplicación SHALL usar la columna de tipo cuando exista y, si no, el signo explícito del importe (`-`, `+`, paréntesis o sufijos `D`/`H`). Cuando el archivo contiene importes negativos, un positivo sin signo SHALL tratarse como ingreso. Un ingreso MUST NOT mostrarse ni guardarse con importe negativo.

#### Scenario: Extracto con signos

- **WHEN** el archivo mezcla cargos negativos y un abono positivo sin palabra clave («Transferencia de…», «Bizum de…», «Retrocesión…»)
- **THEN** los positivos se importan como ingresos y los negativos como gastos

### Requirement: Tipo deducido del concepto

Cuando todas las filas del archivo son positivas, la aplicación SHALL deducir ingreso si el concepto es claramente de ingreso («Nómina», «Salario», «Transferencia de», «Bizum de», «Devolución»…) y gasto en el resto.

#### Scenario: Nómina positiva sin columna de tipo

- **WHEN** el archivo trae «Nómina» con importe positivo y sin columna de tipo
- **THEN** el movimiento se importa como ingreso y se muestra como «+2.000,00 €», nunca como negativo

#### Scenario: Compra positiva sin columna de tipo

- **WHEN** el archivo trae «Compra supermercado» con importe positivo y sin columna de tipo
- **THEN** el movimiento se importa como gasto

#### Scenario: Archivo Excel sin separador

- **WHEN** la persona corrige el mapeo de un archivo Excel
- **THEN** la aplicación oculta o ignora la elección de separador y aplica el resto de columnas y formatos

#### Scenario: Cambio de formato de fecha

- **WHEN** la persona cambia el formato de fecha de `DD/MM/AAAA` a `AAAA-MM-DD`
- **THEN** la vista previa se recalcula con las nuevas fechas y marca como error las filas que no encajan

#### Scenario: Columna de categoría ausente

- **WHEN** el archivo no trae columna de categoría y no se asigna ninguna
- **THEN** la categoría se infiere del concepto y solo se usa «Otros» cuando ninguna regla coincide

### Requirement: Vista previa antes de importar

La aplicación SHALL mostrar una vista previa de las filas interpretadas antes de crear movimientos, con fecha, concepto, importe, tipo, categoría y el motivo de error de las filas inválidas. La vista previa SHALL indicar cuántos movimientos se crearían, cuántos se omitirían por duplicado y cuántos se rechazarían, y la importación MUST NOT ejecutarse sin confirmación explícita.

#### Scenario: Vista previa con filas válidas e inválidas

- **WHEN** el archivo contiene filas correctas y una fila con fecha imposible
- **THEN** la vista previa muestra las correctas, marca la inválida con su motivo y permite importar solo las válidas

#### Scenario: Confirmación explícita

- **WHEN** la persona llega a la vista previa y no confirma
- **THEN** no se crea ningún movimiento aunque cierre o abandone el flujo

#### Scenario: Sin filas listas

- **WHEN** todas las filas están duplicadas, omitidas o contienen errores
- **THEN** la vista previa muestra un aviso breve en texto, sin una tarjeta adicional, y la acción de importar queda deshabilitada

### Requirement: Presentación de la vista previa

La vista previa SHALL presentarse en una caja con fondo hundido y scroll interno y SHALL usar el mismo formato que el listado de movimientos: cabeceras de día, una tarjeta por día y filas con el concepto principal, la categoría en la línea secundaria y el importe a la derecha. La cuenta destino SHALL mostrarse una sola vez, encima de la lista, con su distintivo y el aviso de que los movimientos se guardarán en ella; las filas MUST NOT repetir el distintivo del banco.

#### Scenario: Vista previa con muchas filas

- **WHEN** la vista previa contiene más filas de las que caben en el modal
- **THEN** la lista se desplaza dentro de su caja hundida sin mover el resto del modal

#### Scenario: Contexto de cuenta único

- **WHEN** se abre la vista previa con una cuenta destino elegida
- **THEN** la cuenta se muestra una vez sobre la lista, con su distintivo y el aviso de dónde se guardarán los movimientos
- **AND** ninguna fila repite el distintivo del banco

### Requirement: Acciones y espacio de la vista previa

La caja de la lista SHALL ocupar el alto restante del modal. En móvil «Ajustar mapeo» SHALL mostrarse centrado debajo de la lista; en escritorio SHALL ir a la izquierda del pie, en la misma fila que «Confirmar». El pie MUST NOT incluir «Cancelar»: el modal se cierra con la ✕ de la cabecera. Los contadores y el aviso de que no hay movimientos nuevos SHALL compartir una sola línea.

#### Scenario: Ajustar mapeo y pie compacto

- **WHEN** se abre la vista previa
- **THEN** «Ajustar mapeo» aparece centrado bajo la lista en móvil y a la izquierda del pie en escritorio, y «Confirmar» queda como única acción de cierre del pie
- **AND** el modal se cierra con la ✕ de la cabecera

#### Scenario: Sin movimientos nuevos

- **WHEN** no queda ninguna fila lista para importar
- **THEN** los contadores y el aviso de que no hay movimientos nuevos comparten una sola línea

### Requirement: Cuenta destino

La aplicación SHALL exigir elegir una cuenta destino de la misma divisa del archivo o, si el archivo no declara divisa, de la divisa de la cuenta elegida.

#### Scenario: Sin cuenta destino

- **WHEN** la persona intenta confirmar la importación sin elegir cuenta
- **THEN** la acción queda deshabilitada y se explica que hace falta una cuenta

### Requirement: Categoría del movimiento importado

La aplicación SHALL tomar la categoría de la columna del archivo cuando exista y resolverla contra el catálogo local sin distinguir mayúsculas ni acentos. Si no hay columna o la celda está vacía, SHALL inferirla del concepto con reglas locales por palabras clave. «Otros» SHALL ser el último recurso y «Ingresos» el respaldo de un ingreso no reconocido cuando exista.

#### Scenario: Categoría reconocida

- **WHEN** el CSV trae la categoría «Alimentación» y el catálogo local la contiene
- **THEN** los movimientos se crean con esa categoría

#### Scenario: Categoría desconocida

- **WHEN** el CSV trae «Restauración» y esa categoría no existe en el catálogo
- **THEN** los movimientos se crean con «Otros» sin interrumpir la importación

#### Scenario: Categoría inferida desde el concepto

- **WHEN** el archivo no trae columna de categoría y el concepto contiene «Mercadona» o «Netflix»
- **THEN** los movimientos se crean con «Alimentación» o «Suscripciones» respectivamente

#### Scenario: Concepto sin regla reconocida

- **WHEN** el archivo no trae categoría y el concepto no coincide con ninguna regla
- **THEN** el movimiento se crea con «Otros»

### Requirement: Detección automática de duplicados

La aplicación SHALL marcar en la vista previa los duplicados exactos y los posibles, dejar el motivo disponible como ayuda de la marca y permitir omitirlos o importarlos igualmente fila a fila. Ambos SHALL omitirse por defecto. Un posible SHALL detectarse comparando cuenta, tipo, importe y concepto similar con una ventana de fechas ampliada para recurrencias y suscripciones.

#### Scenario: Duplicado exacto

- **WHEN** la fila coincide con un movimiento existente en cuenta, fecha, tipo, importe y concepto normalizado
- **THEN** la vista previa la marca como «Duplicado exacto», la omite por defecto y ofrece «Importar igualmente»

#### Scenario: Suscripción con fecha o concepto distinto

- **WHEN** la fila coincide en importe y concepto similar con un movimiento de una recurrencia o suscripción, pero la fecha difiere dentro del margen de su frecuencia
- **THEN** la vista previa la marca como «Posible duplicado», deja la coincidencia disponible como ayuda y la omite por defecto

#### Scenario: Incluir un duplicado revisado

- **WHEN** la persona pulsa «Importar igualmente» en una fila marcada
- **THEN** la fila pasa al recuento de listos y el movimiento se crea con la decisión elegida

### Requirement: Asociación con movimientos existentes

La aplicación SHALL permitir asociar cualquier fila válida a un movimiento existente de la misma cuenta, tipo y divisa. La fila asociada SHALL omitirse por defecto, SHALL guardar el patrón del banco (concepto e importe) y SHALL reconocerse en importaciones posteriores sin volver a proponerla. SHALL permitir quitar el vínculo guardado.

#### Scenario: Asociar una fila

- **WHEN** la persona pulsa «Asociar», elige un movimiento existente en el selector del mismo modal y confirma
- **THEN** la fila se omite, se muestra como «Asociado a un gasto» y el vínculo queda guardado

#### Scenario: Próxima importación

- **WHEN** una importación posterior contiene el mismo patrón de concepto e importe para la misma cuenta y tipo
- **THEN** la fila se marca como «Asociado a un gasto» y se omite por defecto

#### Scenario: Quitar el vínculo

- **WHEN** la persona pulsa «Quitar vínculo» en una fila asociada
- **THEN** el vínculo se elimina y la fila deja de omitirse automáticamente en las próximas importaciones

### Requirement: Asociación con recurrencias

La aplicación SHALL mostrar las recurrencias de la cuenta al asociar una fila. Al elegir una recurrencia, la fila SHALL importarse como pago vinculado a ella, sin omitirse, y SHALL guardar el patrón para reconocerlo en importaciones posteriores. La fecha de la recurrencia SHALL avanzar a la siguiente ocurrencia posterior al pago y el vínculo SHALL poder quitarse.

#### Scenario: Suscripción existente

- **WHEN** la persona crea la recurrencia «Simyo» y en la importación asocia la fila «Recibo Simyo» a esa recurrencia
- **THEN** la fila se importa con la recurrencia vinculada, aparece en el historial de pagos y la próxima fecha de Simyo avanza

#### Scenario: Próxima importación de la misma recurrencia

- **WHEN** una importación posterior contiene el mismo patrón de concepto de la recurrencia, aunque cambie el importe
- **THEN** la fila se muestra como «Recurrencia Simyo» y se importa vinculada por defecto

#### Scenario: Quitar el vínculo con la recurrencia

- **WHEN** la persona pulsa «Quitar vínculo» en una fila asociada a una recurrencia
- **THEN** el vínculo se elimina y la fila deja de asociarse automáticamente

### Requirement: Menú flotante de asociación

La selección de un movimiento o una recurrencia SHALL ocurrir en un menú flotante anclado a la fila, dentro del modal de importación, sin sustituir la vista previa ni abrir un segundo diálogo. El menú SHALL mostrar la fila de origen, un buscador y los candidatos de la cuenta, y SHALL cerrarse al elegir un destino, al pulsar fuera o con Escape. Mientras esté abierto, el fondo SHALL oscurecerse y la acción que lo abrió SHALL permanecer iluminada por encima del velo.

#### Scenario: Abrir el menú

- **WHEN** la persona pulsa «Asociar» o «Cambiar» en una fila
- **THEN** el menú aparece junto a la fila y la vista previa permanece visible
- **AND** no se abre otro diálogo

#### Scenario: Cerrar sin asociar

- **WHEN** la persona pulsa fuera del menú o Escape
- **THEN** el menú se cierra sin guardar ningún vínculo ni cambiar la fila
- **AND** la vista previa conserva las decisiones ya tomadas

### Requirement: Menús flotantes de los selectores

Los selectores de cuenta, columnas y categoría SHALL abrir sus opciones en un menú flotante anclado al campo, también en móvil, sin sustituir el contenido del modal ni apilar otra hoja. Mientras el menú está abierto, el fondo SHALL oscurecerse y el campo SHALL permanecer iluminado por encima del velo.

#### Scenario: Elegir una opción

- **WHEN** la persona elige una opción del menú
- **THEN** el valor se aplica, el menú se cierra y el resto del modal sigue visible

#### Scenario: Cerrar sin cambiar

- **WHEN** la persona pulsa fuera del menú o Escape
- **THEN** el menú se cierra sin modificar el valor y sin activar el contenido que queda debajo

#### Scenario: Escritorio

- **WHEN** la persona abre el mismo selector en escritorio o tablet
- **THEN** se usa el mismo desplegable anclado, con el mismo velo y el campo iluminado

### Requirement: Formato del menú flotante

El menú flotante SHALL alinearse con el borde izquierdo del campo y ajustar su altura al contenido hasta el borde inferior o superior disponible. En escritorio su ancho SHALL adaptarse al contenido; en móvil SHALL ocupar el ancho disponible, siempre con un margen y sin necesitar más de una fila de scroll en los catálogos habituales. Las opciones de categoría SHALL llevar su punto de color.

#### Scenario: Categorías con scroll mínimo

- **WHEN** la persona abre el selector de categoría con el catálogo por defecto
- **THEN** las diez categorías se ven con su punto de color y, si el alto es justo, el scroll no supera una fila

#### Scenario: Alineado con el campo

- **WHEN** el menú se abre en móvil, tablet o escritorio
- **THEN** su borde izquierdo coincide con el del campo, salvo el margen necesario para no salir de la pantalla

#### Scenario: Ancho según el contenido en escritorio

- **WHEN** la persona abre un selector en escritorio o tablet
- **THEN** el menú se ajusta al ancho de sus opciones, con un mínimo legible y sin pasar del ancho del modal

#### Scenario: Ancho disponible en móvil

- **WHEN** la persona abre un selector en móvil
- **THEN** el menú ocupa el ancho disponible hasta el margen de la pantalla

#### Scenario: Posición intermedia

- **WHEN** el menú no cabe entero ni encima ni debajo del campo
- **THEN** se abre hacia el lado con más espacio y hace scroll dentro de ese lado, sin centrarse en la pantalla ni despegarse del campo

#### Scenario: Catálogo largo

- **WHEN** el contenido supera el alto disponible en el lado elegido
- **THEN** solo entonces aparece scroll dentro del menú

### Requirement: Sugerencia de recurrencia

La aplicación SHALL proponer una recurrencia cuando una fila válida no duplicada coincide por concepto con una única recurrencia compatible de la misma cuenta, tipo y divisa. La propuesta SHALL mostrar «Parece “X”» con las acciones «Vincular» y «Cambiar», y «Vincular» SHALL guardar el vínculo sin abrir el selector. Con cero o varias coincidencias MUST NOT proponerse ninguna recurrencia.

#### Scenario: Sugerencia única

- **WHEN** una fila nueva coincide por concepto con una única recurrencia de la cuenta, aunque el importe difiera
- **THEN** la vista previa muestra «Parece “Simyo”» con «Vincular» y «Cambiar»

#### Scenario: Vincular desde la sugerencia

- **WHEN** la persona pulsa «Vincular» en la sugerencia
- **THEN** la fila se importa vinculada a esa recurrencia y el vínculo queda guardado, sin abrir el selector

#### Scenario: Varias coincidencias

- **WHEN** el concepto coincide con más de una recurrencia compatible
- **THEN** no se propone ninguna y la fila mantiene la acción «Asociar»

### Requirement: Edición de categoría en la vista previa

La aplicación SHALL permitir cambiar la categoría de cada fila válida desde la propia vista previa antes de importar, con un selector en la línea de categoría. Los movimientos importados SHALL usar la categoría elegida para esa fila.

#### Scenario: Cambio de categoría por fila

- **WHEN** la persona elige otra categoría en una fila de la vista previa
- **THEN** la fila muestra la nueva categoría y el movimiento se importa con ella

#### Scenario: Cambio de mapeo

- **WHEN** la persona vuelve al mapeo y cambia las columnas
- **THEN** las categorías editadas a mano se descartan y se recalculan desde el archivo

### Requirement: Omisión de duplicados exactos

La aplicación SHALL omitir los movimientos que coincidan con uno existente en la misma cuenta por fecha, tipo, importe y concepto, y SHALL informar de cuántos se omitieron. La comprobación MUST NOT eliminar ni modificar movimientos existentes.

#### Scenario: Archivo importado dos veces

- **WHEN** se importa el mismo archivo dos veces sobre la misma cuenta
- **THEN** la segunda importación no crea movimientos nuevos e informa de que todas las filas eran duplicadas

#### Scenario: Coincidencia parcial

- **WHEN** una fila coincide en fecha, tipo e importe pero el concepto difiere
- **THEN** la fila se importa como movimiento nuevo

### Requirement: Resultado de la importación

La aplicación SHALL informar al terminar de cuántas filas se importaron, cuántas se omitieron por duplicado y cuántas se rechazaron, y SHALL dejar el listado de movimientos actualizado. Los movimientos creados MUST ser movimientos normales, editables y borrables como cualquier otro.

#### Scenario: Importación completada

- **WHEN** la importación termina con filas creadas
- **THEN** se muestra el resumen con los tres recuentos y los movimientos aparecen en el listado de la cuenta elegida

#### Scenario: Movimiento importado editable

- **WHEN** se abre un movimiento creado por la importación
- **THEN** se puede editar o borrar con el mismo formulario que uno creado a mano

### Requirement: Mapeo reutilizable por banco

La aplicación SHALL permitir guardar la configuración de mapeo manual con un nombre o banco y SHALL reutilizarla en importaciones posteriores del mismo banco sin volver a mapear, tanto si el archivo llega en CSV como en Excel. La configuración guardada MUST permanecer en el dispositivo, MUST incluirse en la copia de datos local y MUST poder actualizarse o eliminarse.

#### Scenario: Reutilizar un mapeo guardado

- **WHEN** se importa otro CSV del mismo banco para el que ya se guardó un mapeo
- **THEN** la aplicación aplica esas columnas y formatos y muestra la vista previa directamente

#### Scenario: Actualizar un mapeo guardado

- **WHEN** el banco cambia el orden de sus columnas y la persona corrige el mapeo
- **THEN** puede guardar la corrección y la siguiente importación usa la versión nueva

#### Scenario: Eliminar un mapeo guardado

- **WHEN** la persona elimina un mapeo guardado
- **THEN** deja de proponerse para ese banco y el archivo vuelve a pasar por detección o mapeo manual
