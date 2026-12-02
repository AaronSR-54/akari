# Spec Delta

## ADDED Requirements

### Requirement: Desglose del gasto por categoría en el periodo

La aplicación SHALL agregar los movimientos de tipo gasto del periodo elegido en el panel de estadísticas, hasta hoy, por categoría y divisa, y SHALL usar esa agregación como fuente del gráfico sin convertir importes de otras divisas.

#### Scenario: Agregación del periodo

- **WHEN** existen gastos de varias categorías en la divisa de referencia dentro del periodo elegido
- **THEN** cada categoría suma sus gastos y el total coincide con la suma de todas las categorías mostradas
- **AND** los ingresos y los movimientos con fecha futura quedan fuera

#### Scenario: Cambio de periodo

- **WHEN** la persona cambia el filtro de semana a mes o a año
- **THEN** la agregación se recalcula para el periodo nuevo
- **AND** el total y los porcentajes de la leyenda cambian con ella

#### Scenario: Varias divisas

- **WHEN** hay gastos en euros y en dólares
- **THEN** el gráfico muestra solo la divisa de referencia y nunca suma importes de divisas distintas

### Requirement: Ubicación del desglose en el panel de estadísticas

El desglose por categorías SHALL ser la primera vista del panel de estadísticas del resumen, junto a límites y mayores gastos, y SHALL compartir con ellas el filtro de periodo y la navegación horizontal.

#### Scenario: Primera vista del panel

- **WHEN** se abre el panel de estadísticas
- **THEN** la primera vista que aparece es la de gastos por categoría
- **AND** comparte el filtro semana/mes/año con límites y mayores gastos

#### Scenario: Sin gasto en el periodo

- **WHEN** el periodo no tiene gastos
- **THEN** la vista mantiene su estado informativo con la acción de configurar
- **AND** no ocupa una columna vacía ni desplaza a las otras vistas

### Requirement: Leyenda con nombre y porcentaje

El gráfico SHALL acompañarse de una leyenda que liste cada segmento con su nombre. Desde tablet la leyenda SHALL añadir el porcentaje redondeado; en móvil el porcentaje MUST NOT mostrarse en la leyenda, que se limita al nombre para dejar sitio al anillo, y se consulta en el detalle del segmento. En todos los anchos SHALL mantenerse visible el total del periodo y el importe de cada categoría MUST NOT repetirse en la leyenda: vive en el detalle del segmento.

#### Scenario: Leyenda compacta

- **WHEN** el gráfico muestra cinco categorías y «Otros»
- **THEN** la leyenda lista los seis elementos con nombre, sin importe
- **AND** en móvil no muestra porcentajes; desde tablet los añade redondeados al entero
- **AND** la suma de los porcentajes mostrados no se fuerza a 100 si el redondeo no lo permite

## MODIFIED Requirements

### Requirement: Gráfico circular con total en el centro

El gráfico SHALL ser un anillo con un segmento por categoría proporcional a su gasto, un hueco central con el total gastado del periodo y su etiqueta («Esta semana», «Este mes» o «Este año»), y SHALL usar un tono distinto por categoría. Los segmentos SHALL tocarse y separarse con un borde del mismo color de su categoría en otro tono, nunca con líneas oscuras ni huecos que dejen ver el fondo.

#### Scenario: Reparto proporcional

- **WHEN** una categoría representa la mitad del gasto del periodo
- **THEN** su segmento ocupa la mitad del anillo
- **AND** el centro muestra el total gastado en la divisa de referencia junto a la etiqueta del periodo elegido

#### Scenario: Sin gasto

- **WHEN** el periodo no tiene gastos en la divisa de referencia
- **THEN** la vista muestra un estado informativo con la acción de registrar un movimiento
- **AND** no se dibuja un anillo vacío ni se inventan importes

### Requirement: Detalle de un segmento

El gráfico SHALL mostrar una caja con la categoría, su importe, su porcentaje del periodo, el número de movimientos que la componen y la media por movimiento al pasar el puntero o al enfocar un segmento, SHALL atenuar el resto de segmentos mientras dura el detalle y SHALL cerrarlo al salir o con Escape. El detalle SHALL ser la superficie que muestra el importe de cada categoría; la leyenda se limita al nombre en móvil y añade el porcentaje desde tablet.

#### Scenario: Detalle con el puntero

- **WHEN** el puntero entra en el segmento de «Vivienda»
- **THEN** el centro del anillo muestra «Vivienda», su importe en la divisa de referencia, su porcentaje del periodo, cuántos movimientos la componen y la media por movimiento
- **AND** el resto de segmentos se atenúa
- **AND** al salir el centro vuelve a mostrar el total del periodo

#### Scenario: Detalle con el teclado

- **WHEN** el foco llega a un segmento con Tab
- **THEN** aparece la misma caja de detalle
- **AND** Escape la cierra sin mover el foco fuera del gráfico

## REMOVED Requirements

### Requirement: Leyenda con importe y porcentaje

**Reason**: La leyenda deja de mostrar el importe de cada categoría para ganar tamaño y aire; el importe pasa al detalle del segmento.

**Migration**: La leyenda queda en nombre («Leyenda con nombre y porcentaje»), con el porcentaje desde tablet, y el importe de cada categoría se consulta en el detalle del anillo, junto a los movimientos y la media.

### Requirement: Desglose mensual del gasto por categoría

**Reason**: El desglose deja de calcularse siempre sobre el mes natural y pasa a responder al filtro de periodo del panel de estadísticas.

**Migration**: La agregación por periodo vive en el requisito «Desglose del gasto por categoría en el periodo»; el mes sigue siendo el periodo por defecto.

### Requirement: Ubicación del desglose en el dashboard

**Reason**: El desglose deja de ocupar la columna izquierda del dashboard para vivir como primera vista del panel de estadísticas, junto a límites y mayores gastos.

**Migration**: Su composición y su lectura pasan a «Ubicación del desglose en el panel de estadísticas»; desaparece el emparejamiento con «Próximas cuotas», que sube al hero.
