# Spec Delta

## MODIFIED Requirements

### Requirement: Sin estilos ni componentes duplicados

La librería SHALL exponer un único control segmentado para las selecciones de vista y filtro y un único patrón de selección de cuenta, reutilizables por todas las pantallas. MUST NOT contener variantes equivalentes con nombres distintos ni permitir que una pantalla sobrescriba colores o tipografía con valores ajenos a los tokens.

#### Scenario: Auditoría de duplicados

- **WHEN** se revisa la librería
- **THEN** cada comportamiento tiene una única definición y no existen dos componentes exportados que resuelvan la misma selección con distinto nombre, disparador o panel

#### Scenario: Un selector segmentado para todos los filtros

- **WHEN** se revisa cualquier control de vista o filtro segmentado de la app
- **THEN** usa el mismo componente, con el mismo carril, la misma píldora activa y el mismo comportamiento de teclado y foco en todas las pantallas

#### Scenario: Un selector de cuenta para todos los puntos

- **WHEN** se revisa cualquier punto donde se elige o filtra por cuenta
- **THEN** usa el mismo selector de tarjetas, con el mismo panel en escritorio y la misma hoja inferior en móvil, y no un desplegable simple distinto

## ADDED Requirements

### Requirement: Carril del selector visible en ambos temas

El carril de todo control segmentado SHALL distinguirse de la superficie que lo rodea en tema claro y en tema oscuro. MUST NOT depender solo del color de la píldora activa ni de una superficie que coincida con el lienzo.

#### Scenario: Selector en tema oscuro

- **WHEN** se abre un selector segmentado en tema oscuro sobre el lienzo o dentro de una tarjeta
- **THEN** el carril y su límite se distinguen del fondo que lo rodea y la píldora activa sigue siendo reconocible

#### Scenario: Selector en tema claro

- **WHEN** se abre un selector segmentado en tema claro
- **THEN** el carril, su límite y la píldora activa mantienen el contraste que ya tenían

#### Scenario: Controles hundidos del panel de filtros

- **WHEN** se consulta el panel de filtros en tema oscuro
- **THEN** los campos y selectores hundidos del panel se distinguen del fondo del panel, sin depender de un borde nativo del navegador
