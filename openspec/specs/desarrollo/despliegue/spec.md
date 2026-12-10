# desarrollo/despliegue Specification

## Purpose

Publicar Akari en Vercel de forma automática y verificada, con producción desde `main`, previews por pull request, credenciales separadas por entorno y un build reproducible en GitHub Actions.

## Requirements

### Requirement: Producción automática desde `main`

Un push a `main` que supere la verificación de CI SHALL publicar la app en Vercel en modo producción. Mientras `verify` no termine correctamente, MUST NOT existir despliegue de producción para ese commit.

#### Scenario: Push verde a main

- **WHEN** se hace push a `main` y `verify` termina correctamente
- **THEN** se construye la app y se publica como despliegue de producción
- **AND** el despliegue anterior deja de ser el actual solo cuando el nuevo está listo

#### Scenario: Verificación roja

- **WHEN** `verify` falla en un push a `main`
- **THEN** no se ejecuta ningún paso de build ni de despliegue de Vercel
- **AND** el despliegue de producción vigente no cambia

### Requirement: Preview por pull request

Cada pull request abierta desde una rama del propio repositorio SHALL generar un despliegue de preview y SHALL publicar su URL en la PR.

#### Scenario: PR del repositorio

- **WHEN** se abre o actualiza una PR desde una rama del propio repositorio y `verify` termina correctamente
- **THEN** se publica un despliegue de preview de ese commit
- **AND** la PR muestra la URL de preview en un comentario

#### Scenario: Actualización de la misma PR

- **WHEN** llegan commits nuevos a una PR que ya tenía URL de preview
- **THEN** se despliega el nuevo commit y se actualiza el comentario existente en lugar de añadir otro

### Requirement: Aislamiento de forks y secretos

Las PR procedentes de forks MUST NOT recibir los secretos de Vercel ni ejecutar un despliegue. Ningún token, identificador de proyecto ni credencial MUST NOT escribirse en el repositorio ni en el YAML del workflow.

#### Scenario: PR desde un fork

- **WHEN** una PR llega desde un fork del repositorio
- **THEN** el trabajo de preview no se ejecuta o falla sin usar secretos
- **AND** no se publica ningún despliegue en el proyecto de Vercel

#### Scenario: Revisión de secretos

- **WHEN** se revisa el contenido versionado del repositorio
- **THEN** no aparecen `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` ni claves de Supabase con valores reales

### Requirement: Entornos de credenciales separados

El despliegue de producción SHALL usar las variables del entorno `production` del proyecto de Vercel y el de preview las del entorno `preview`. Las variables `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` SHALL llegar al build desde ese proyecto, no desde el repositorio.

#### Scenario: Producción con Supabase real

- **WHEN** se publica un despliegue de producción y el proyecto de Vercel tiene configuradas las variables de Supabase
- **THEN** el bundle de producción incluye esa URL y esa anon key
- **AND** la app ofrece la cuenta en la nube contra ese proyecto

#### Scenario: Preview sin credenciales

- **WHEN** el entorno `preview` de Vercel no tiene variables de Supabase
- **THEN** el despliegue de preview arranca en modo local y muestra la cuenta como «Sin configurar»
- **AND** el despliegue no falla por la ausencia de esas variables

### Requirement: Build reproducible del monorepo

El build de despliegue SHALL ejecutarse desde la raíz del monorepo con Node 24, instalar los workspaces con el lockfile y generar los tokens antes de compilar la app, igual que la verificación local.

#### Scenario: Build en GitHub Actions

- **WHEN** se ejecuta el trabajo de despliegue
- **THEN** instala dependencias desde la raíz con el lockfile y compila `apps/web` con sus paquetes internos
- **AND** el resultado se publica como build precompilado, sin un segundo build remoto

#### Scenario: Tokens generados

- **WHEN** se compila para desplegar en un checkout limpio
- **THEN** los artefactos de `packages/tokens/generated` se generan antes de `next build`
- **AND** el build no depende de artefactos ignorados por Git

### Requirement: Configuración y operación documentadas

El repositorio SHALL documentar los requisitos externos del despliegue: proyecto de Vercel con `apps/web` como Root Directory, Node 24, variables por entorno, secretos de GitHub y primer despliegue. La salida local de Vercel MUST NOT versionarse.

#### Scenario: Alta de un entorno nuevo

- **WHEN** una persona sigue la guía de despliegue en un clon limpio
- **THEN** encuentra qué crear en Vercel, qué secretos añadir en GitHub y cómo comprobar el primer despliegue
- **AND** no necesita leer los workflows para deducir la configuración

#### Scenario: Artefactos locales

- **WHEN** se ejecuta `vercel pull` o `vercel build` en local
- **THEN** el directorio `.vercel/` queda fuera de Git
