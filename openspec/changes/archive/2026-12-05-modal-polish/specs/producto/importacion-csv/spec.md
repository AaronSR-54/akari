# Spec Delta

## MODIFIED Requirements

### Requirement: Presentación del formulario de mapeo

El formulario SHALL desplazarse dentro de su contenedor hundido, no con el cuerpo del modal. En móvil «Cambiar archivo» SHALL quedar centrado bajo el formulario; en escritorio SHALL ir a la izquierda del pie, en la misma fila que «Ver vista previa». El estado del formato SHALL mostrarse como texto, sin una tarjeta de aviso adicional.

#### Scenario: Formulario con scroll propio

- **WHEN** el formulario no cabe en el alto disponible
- **THEN** se desplaza dentro del contenedor hundido y el pie permanece visible

#### Scenario: Estado sin tarjeta

- **WHEN** el archivo no trae una cabecera reconocida
- **THEN** el título y la explicación del formato se muestran como texto, sin una tarjeta de aviso

### Requirement: Acciones y espacio de la vista previa

La caja de la lista SHALL ocupar el alto restante del modal. En móvil «Ajustar mapeo» SHALL mostrarse centrado debajo de la lista; en escritorio SHALL ir a la izquierda del pie, en la misma fila que «Confirmar». El pie MUST NOT incluir «Cancelar»: el modal se cierra con la ✕ de la cabecera. Los contadores y el aviso de que no hay movimientos nuevos SHALL compartir una sola línea.

#### Scenario: Ajustar mapeo y pie compacto

- **WHEN** se abre la vista previa
- **THEN** «Ajustar mapeo» aparece centrado bajo la lista en móvil y a la izquierda del pie en escritorio, y «Confirmar» queda como única acción de cierre del pie
- **AND** el modal se cierra con la ✕ de la cabecera

#### Scenario: Sin movimientos nuevos

- **WHEN** no queda ninguna fila lista para importar
- **THEN** los contadores y el aviso de que no hay movimientos nuevos comparten una sola línea
