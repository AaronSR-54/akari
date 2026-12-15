# Spec Delta

## ADDED Requirements

### Requirement: Campos sin zoom automático en móvil

En dispositivos táctiles, los controles de formulario (`input`, `textarea` y `select`) SHALL renderizarse con un tamaño de fuente efectivo de al menos 16 px para evitar que el navegador aplique zoom al enfocarlos. La aplicación MUST NOT deshabilitar el zoom del usuario ni fijar `maximum-scale=1`.

#### Scenario: Enfoque de un campo en móvil

- **WHEN** en un dispositivo táctil la persona enfoca un campo de texto de cualquier formulario
- **THEN** el campo tiene un `font-size` efectivo de al menos 16 px y el navegador no cambia la escala del viewport

#### Scenario: Zoom de accesibilidad

- **WHEN** la persona hace zoom manual sobre la aplicación en móvil
- **THEN** el zoom sigue permitido y la escala del viewport no está bloqueada

### Requirement: Overlays adaptados al teclado virtual

Los diálogos y hojas inferiores SHALL ajustar su altura al viewport visual cuando el teclado virtual está abierto y SHALL mantener visible el campo enfocado dentro de su contenido desplazable. Al cerrarse el teclado SHALL recuperar su altura máxima habitual.

#### Scenario: Hoja inferior con el teclado abierto

- **WHEN** se abre una hoja inferior en móvil y la persona enfoca un campo de texto
- **THEN** la hoja se ancla al borde inferior del viewport visible y su contenido sigue siendo desplazable hasta el campo enfocado

#### Scenario: Diálogo centrado con el teclado abierto

- **WHEN** se abre un diálogo centrado en móvil y la persona enfoca un campo de texto
- **THEN** el diálogo cabe en el viewport visible y el campo enfocado permanece a la vista

#### Scenario: Teclado cerrado

- **WHEN** el teclado virtual se cierra con la hoja o el diálogo abierto
- **THEN** el overlay recupera su altura máxima y su posición habituales
