# Spec Delta

## MODIFIED Requirements

### Requirement: Bloque de dato en pantallas de detalle

Las pantallas de detalle SHALL abrir con el importe principal como única cifra de cabecera, sin subtítulo, y SHALL organizarse en dos columnas en escritorio: una columna izquierda fija con el calendario —y la acción Editar en su cabecera— y una columna derecha con scroll propio. El contenido de la derecha SHALL abrir con un ancla sobre `accent/soft` con el dato principal y, cuando aplique, su acción, seguida del selector de contenido.

La identidad SHALL vivir dentro de Resumen en bloques hundidos con etiqueta y valor, sin título propio y sin repetir el tipo cuando ya está en el importe. Los bloques hundidos SHALL reservarse para identidad y métricas; los datos, el contexto y el historial irán en filas planas con etiqueta y valor separadas por líneas finas. En móvil las columnas SHALL apilarse y la identidad SHALL pasar a dos columnas.

#### Scenario: Cabecera sin subtítulo

- **WHEN** se consulta cualquier detalle de pago
- **THEN** la cabecera muestra solo el importe
- **AND** el tipo, la cuenta y la categoría viven en la identidad o en el ancla, no en una línea bajo el importe

#### Scenario: Ancla de resumen

- **WHEN** se consulta un detalle
- **THEN** el primer bloque de la tarjeta derecha es un ancla sobre fondo de acento suave con la cifra principal y su acción cuando aplique
- **AND** el ancla no repite los datos que ya están en la identidad

#### Scenario: Identidad en bloques

- **WHEN** se consulta Resumen
- **THEN** la identidad aparece en bloques hundidos con etiqueta y valor, sin cabecera «Identidad»
- **AND** cada bloque conserva el contraste en tema claro y oscuro

#### Scenario: Filas planas

- **WHEN** una vista muestra datos, reparto, progreso o historial
- **THEN** usa filas planas o barras, no un bloque hundido por fila
- **AND** las métricas destacadas usan el componente `Metric`

#### Scenario: Editar en el calendario

- **WHEN** se consulta un detalle en escritorio
- **THEN** la acción Editar aparece en la cabecera del calendario y abre la modal de edición del elemento
- **AND** no se duplica como botón en la cabecera del importe

#### Scenario: Datos en bloques

- **WHEN** se consulta Resumen de un detalle
- **THEN** la identidad se muestra en bloques hundidos con etiqueta y valor, sin título «Identidad» ni bloque de tipo
- **AND** cada bloque conserva el contraste suficiente en tema claro y oscuro

#### Scenario: Columnas de la rejilla

- **WHEN** el detalle se muestra en escritorio
- **THEN** la identidad se reparte en dos o tres columnas sin desbordar el contenedor
- **WHEN** el detalle se muestra en móvil
- **THEN** la identidad pasa a dos columnas y la última caja puede ocupar el ancho completo

#### Scenario: Dato con enlace

- **WHEN** un bloque representa una cuenta, una recurrencia, un plan o un grupo
- **THEN** el valor es un enlace accesible al elemento enlazado

## ADDED Requirements

### Requirement: Columna de calendario fija

Las pantallas de detalle SHALL mantener visible la columna izquierda —importe y calendario— mientras solo la columna derecha hace scroll. La página SHALL ocupar el alto disponible en escritorio y la columna derecha SHALL tener su propio scroll cuando el contenido crezca. En móvil la estructura SHALL apilarse y el scroll SHALL ser el de la página.

#### Scenario: Scroll solo a la derecha

- **WHEN** el contenido de la derecha supera el alto de la ventana en escritorio
- **THEN** solo esa columna hace scroll
- **AND** el importe y el calendario siguen visibles

#### Scenario: Pantalla corta

- **WHEN** el alto disponible no permite mostrar el calendario completo
- **THEN** la columna izquierda conserva su altura natural y el contenido de la derecha sigue siendo el único que hace scroll
- **AND** en móvil la página vuelve al scroll normal

### Requirement: Contenido por pestañas en pantallas de detalle

Las pantallas de detalle SHALL usar un único selector segmentado, colocado bajo el ancla, para alternar el contenido visible. Solo una vista SHALL estar visible a la vez; las vistas sin contenido MUST NOT mostrarse. El selector SHALL ser operable con teclado, anunciar la pestaña activa y mantener el foco. Al cambiar de vista, el alto de la tarjeta SHALL ajustarse de forma continua o sin saltos, y la animación SHALL desactivarse con `prefers-reduced-motion`.

#### Scenario: Cambio de pestaña

- **WHEN** la persona elige otra pestaña
- **THEN** solo se muestra el contenido elegido y `aria-selected` lo anuncia

#### Scenario: Pestañas condicionales

- **WHEN** una vista no tiene contenido
- **THEN** su pestaña no aparece

#### Scenario: Teclado y lector de pantalla

- **WHEN** se recorre el selector con teclado
- **THEN** se puede mover entre pestañas, activarlas y oír cuál está activa sin perder el foco

#### Scenario: Movimiento reducido

- **WHEN** la persona prefiere movimiento reducido
- **THEN** el cambio no anima la altura y el contenido aparece directamente
