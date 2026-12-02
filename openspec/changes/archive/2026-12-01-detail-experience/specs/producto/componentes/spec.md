# Spec Delta

## ADDED Requirements

### Requirement: Presentación de fechas en texto

Los componentes SHALL mostrar las fechas como texto con día, mes completo y año («2 de enero de 2026»). SHALL usar formatos abreviados solo en rejillas de calendario, ejes de gráficas y etiquetas compactas donde el ancho no permite el formato completo.

#### Scenario: Fecha en detalle o listado

- **WHEN** una fecha aparece como dato en un detalle, una fila o un metadato
- **THEN** se muestra con día, mes completo y año, por ejemplo «2 de enero de 2026»

#### Scenario: Etiqueta compacta

- **WHEN** la fecha vive en una celda de calendario, un eje de gráfica o una etiqueta con espacio limitado
- **THEN** puede mostrarse en formato abreviado sin perder el valor accesible completo

#### Scenario: Día actual

- **WHEN** la fecha mostrada es hoy
- **THEN** la etiqueta «Hoy» puede sustituir al texto completo, que sigue disponible para lectores de pantalla

### Requirement: Bloque de dato en pantallas de detalle

Las pantallas de detalle SHALL presentar sus datos en bloques hundidos con una etiqueta secundaria y un valor principal. SHALL distribuirlos en una rejilla de como máximo tres columnas.

#### Scenario: Datos en bloques

- **WHEN** se consulta un detalle con varios datos
- **THEN** cada dato aparece en un bloque con su etiqueta y su valor, con contraste suficiente en tema claro y oscuro

#### Scenario: Columnas de la rejilla

- **WHEN** el detalle se muestra en escritorio
- **THEN** los datos se reparten en como máximo tres columnas, sin desbordar el contenedor

#### Scenario: Dato con enlace

- **WHEN** un bloque representa una cuenta, una recurrencia, un plan o un grupo
- **THEN** el valor es un enlace accesible al elemento enlazado
