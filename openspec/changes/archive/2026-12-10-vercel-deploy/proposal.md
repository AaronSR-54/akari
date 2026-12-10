# Proposal

## Why

Akari solo se ha ejecutado en local: no hay URL pública, ni forma de revisar un change en un navegador real compartido con otra persona, ni un despliegue de producción repetible. La PWA y el uso desde el móvil necesitan HTTPS y un dominio estable, así que el despliegue es el prerrequisito para validarlas. Sin CI/CD, publicar dependería de pasos manuales en una máquina concreta y de un `.env.local` que no existe fuera de ella.

## What Changes

- **Despliegue de producción automático**: un push a `main` que pase la verificación SHALL publicar la app en Vercel en modo producción mediante Vercel CLI (`vercel pull`, `vercel build`, `vercel deploy --prebuilt --prod`), sin build remoto duplicado.
- **Preview por pull request**: cada PR del propio repositorio SHALL generar una URL de preview y publicarla como comentario en la PR, actualizando el mismo comentario en pushes posteriores.
- **Sin despliegues desde forks**: las PR de forks MUST NOT recibir secretos de Vercel ni desplegar; se quedan solo con la CI.
- **Entornos separados**: producción y preview usan las variables del proyecto de Vercel (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`), de modo que producción apunta a Supabase real y preview a su propio entorno. Las variables MUST NOT viajar en el repositorio ni en el YAML.
- **Build reproducible en CI**: Node 24, `npm ci` desde la raíz del monorepo y `vercel build` ejecutado desde la raíz; el proyecto de Vercel usa `apps/web` como Root Directory y conserva los paquetes del workspace.
- **Publicación bloqueada por verificación**: los trabajos de despliegue dependen de `verify` (typecheck, lint, tests y build); un fallo de verificación MUST NOT publicar ni reemplazar producción.
- **Documentación operativa**: nueva guía `docs/desarrollo/despliegue.md` con requisitos, secretos, primer despliegue, entornos y resolución de problemas; enlaces desde README y puesta en marcha. `.vercel/` queda ignorado por Git.

Fuera de alcance: PWA/manifest/service worker, dominio propio, app nativa iOS/Android, despliegue de la base Supabase (las migraciones se siguen aplicando a mano) y entornos de staging adicionales.

## Capabilities

### New Capabilities

- `desarrollo/despliegue`: publicación automática y verificada en Vercel, con producción desde `main`, previews por PR, entornos de credenciales separados y build reproducible en GitHub Actions.

### Modified Capabilities

<!-- Ninguna: el comportamiento de la app no cambia; solo cambia dónde y cómo se publica. -->

## Impact

- `.github/workflows/ci.yml`: trabajos `deploy-preview` y `deploy-production` con Vercel CLI, condicionados por evento, mismo repositorio y resultado de `verify`; permiso de escritura solo para comentar la PR.
- `.gitignore`: ignorar `.vercel/` (salida local de `vercel pull`/`vercel build`).
- `docs/desarrollo/despliegue.md` (nueva), `docs/desarrollo/puesta-en-marcha.md`, `README.md` y `docs/desarrollo/arquitectura.md`: guía, enlaces y mención del pipeline.
- `openspec/specs/desarrollo/despliegue/spec.md`: spec principal nueva al archivar.
- Configuración externa (humana, una vez): proyecto en Vercel con Root Directory `apps/web`, Node 24, variables de entorno por entorno y secretos `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` en GitHub. No se versiona ningún secreto.
- Sin cambios en `apps/`, `packages/`, Dexie, Supabase, grupos ni copias de seguridad.
