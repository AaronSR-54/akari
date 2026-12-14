# Spec Delta

## ADDED Requirements

### Requirement: Cierre por arrastre de la hoja inferior en móvil

En vistas móviles, las hojas inferiores ancladas al borde SHALL poder cerrarse arrastrando el asa o la cabecera hacia abajo con el dedo. La hoja SHALL seguir el movimiento del puntero mientras se arrastra y SHALL cerrarse al soltar cuando el recorrido supere un cuarto de la altura del panel o la velocidad descendente sea alta; en caso contrario SHALL volver a su posición con una animación corta.

#### Scenario: Arrastre suficiente para cerrar

- **WHEN** en un viewport móvil la persona arrastra la cabecera de una hoja hacia abajo más de un cuarto de la altura del panel y suelta
- **THEN** la hoja se desplaza hasta salir y se cierra, como si se hubiera pulsado la ✕

#### Scenario: Gesto rápido y corto

- **WHEN** la persona arrastra la cabecera hacia abajo con un gesto rápido que no alcanza un cuarto de la altura del panel
- **THEN** la hoja se cierra por la velocidad del gesto

#### Scenario: Arrastre insuficiente

- **WHEN** la persona arrastra la cabecera hacia abajo despacio y suelta antes de un cuarto de la altura del panel
- **THEN** la hoja vuelve a su posición de reposo con una animación corta y permanece abierta

### Requirement: Ámbito y accesibilidad del arrastre

El gesto de cierre por arrastre SHALL ignorar los controles interactivos de la cabecera, MUST NOT activarse al arrastrar el cuerpo desplazable, MUST NOT aplicarse a los diálogos centrados en móvil ni a ningún diálogo en escritorio, y SHALL respetar `prefers-reduced-motion`.

#### Scenario: Arrastre desde el cuerpo

- **WHEN** la persona arrastra sobre el cuerpo desplazable de la hoja
- **THEN** el cuerpo se desplaza con normalidad y la hoja no se cierra

#### Scenario: Controles de la cabecera

- **WHEN** la persona pulsa la ✕ o el título de la cabecera y mueve el dedo ligeramente
- **THEN** el control responde como una pulsación normal y no se inicia un arrastre

#### Scenario: Fuera de móvil o en diálogo centrado

- **WHEN** la hoja se abre en un viewport de 768 px o más, o el diálogo usa `placement="center"` en móvil
- **THEN** el arrastre no cierra el diálogo y los cierres por ✕, Escape y scrim siguen siendo los únicos

#### Scenario: Movimiento reducido

- **WHEN** el sistema tiene activado `prefers-reduced-motion` y la persona cierra la hoja con un arrastre suficiente
- **THEN** la hoja se cierra sin animación de salida
