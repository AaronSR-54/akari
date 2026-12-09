# Spec Delta

## ADDED Requirements

### Requirement: Modal reutilizable con forma responsive

La aplicación SHALL usar un único componente de modal reutilizable para todos los diálogos. En escritorio y tablet SHALL mostrarse centrado, con ancho máximo y bordes redondeados. En móvil SHALL mostrarse como hoja inferior anclada al borde, a ancho completo, con esquinas superiores redondeadas y altura máxima hasta la cabecera de la aplicación, dejando visible el encabezado de la pantalla.

#### Scenario: Modal en escritorio

- **WHEN** se abre un modal en un viewport de 768 px o más
- **THEN** el panel aparece centrado, con ancho máximo, bordes redondeados en las cuatro esquinas y el fondo atenuado

#### Scenario: Modal en móvil

- **WHEN** se abre un modal en un viewport inferior a 768 px
- **THEN** el panel aparece anclado al borde inferior, ocupa todo el ancho, tiene las esquinas superiores redondeadas y puede crecer hasta quedar justo debajo de la cabecera
- **AND** el cuerpo del modal se desplaza por dentro mientras la cabecera y el pie de acciones permanecen siempre visibles

#### Scenario: Altura en móvil

- **WHEN** se abre cualquier modal en un viewport inferior a 768 px
- **THEN** la hoja ocupa todo el ancho y el 90 % del alto del viewport, dejando visible el fondo sobre la cabecera
- **AND** el cuerpo se expande y el pie de acciones queda pegado al borde inferior de la hoja

#### Scenario: Formularios y confirmaciones

- **WHEN** cualquier diálogo de la aplicación se abre desde una pantalla móvil
- **THEN** usa la misma hoja inferior, incluidas altas, ediciones, confirmaciones, filtros y selectores
