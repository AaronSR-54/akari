# Spec Delta

## MODIFIED Requirements

### Requirement: Panel de accesos rápidos

El dashboard SHALL mostrar unos «Accesos rápidos» justo debajo de la tarjeta de balance del mes: una fila sin caja que ocupa todo el ancho, con píldoras siempre expandidas (icono + etiqueta visible) que reparten el ancho: dos en móvil y tres en desktop. La cabecera del resumen no repite esos atajos. El panel SHALL NOT incluir «Exportar»; la copia de seguridad se descarga desde Ajustes.

#### Scenario: Contenido del panel

- **WHEN** se abre el resumen con al menos una cuenta
- **THEN** el panel muestra píldoras siempre expandidas con icono y etiqueta visible que ocupan todo el ancho: en móvil dos (`wallet` «Nueva cuenta» clara con borde e `insights` «Preguntas» oscura)
- **AND** las dos ocupan todo el ancho del panel en una sola línea a 390 px de ancho
- **AND** «Nueva cuenta» abre el modal de alta de cuenta sin cambiar de ruta y «Preguntas» lleva a `/preguntas`
- **AND** cada píldora expone su nombre a lectores de pantalla («Preguntas rápidas» aunque el texto visible sea «Preguntas»)
- **THEN** en viewport de 768 px o más la fila muestra tres píldoras con este orden: `add` «Nuevo movimiento» (acento), `wallet` «Nueva cuenta» (clara con borde) e `insights` «Preguntas rápidas» (oscura, a la derecha)

#### Scenario: Nuevo movimiento abre el modal

- **WHEN** se pulsa la píldora «Nuevo movimiento» en desktop
- **THEN** se abre el modal de alta sobre el resumen sin cambiar la URL
- **AND** al cerrarlo o guardar, el resumen sigue visible

#### Scenario: Alta desde el estado vacío

- **WHEN** el resumen se abre sin cuentas y se pulsa «Añadir cuenta»
- **THEN** se abre el mismo modal de alta de cuenta que en el panel de accesos
- **AND** al guardar, la nueva cuenta queda disponible y se puede abrir su detalle
