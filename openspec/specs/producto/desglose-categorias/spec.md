# producto/desglose-categorias Specification

## Purpose

Muestra en el dashboard el reparto del gasto real del mes entre las categorías, con un gráfico circular y una leyenda con importes y porcentajes, para entender de un vistazo a dónde se va el dinero sin depender de los límites.

## Requirements

### Requirement: Desglose mensual del gasto por categoría

La aplicación SHALL agregar los movimientos de tipo gasto del mes natural en curso, hasta hoy, por categoría y divisa, y SHALL usar esa agregación como fuente del gráfico sin convertir importes de otras divisas.

#### Scenario: Agregación del mes

- **WHEN** existen gastos de varias categorías en la divisa de referencia dentro del mes en curso
- **THEN** cada categoría suma sus gastos y el total coincide con la suma de todas las categorías mostradas
- **AND** los ingresos y los movimientos con fecha futura quedan fuera

#### Scenario: Varias divisas

- **WHEN** hay gastos en euros y en dólares
- **THEN** el gráfico muestra solo la divisa de referencia y nunca suma importes de divisas distintas

### Requirement: Gráfico circular con total en el centro

El gráfico SHALL ser un anillo con un segmento por categoría proporcional a su gasto, un hueco central con el total gastado del mes y la etiqueta del periodo, y SHALL usar un tono distinto por categoría. Los segmentos SHALL tocarse y separarse con un borde del mismo color de su categoría en otro tono, nunca con líneas oscuras ni huecos que dejen ver el fondo.

#### Scenario: Reparto proporcional

- **WHEN** una categoría representa la mitad del gasto
- **THEN** su segmento ocupa la mitad del anillo
- **AND** el centro muestra el total gastado del mes en la divisa de referencia junto a la etiqueta «Este mes»

#### Scenario: Sin gasto

- **WHEN** el mes no tiene gastos en la divisa de referencia
- **THEN** el gráfico no se renderiza y el dashboard no reserva su espacio

### Requirement: Cinco categorías principales y Otros

El gráfico SHALL mostrar como máximo cinco categorías ordenadas por gasto descendente y SHALL agrupar el resto en un segmento «Otros», manteniendo la suma de los segmentos igual al total.

#### Scenario: Muchas categorías

- **WHEN** hay más de cinco categorías con gasto
- **THEN** el anillo muestra las cinco de mayor importe y un sexto segmento «Otros» con la suma del resto
- **AND** la leyenda no lista las categorías agrupadas una a una

#### Scenario: Cinco categorías o menos

- **WHEN** hay cinco categorías o menos
- **THEN** cada una tiene su segmento y no aparece «Otros»

### Requirement: Detalle de un segmento

El gráfico SHALL mostrar una caja con la categoría, el número de movimientos que la componen y la media por movimiento al pasar el puntero o al enfocar un segmento, SHALL atenuar el resto de segmentos mientras dura el detalle y SHALL cerrarlo al salir o con Escape. El detalle SHALL aportar información que la leyenda no muestra, para no repetir el importe ni el porcentaje.

#### Scenario: Detalle con el puntero

- **WHEN** el puntero entra en el segmento de «Vivienda»
- **THEN** el centro del anillo muestra «Vivienda», cuántos movimientos la componen y la media por movimiento
- **AND** el resto de segmentos se atenúa
- **AND** al salir el centro vuelve a mostrar el total del mes

#### Scenario: Detalle con el teclado

- **WHEN** el foco llega a un segmento con Tab
- **THEN** aparece la misma caja de detalle
- **AND** Escape la cierra sin mover el foco fuera del gráfico

### Requirement: Leyenda con importe y porcentaje

El gráfico SHALL acompañarse de una leyenda que liste cada segmento con su nombre, su importe y su porcentaje redondeado, y SHALL mantener visible el total del mes.

#### Scenario: Leyenda completa

- **WHEN** el gráfico muestra cinco categorías y «Otros»
- **THEN** la leyenda lista los seis elementos con nombre, importe en la divisa de referencia y porcentaje
- **AND** el porcentaje se redondea al entero y la suma de los porcentajes mostrados no se fuerza a 100 si el redondeo no lo permite

### Requirement: Lectura accesible del desglose

El gráfico SHALL exponer una descripción textual equivalente para lectores de pantalla y MUST NOT depender solo del color para identificar cada categoría.

#### Scenario: Lector de pantalla

- **WHEN** un lector de pantalla recorre el gráfico
- **THEN** anuncia el total del mes y cada categoría con su importe y porcentaje en una lista
- **AND** cada segmento tiene un nombre accesible que identifica su categoría

### Requirement: Ubicación del desglose en el dashboard

El dashboard SHALL mostrar a la izquierda una columna con el desglose por categorías y, debajo, el panel de límites; a la derecha SHALL mostrar «Próximas cuotas». En móvil, la columna izquierda se apila antes de las cuotas.

#### Scenario: Composición en desktop

- **WHEN** se abre el dashboard con ancho de escritorio, hay gastos en el mes y planes activos
- **THEN** el desglose ocupa la parte superior de la columna izquierda y el panel de límites queda justo debajo
- **AND** «Próximas cuotas» ocupa la columna derecha, a la altura de ambos

#### Scenario: Composición en móvil

- **WHEN** se abre el dashboard en viewport estrecho
- **THEN** el desglose, los límites y «Próximas cuotas» se apilan en ese orden
- **AND** el desglose conserva el anillo y su leyenda legibles sin scroll horizontal

#### Scenario: Sin gasto o sin planes

- **WHEN** el mes no tiene gastos
- **THEN** la tarjeta del desglose sigue visible con la acción «Configurar» y un mensaje que explica que aún no hay gastos
- **WHEN** no hay planes activos
- **THEN** el desglose y los límites ocupan el ancho disponible sin dejar una columna vacía
