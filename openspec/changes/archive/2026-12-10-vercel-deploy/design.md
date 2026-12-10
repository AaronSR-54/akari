# Design

## Context

Ver `proposal.md - Why`. El repo es un monorepo npm workspaces: la app vive en `apps/web` y depende de `packages/tokens`, `ui`, `domain` y `data`. El build local es `npm run build` → `prebuild` genera tokens → `next build --webpack` desde la raíz. `next.config.mjs` acepta `NEXT_DIST_DIR`; el default es `.next`. La app inyecta `NEXT_PUBLIC_*` en tiempo de build, así que las credenciales de Supabase deben estar presentes al compilar, no solo al servir. La CI actual (`ci.yml`) ejecuta `verify` (typecheck, lint, tests, build) y `e2e` en paralelo para PR y push a `main`, con Node 24 y `npm ci`.

## Goals / Non-Goals

**Goals:**

- Un único pipeline en repositorio que verifica y publica sin pasos manuales.
- Producción y preview separadas por entorno de Vercel, no por ramas de código.
- Fallo seguro: nada se publica si la verificación falla; producción solo cambia con un despliegue nuevo válido.
- Operación reproducible desde un clon limpio (Node 24, lockfile, tokens generados).

**Non-Goals:**

- Desplegar Supabase, migraciones o la base remota.
- PWA, service worker, dominio propio o app nativa.
- Entornos de staging adicionales, canary o rollback automático por métricas.
- Cache de build remota (Turborepo/Nx) u optimización de minutos de CI.

## Decisions

### 1. Vercel CLI con `--prebuilt` dentro de `ci.yml`

Se añaden dos trabajos al workflow existente:

- `deploy-preview`: en `pull_request`, `needs: verify`, ejecuta `vercel pull --environment=preview`, `vercel build` y `vercel deploy --prebuilt`, y publica la URL en la PR.
- `deploy-production`: en `push` a `main`, `needs: verify`, ejecuta lo mismo con `--environment=production`, `vercel build --prod` y `vercel deploy --prebuilt --prod`.

Alternativas: integración Git nativa de Vercel (descartada por el usuario: la configuración quedaría fuera del repo); `workflow_run` sobre `ci.yml` (descartado: más piezas móviles para comentar la PR y más superficie para ejecutar despliegues desde forks).

`--prebuilt` evita un segundo build remoto: el runner compila y solo sube `.vercel/output`. El coste es que no hay *System Environment Variables* de Vercel en build; no las usamos, y las `NEXT_PUBLIC_*` llegan desde `vercel pull`.

### 2. Verificación compartida y sin duplicar triggers

Los deploys cuelgan de `needs: verify` en el mismo workflow, así que no hay un tercer evento ni un segundo `npm ci`. `e2e` sigue en paralelo y no bloquea el despliegue: un cambio de UI puede llegar a producción si `verify` pasa, y la revisión con preview cubre ese hueco. Si más adelante se quiere bloquear, se cambia a `needs: [verify, e2e]` sin tocar nada más.

La concurrencia existente (`cancel-in-progress`) hace que un push nuevo cancele el despliegue anterior. Es el comportamiento deseado: el commit más reciente gana.

### 3. Proyecto de Vercel con Root Directory `apps/web`

El proyecto se crea una vez con Root Directory `apps/web`, framework Next.js, Node 24 y *Include source files outside of the Root Directory* activo (por defecto en proyectos nuevos). El CLI se invoca siempre desde la raíz del monorepo, como recomienda Vercel para workspaces; el proyecto resuelve el resto.

No se versiona `.vercel/` (lo genera `vercel pull`/`vercel build`). La identificación en CI va por `VERCEL_ORG_ID` y `VERCEL_PROJECT_ID`, que evitan un `vercel link` interactivo.

Alternativa descartada: `vercel.json` en la raíz con `outputDirectory`. Vercel no admite `rootDirectory` en `vercel.json` y el builder de Next necesita su configuración en la raíz del proyecto; forzarlo desde la raíz del monorepo sería frágil.

### 4. Credenciales por entorno en Vercel, no en GitHub

Las variables de Supabase se configuran en el proyecto de Vercel:

| Variable | production | preview |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | proyecto real | mismo proyecto o uno de pruebas |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon key real | anon key del entorno de pruebas |

Los secretos de GitHub se limitan a `VERCEL_TOKEN`, `VERCEL_ORG_ID` y `VERCEL_PROJECT_ID`. Ventaja: rotar una clave de Supabase no toca workflows, y `vercel pull` la inyecta en el build con el nombre correcto. Alternativa descartada: pasar `NEXT_PUBLIC_*` como secretos de GitHub, que duplicaría la configuración y obligaría a mantener dos sitios.

Si preview no tiene variables, la app arranca en modo local (comportamiento ya existente); no se inventan credenciales de demo en producción.

### 5. Comentario de preview idempotente

El trabajo de preview captura la URL de `vercel deploy --prebuilt` y usa `actions/github-script` para buscar un comentario con el marcador `<!-- akari-preview -->`; si existe lo actualiza y si no lo crea. Así una PR con varios pushes no acumula comentarios.

Permisos: el workflow declara `contents: read` global y `pull-requests: write` solo en el job de preview. El checkout no necesita `fetch-depth` completo.

### 6. Guardas de fork

Ambos jobs de despliegue comprueban `github.event.pull_request.head.repo.full_name == github.repository` (o `github.event_name == 'push'`). En un fork, el job no se ejecuta y no hay secretos que filtrar: GitHub tampoco los expone en `pull_request` desde forks.

### 7. Documentación operativa como entregable

`docs/desarrollo/despliegue.md` recoge: requisitos, alta del proyecto, secretos, variables por entorno, primer despliegue, cómo se comporta un fallo, protección de previews y Supabase (redirect URLs de auth). Se enlaza desde README, `puesta-en-marcha.md` y `arquitectura.md` para que el pipeline sea descubrible sin leer YAML.

## Risks / Trade-offs

- **Deployment Protection de Vercel oculta las previews al público** → la guía explica dónde desactivarla para previews si se quiere revisar sin sesión; producción queda pública igualmente.
- **Supabase Auth rechaza el dominio nuevo** → la guía incluye añadir el dominio de producción y el patrón de previews a las redirect URLs permitidas.
- **Un push a `main` con `verify` verde y `e2e` rojo publica** → aceptado; el preview de la PR ya lo mostró y `e2e` se puede promover a dependencia del deploy.
- **Cancelar un deploy a medias por concurrencia** → Vercel publica de forma atómica; el despliegue vigente se mantiene hasta que el siguiente termine.
- **CLI sin integración Git no genera metadatos completos ni URLs por rama** → se asume; la URL del comentario es la fuente de verdad y el commit aparece en el dashboard.
- **Fork PRs sin preview** → aceptado en un repo de trabajo con ramas propias; se documenta.

## Migration Plan

1. Crear el proyecto en Vercel importando el repo con Root Directory `apps/web` (o `vercel link --repo` desde la raíz) y Node 24.
2. Configurar `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` en `production` (y en `preview` si se quiere nube en preview).
3. Añadir `VERCEL_TOKEN`, `VERCEL_ORG_ID` y `VERCEL_PROJECT_ID` como secretos de GitHub.
4. Mergear el change: el primer push a `main` despliega producción; abrir una PR de prueba genera preview.
5. Rollback: en Vercel, *Instant Rollback* al despliegue anterior; no requiere tocar el repo.

## Open Questions

- Si preview debe usar un proyecto Supabase dedicado o compartir el de producción: se decide en Vercel sin cambiar specs ni workflow.
