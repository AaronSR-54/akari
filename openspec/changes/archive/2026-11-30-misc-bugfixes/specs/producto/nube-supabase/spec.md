# Spec Delta

## MODIFIED Requirements

### Requirement: Onboarding de perfil y nube

La pantalla de primeros pasos SHALL guiar con un asistente visual de nombre, divisa, día de ingreso opcional, bancos compatibles y cuenta opcional en la nube, sin impedir el flujo local existente. Cada paso posterior al nombre MUST poder omitirse. La primera cuenta y el primer movimiento se crean dentro de la app, no dentro del asistente.

#### Scenario: Perfil inicial

- **WHEN** la persona completa los pasos de nombre, divisa y día de ingreso
- **THEN** se guardan los valores y el día de ingreso puede quedar sin definir

#### Scenario: Continuar sin cuenta

- **WHEN** la persona omite los pasos opcionales o termina sin conectar una cuenta
- **THEN** el onboarding se completa y los datos quedan solo en el dispositivo

#### Scenario: Paso de bancos informativo

- **WHEN** la persona llega al paso de bancos
- **THEN** ve los iconos circulares de los bancos soportados y una explicación honesta de que la importación llegará próximamente, sin que se procese ningún archivo

#### Scenario: Guía dentro de la app

- **WHEN** termina el onboarding sin cuenta o sin movimientos
- **THEN** el resumen no muestra una tarjeta de «Primeros pasos» ni el detalle de una cuenta vacía invita a añadir el primer movimiento

#### Scenario: Alta desde el onboarding

- **WHEN** la persona crea una cuenta desde el onboarding
- **THEN** su perfil (nombre, divisa y día de ingreso) se guarda en la nube y los datos locales existentes se suben

#### Scenario: Inicio de sesión con datos locales

- **WHEN** la persona inicia sesión en un dispositivo que ya tiene datos locales
- **THEN** se avisa de que se sustituirán por los de la cuenta y solo se continúa tras confirmación

#### Scenario: Supabase no configurado

- **WHEN** faltan las variables de entorno de Supabase
- **THEN** el onboarding explica que la nube no está disponible y permite continuar en modo local

## ADDED Requirements

### Requirement: Perfil remoto sin nombre de demo

La sincronización del perfil SHALL NOT escribir «Marta» como nombre remoto de una cuenta real. Si el perfil local no tiene nombre, SHALL usar el nombre remoto ya guardado o el correo de la cuenta, y solo guardará «Marta» cuando la demo esté cargada.

#### Scenario: Cuenta real sin nombre

- **WHEN** una cuenta conectada no tiene nombre en los ajustes locales ni en el perfil remoto
- **THEN** el perfil remoto recibe el correo de la cuenta como nombre y MUST NOT recibir «Marta»

#### Scenario: Perfil remoto antiguo con el nombre de la demo

- **WHEN** el perfil remoto guardado dice «Marta» pero la demo no está cargada
- **THEN** la aplicación lo trata como un nombre de demo y resuelve el nombre con el correo de la cuenta

#### Scenario: Perfil remoto con nombre propio

- **WHEN** el perfil remoto tiene un nombre distinto de «Marta»
- **THEN** ese nombre sustituye al valor local por defecto y se mantiene tras recargar
