# Spec Delta

## ADDED Requirements

### Requirement: Nombre del perfil fuera de la demo

El nombre del perfil SHALL resolverse con el valor guardado en los ajustes locales o, si falta, con el correo de la cuenta; MUST NOT usar «Marta» como nombre por defecto de un perfil real. El seed de ejemplo SHALL fijar «Marta» solo cuando la demo esté cargada.

#### Scenario: Perfil real sin nombre

- **WHEN** una persona sin nombre guardado abre la aplicación
- **THEN** el shell y el saludo usan el correo de la cuenta o quedan sin nombre, nunca «Marta»

#### Scenario: Demo cargada

- **WHEN** la persona carga los datos de ejemplo desde el onboarding o desde Ajustes
- **THEN** el perfil local pasa a llamarse «Marta», igual que la demo, y el nombre se conserva tras recargar mientras la demo siga cargada

#### Scenario: Nombre guardado por la persona

- **WHEN** la persona escribe un nombre distinto de «Marta» en el onboarding o en Ajustes
- **THEN** el shell, el saludo y Ajustes muestran ese nombre y se conserva tras recargar
