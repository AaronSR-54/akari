# Spec Delta

## ADDED Requirements

### Requirement: Barra de acciones anclada al borde inferior

Cuando un modal o una hoja inferior incluye acciones, el componente SHALL mostrar una barra de acciones fija al borde inferior visible, translúcida y con desenfoque del contenido que se desplaza por detrás, sin dejar una franja por la que el contenido aparezca nítido. Las acciones SHALL conservar su tamaño natural y su alineación a la derecha, y la barra SHALL respetar el área segura inferior en hojas.

#### Scenario: Cuerpo largo con la barra fija

- **WHEN** el contenido de un modal supera la altura disponible y la persona hace scroll
- **THEN** la barra permanece pegada al borde inferior del panel, el contenido se desplaza por detrás y se ve desenfocado a través de ella, y no aparece ninguna franja con contenido nítido por debajo de los botones

#### Scenario: Acciones con su tamaño natural

- **WHEN** un modal muestra en la barra las acciones «Cancelar» y «Guardar»
- **THEN** los botones mantienen su ancho natural, su orden y su alineación a la derecha, sin estirarse ni ocupar columnas iguales

#### Scenario: Hoja inferior con área segura

- **WHEN** una hoja inferior con barra de acciones se abre en un dispositivo con área segura inferior
- **THEN** el fondo de la barra llega hasta el borde del panel y su contenido respeta el área segura, sin dejar ver el cuerpo nítido por debajo de las acciones

#### Scenario: Modal sin acciones

- **WHEN** un modal no recibe acciones
- **THEN** el cuerpo ocupa la altura disponible del panel como antes y no aparece una barra vacía
