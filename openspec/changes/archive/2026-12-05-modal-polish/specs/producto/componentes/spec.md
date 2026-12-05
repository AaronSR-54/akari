# Spec Delta

## ADDED Requirements

### Requirement: Cierre único con la ✕ en los modales

Todo modal SHALL ofrecer un único botón de cierre en la cabecera, con etiqueta accesible «Cerrar» y un objetivo táctil de al menos 44 px. El pie MUST NOT repetir «Cancelar» o «Cerrar» como acción de cierre del modal; los botones que cancelan una confirmación o una edición inline dentro del modal MAY permanecer.

#### Scenario: Un solo cierre en la cabecera

- **WHEN** se abre cualquier modal o hoja de la aplicación
- **THEN** la cabecera muestra una ✕ de 44 px como único control de cierre y el pie no repite «Cancelar» ni «Cerrar»

#### Scenario: Cierre con la ✕

- **WHEN** la persona pulsa la ✕ de un modal con cambios sin guardar
- **THEN** el modal se cierra sin guardar y el foco vuelve al control que lo abrió

#### Scenario: Cancelar una confirmación interna

- **WHEN** una confirmación de borrado o una edición inline dentro del modal ofrece «Cancelar»
- **THEN** ese botón cancela solo la confirmación o la edición y el modal permanece abierto

## MODIFIED Requirements

### Requirement: Calendario en hoja inferior en móvil

En vistas móviles el campo de fecha SHALL presentar el mismo calendario dentro de una hoja inferior modal anclada al borde inferior, con el scrim del sistema, el scroll de fondo bloqueado y el foco retenido, y SHALL cerrarla al elegir o cancelar devolviendo el foco al disparador. Cuando el campo viva dentro de un modal, SHALL usar el panel flotante anclado al disparador, sin abrir una segunda hoja.

#### Scenario: Apertura en móvil

- **WHEN** la persona abre un campo de fecha en una vista móvil
- **THEN** aparece una hoja inferior modal con el calendario, el fondo atenuado y el resto del formulario inerte mientras la hoja está abierta

#### Scenario: Ajuste al espacio disponible

- **WHEN** el panel no cabe entero debajo del campo
- **THEN** se muestra arriba del campo si allí cabe entero y, si tampoco cabe arriba, se centra en el viewport con su altura completa, sin recortarse

#### Scenario: Elección de un día en la hoja

- **WHEN** la persona elige un día en la hoja inferior
- **THEN** la hoja se cierra, el disparador muestra la fecha elegida y el valor se comunica una sola vez

#### Scenario: Cierre sin cambios en la hoja

- **WHEN** la persona cierra la hoja con Escape, con la ✕ o pulsando el scrim
- **THEN** la hoja se cierra, la fecha anterior se conserva y el foco vuelve al disparador

#### Scenario: Hoja sobre otro modal

- **WHEN** el campo de fecha se abre desde un formulario que ya está dentro de un modal en móvil
- **THEN** el calendario aparece en un panel flotante anclado al disparador, no en una segunda hoja inferior
- **AND** el modal inferior sigue abierto con su estado y su foco

#### Scenario: Sin hoja fuera de móvil

- **WHEN** la vista es de tablet o escritorio
- **THEN** el campo abre el panel flotante junto al disparador y no aparece ninguna hoja inferior

### Requirement: Selector en hoja inferior en móvil

En vistas móviles, los selectores SHALL presentar sus opciones dentro de una hoja inferior modal anclada al borde inferior, con scrim, scroll de fondo bloqueado y foco retenido, y SHALL cerrarla al elegir o cancelar devolviendo el foco al disparador. Cuando el selector viva dentro de un modal, SHALL usar el panel flotante anclado al disparador, sin abrir una segunda hoja.

#### Scenario: Apertura en móvil

- **WHEN** se abre un selector de tipo, periodo, categoría, cuenta u orden en una vista móvil
- **THEN** aparece una hoja inferior modal con las opciones, el fondo atenuado y el resto de la pantalla inerte

#### Scenario: Elección en la hoja

- **WHEN** se elige una opción en la hoja inferior
- **THEN** la hoja se cierra, el disparador muestra la etiqueta elegida y el valor se comunica una sola vez

#### Scenario: Cierre sin cambios

- **WHEN** se cierra la hoja con Escape, con la ✕ o pulsando el scrim
- **THEN** el valor anterior se conserva y el foco vuelve al disparador

#### Scenario: Selector dentro de un modal

- **WHEN** se abre un selector de cuenta, categoría, tipo o periodo desde un modal en móvil
- **THEN** sus opciones aparecen en un panel flotante anclado al disparador, no en una segunda hoja inferior
- **AND** el modal inferior sigue abierto con su estado y su foco

#### Scenario: Sin hoja en escritorio

- **WHEN** la vista es de tablet o escritorio
- **THEN** el selector abre su panel flotante junto al disparador y no aparece ninguna hoja inferior

### Requirement: Modal reutilizable con forma responsive

La aplicación SHALL usar un único componente de modal reutilizable para todos los diálogos. En escritorio y tablet SHALL mostrarse centrado, con ancho máximo y bordes redondeados. En móvil SHALL mostrarse como hoja inferior anclada al borde, a ancho completo, con esquinas superiores redondeadas, altura según el contenido y un máximo del 90 % del alto del viewport, dejando visible el encabezado de la pantalla.

#### Scenario: Modal en escritorio

- **WHEN** se abre un modal en un viewport de 768 px o más
- **THEN** el panel aparece centrado, con ancho máximo, bordes redondeados en las cuatro esquinas y el fondo atenuado

#### Scenario: Modal en móvil

- **WHEN** se abre un modal en un viewport inferior a 768 px
- **THEN** el panel aparece anclado al borde inferior, ocupa todo el ancho, tiene las esquinas superiores redondeadas y puede crecer hasta quedar justo debajo de la cabecera
- **AND** el cuerpo del modal se desplaza por dentro mientras la cabecera y el pie de acciones permanecen siempre visibles

#### Scenario: Altura en móvil

- **WHEN** se abre cualquier modal en un viewport inferior a 768 px
- **THEN** la hoja ocupa todo el ancho y crece según su contenido hasta un máximo del 90 % del alto del viewport, sin dejar aire vacío en los modales pequeños
- **AND** el cuerpo se expande y el pie de acciones queda pegado al borde inferior de la hoja

#### Scenario: Espaciados alineados

- **WHEN** se abre un modal en móvil
- **THEN** la cabecera, el cuerpo y el pie comparten el mismo margen horizontal

#### Scenario: Formularios y confirmaciones

- **WHEN** cualquier diálogo de la aplicación se abre desde una pantalla móvil
- **THEN** usa la misma hoja inferior, incluidas altas, ediciones, confirmaciones, filtros y selectores
