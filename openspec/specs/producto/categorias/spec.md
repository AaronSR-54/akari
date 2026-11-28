# producto/categorias Specification

## Purpose

Permitir que cada persona ajuste sus categorías de gasto (nombre y color) desde el desglose del dashboard, de modo que el anillo, los movimientos y los límites compartan el mismo catálogo y cada categoría se pinte con el color elegido.

## Requirements

### Requirement: Catálogo editable por persona

El sistema SHALL mantener un catálogo de categorías con nombre y color, almacenado por usuario y sincronizado como el resto de sus datos. Toda instalación SHALL empezar con las diez categorías de fábrica (Alimentación, Vivienda, Transporte, Ocio, Compras, Suscripciones, Salud, Ingresos, Plazos y Otros) y sus colores.

#### Scenario: Catálogo inicial

- **WHEN** se abre la app por primera vez o tras restablecer los datos
- **THEN** el catálogo contiene las diez categorías de fábrica con un color asignado
- **AND** los selectores de categoría de los movimientos y de los límites ofrecen esas categorías

#### Scenario: Alta de una categoría

- **WHEN** se añade una categoría con un nombre que no existe y un color de la paleta
- **THEN** aparece en el catálogo con ese color
- **AND** queda disponible en el alta de movimientos y de límites sin recargar
- **AND** un nombre vacío, repetido (sin distinguir mayúsculas) o de más de 40 caracteres se rechaza con un mensaje

### Requirement: Configuración en un modal

La tarjeta «Gasto por categoría» SHALL mostrar una acción «Configurar» en su cabecera que abra un modal de categorías. El modal SHALL tener una lista compacta de categorías a un lado y un único editor al otro con el color y el borrado de la categoría elegida, de modo que no se repita una paleta ni un botón de eliminar por fila. El alta SHALL hacerse desde una acción «Nueva categoría» del propio modal.

#### Scenario: Abrir la configuración

- **WHEN** se pulsa «Configurar» en la cabecera del desglose
- **THEN** se abre un modal con la lista de categorías y, seleccionada la primera, su nombre, su uso, una sola paleta y una sola acción de borrado

#### Scenario: Cambiar el color de una categoría

- **WHEN** se elige otra categoría en la lista y se pulsa un color de la única paleta
- **THEN** el cambio se guarda al instante
- **AND** el anillo del dashboard adopta ese color en tema claro y oscuro

#### Scenario: Cambio de color

- **WHEN** se elige otro color en una categoría
- **THEN** el anillo y su leyenda adoptan ese color al instante, en tema claro y oscuro
- **AND** el cambio se conserva al recargar y se sincroniza con la nube

### Requirement: Baja con reasignación

El sistema SHALL impedir dejar datos huérfanos al borrar una categoría: si tiene movimientos o límites, exigirá una categoría de destino y los moverá antes de eliminarla. Una categoría sin datos se podrá eliminar directamente. Nunca se podrá borrar la última categoría del catálogo.

#### Scenario: Categoría sin datos

- **WHEN** se elimina una categoría que no tiene movimientos ni límites
- **THEN** desaparece del catálogo y de los selectores

#### Scenario: Categoría en uso

- **WHEN** se intenta eliminar una categoría con movimientos o límites y no se elige destino
- **THEN** la acción queda deshabilitada y se explica que hay que reasignar
- **AND** al elegir una categoría de destino y confirmar, los movimientos y los límites pasan a esa categoría y la original desaparece
- **AND** si el destino ya tenía un límite en la misma divisa, prevalece el del destino

### Requirement: El color acompaña a la categoría

Siempre que la app muestre una categoría SHALL acompañarla del punto de color de su categoría: filas y tabla de movimientos, detalle del movimiento, buscador, filas de límites y selectores de categoría. Si la categoría no está en el catálogo, el punto usa un tono neutro y el nombre se muestra igual.

#### Scenario: Movimientos y límites

- **WHEN** se abre el resumen, la lista de movimientos o el detalle de un movimiento
- **THEN** cada categoría aparece precedida por el punto de su color
- **AND** el filtro de movimientos y los selectores de alta muestran el mismo punto en cada opción
- **AND** las filas de límites usan el color de la categoría y mantienen el estado en el texto

### Requirement: Uso del catálogo en el resto de la app

El anillo, el filtro de movimientos, el alta de movimientos y el alta de límites SHALL leer el catálogo en lugar de una lista fija. El anillo SHALL pintar cada categoría con su color y usar una escala cálida de respaldo cuando una categoría antigua no esté en el catálogo.

#### Scenario: Categoría fuera del catálogo

- **WHEN** un movimiento conserva una categoría que ya no está en el catálogo
- **THEN** el anillo la muestra igualmente con un color de respaldo
- **AND** la vista no falla ni deja el segmento sin pintar
