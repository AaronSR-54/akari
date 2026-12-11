# Spec Delta

## MODIFIED Requirements

### Requirement: Scroll interno y máscaras del contenido en móvil

En el breakpoint móvil el contenido SHALL desplazarse dentro de un contenedor de altura de viewport, manteniendo la cabecera y la barra inferior flotante fijas. El contenedor SHALL aplicar `mask-image` al contenido que se desplaza para desvanecerlo bajo la cabecera y justo antes de la barra flotante, sin cortes duros. MUST NOT aplicar la máscara a capas fijas dentro del contenido.

#### Scenario: Desplazamiento contenido

- **WHEN** la persona desplaza el contenido en móvil
- **THEN** solo se mueve el área de contenido, mientras la cabecera y la barra inferior flotante conservan su posición

#### Scenario: Desvanecido superior

- **WHEN** el contenido se acerca al borde superior del viewport en móvil
- **THEN** se desvanece gradualmente desde el borde superior del viewport hasta el final de la cabecera transparente, sin cortarse de forma brusca ni dejar una franja vacía debajo

#### Scenario: Desvanecido inferior

- **WHEN** el contenido se acerca a la barra inferior flotante
- **THEN** se desvanece gradualmente en un tramo amplio antes de la barra, sin quedar contenido dibujado por encima de ella

#### Scenario: Sin rebote del fondo

- **WHEN** se alcanza el inicio o el final del contenido interno en móvil
- **THEN** el rebote no arrastra la cabecera ni la barra flotante y el scroll del panel de avisos no desplaza el fondo

#### Scenario: Capa fija sin máscara

- **WHEN** una pantalla móvil muestra una capa fija dentro del contenido, como la card compacta de saldo de Movimientos o la cabecera compacta de Pagos
- **THEN** la capa no hereda el desvanecido del contenedor y conserva su opacidad
- **AND** su contenido reserva el alto de la cabecera y no queda bajo los botones de la barra superior
