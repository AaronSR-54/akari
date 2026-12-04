# Spec Delta

## MODIFIED Requirements

### Requirement: Header superior alternativo

La aplicación web SHALL usar la barra lateral como navegación de escritorio por defecto y MUST NOT ofrecer un control para cambiar a la cabecera superior desde Ajustes. La cabecera superior SHALL seguir existiendo como variante interna del shell para resultados de pruebas y usos futuros, sin duplicar pantallas.

#### Scenario: Cambio de shell

- **WHEN** se activa el shell con header superior
- **THEN** las mismas pantallas y rutas siguen funcionando y solo el destino activo aparece resaltado

#### Scenario: Sin selector de navegación

- **WHEN** se abre Ajustes
- **THEN** Apariencia solo ofrece el tema y no muestra ningún control de navegación de escritorio
- **AND** el escritorio usa la barra lateral

#### Scenario: Variante interna

- **WHEN** el shell arranca con una variante de escritorio distinta de la barra lateral, como en una prueba
- **THEN** la cabecera superior sigue renderizando las mismas rutas y pantallas
- **AND** el destino activo se marca igual que en la barra lateral

### Requirement: Comportamiento responsive

La aplicación web SHALL reorganizar navegación y contenido según breakpoints de escritorio y móvil sin perder funcionalidad ni contenido, con la barra lateral fija en escritorio y la navegación superior y barra inferior en móvil.

#### Scenario: Escritorio

- **WHEN** el ancho de la ventana es mayor o igual que el breakpoint de escritorio (768 px)
- **THEN** se muestra la navegación lateral y el contenido usa el layout de escritorio

#### Scenario: Móvil web

- **WHEN** el ancho es menor que el breakpoint móvil
- **THEN** la navegación pasa a una barra inferior flotante, separada de los bordes del viewport, el contenido a una columna y los controles mantienen objetivos táctiles de 44 px
- **AND** la cabecera superior móvil sigue mostrando título, búsqueda y avisos

#### Scenario: Sin desbordamiento

- **WHEN** se reduce el ancho de la ventana hasta el mínimo soportado
- **THEN** no aparece desplazamiento horizontal de página y el contenido sigue siendo legible
