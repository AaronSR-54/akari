# Despliegue

Akari se publica en [Vercel](https://vercel.com) desde GitHub Actions. El pipeline vive en `.github/workflows/ci.yml`: la verificación (`verify`) y los E2E son los mismos de siempre, y dos trabajos nuevos publican según el evento.

| Evento | Trabajo | Resultado |
| --- | --- | --- |
| Push a `main` | `deploy-production` | Despliegue de producción. |
| Pull request del propio repositorio | `deploy-preview` | URL de preview comentada en la PR. |
| Pull request desde un fork | — | Solo CI; sin secretos ni despliegue. |

Los dos trabajos dependen de `verify`: si el typecheck, el lint, los tests o el build fallan, no se compila ni se publica nada. Los E2E corren en paralelo y **no** bloquean el despliegue; el preview de la PR es la red de seguridad de la interfaz.

## Requisitos previos

- Cuenta de Vercel con acceso al repositorio.
- Proyecto de Vercel creado para este monorepo.
- Los tres secretos de GitHub que se describen abajo.
- Opcional: variables de Supabase por entorno para probar la nube.

## Alta del proyecto en Vercel

1. Importa el repositorio en Vercel y crea **un** proyecto.
2. En *Project Settings → General*, define **Root Directory** = `apps/web`. El framework se detecta como Next.js.
3. En *Build & Development Settings*, deja activado **Include source files outside of the Root Directory** (viene activo en proyectos nuevos). Es lo que permite resolver `@akari/*` desde la raíz del monorepo.
4. En *Project Settings → General → Node.js Version*, elige **24.x**. El workflow y la CI usan la misma versión.
5. No hace falta cambiar el *Build Command*: el workflow genera los tokens de `@akari/tokens` antes de `vercel build`, y Vercel ejecuta el build de Next.js del proyecto.

También puedes enlazarlo desde la terminal (`npx vercel link --repo`) y ajustar lo mismo en el dashboard.

## Secretos de GitHub

En *Settings → Secrets and variables → Actions → Secrets* del repositorio:

| Secreto | De dónde sale |
| --- | --- |
| `VERCEL_TOKEN` | *Account Settings → Tokens* de Vercel (o `vercel tokens add`). |
| `VERCEL_ORG_ID` | Campo `orgId` de `.vercel/project.json` tras enlazar el proyecto. |
| `VERCEL_PROJECT_ID` | Campo `projectId` del mismo archivo. |

Tras `npx vercel link --repo` en la raíz del repo, `.vercel/project.json` contiene ambos identificadores. Ese directorio está en `.gitignore`: no se versiona y no debe copiarse a los worktrees.

Ningún token ni clave se escribe en el repositorio ni en el YAML. El workflow los lee de `secrets.*` y los pasa a la CLI como variables de entorno (`VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`).

## Variables de entorno por entorno

Las variables de la app se configuran en *Project Settings → Environment Variables* de Vercel, no en GitHub:

| Variable | `production` | `preview` |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto Supabase real | URL del mismo proyecto o de uno de pruebas |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon public key | anon key del entorno de pruebas |

`vercel pull` descarga el entorno correspondiente y `vercel build` las inyecta al compilar. Si el entorno `preview` no tiene variables, el preview arranca en modo local (la cuenta aparece como «Sin configurar») y el despliegue no falla.

Usa siempre la `anon` public key. La `service_role` key nunca va al cliente ni a Vercel.

`NEXT_PUBLIC_AKARI_NOW` y `NEXT_PUBLIC_AKARI_DEMO_MODE` no se configuran en producción: son ayudas de desarrollo, demo y E2E. El modo demo está desactivado en `next build` por diseño.

## Cómo funciona el workflow

Cada trabajo de despliegue hace, desde la **raíz del monorepo**:

```bash
npm ci
npm run build -w @akari/tokens
npm install --global vercel@latest
vercel pull --yes --environment=preview   # o production
vercel build                              # o vercel build --prod
vercel deploy --prebuilt --environment=preview   # o vercel deploy --prebuilt --prod
```

La bandera `--environment=preview` es explícita a propósito: en la CLI 68, un `vercel deploy --prebuilt` sin bandera puede promocionar a producción.

`--prebuilt` evita un segundo build remoto: el runner compila y Vercel solo aloja el resultado. El build de producción es atómico, así que un despliegue fallido no reemplaza al vigente.

El preview captura la URL que imprime `vercel deploy` y la publica con `actions/github-script` en un comentario marcado con `<!-- akari-preview -->`; en pushes posteriores actualiza ese comentario en vez de crear otro. El job de preview pide `pull-requests: write`; el resto del workflow conserva `contents: read`.

Un push nuevo cancela el despliegue anterior en curso (`concurrency` con `cancel-in-progress`). Es intencionado: gana el commit más reciente.

## Primer despliegue

1. Configura el proyecto y los secretos anteriores.
2. Mergea el change del pipeline en `main`.
3. Entra en *Actions → CI* y comprueba que `verify`, `e2e`, `deploy-preview` y `deploy-production` se comportan como se espera.
4. Abre una PR de prueba: debe aparecer un comentario con la URL de preview.
5. La URL de producción está en *Project → Domains*; para `akari-finance` es `https://akari-finance.vercel.app`.

## Supabase Auth

Si usas la cuenta en la nube, añade los dominios a las *Redirect URLs* de Supabase Auth (*Authentication → URL Configuration*):

- Producción: `https://akari-finance.vercel.app/**`.
- Previews de Akari: `https://akari-finance-*-aaronsr-54s-projects.vercel.app/**`. El comodín del medio acota a los despliegues de este proyecto dentro del equipo.

Sin esas entradas, el registro y el login desde Vercel vuelven a una URL no permitida.

## Protección de previews

Si el proyecto tiene *Deployment Protection* (Vercel Authentication), las URLs de preview piden iniciar sesión en Vercel. Para revisar una preview desde otro dispositivo o sin sesión:

- Comparte un *Shareable Link* de esa preview, o
- Desactiva la protección solo para el entorno *Preview* en *Project Settings → Deployment Protection*.

Producción no se ve afectada por esa configuración.

## Ante un fallo

| Síntoma | Causa / solución |
| --- | --- |
| `deploy-*` no aparece en la PR | La PR viene de un fork; por diseño no se despliega. |
| `vercel pull` falla con «project not found» | Revisa `VERCEL_ORG_ID`/`VERCEL_PROJECT_ID` y que el token pertenezca al equipo. |
| El build no encuentra `@akari/*` | Falta *Include source files outside of the Root Directory* o el Root Directory no es `apps/web`. |
| La app arranca sin nube en producción | Faltan `NEXT_PUBLIC_SUPABASE_URL`/`NEXT_PUBLIC_SUPABASE_ANON_KEY` en el entorno `production`. |
| El preview devuelve 401 | *Deployment Protection* activa; usa un shareable link. |
| Un login vuelve a una URL no permitida | Faltan las redirect URLs de Supabase Auth. |

Rollback: *Deployments → ⋯ → Instant Rollback* en Vercel, sin tocar el repositorio. El siguiente push verde vuelve a desplegar el código de `main`.

## Comandos locales

Para reproducir el build de Vercel en tu máquina (no hace falta para desarrollo normal):

```bash
npx vercel link --repo
npx vercel pull --environment=preview
npx vercel build
npx vercel deploy --prebuilt --environment=preview
```

`.vercel/` queda fuera de Git.

## Documentos relacionados

- [Puesta en marcha](./puesta-en-marcha.md)
- [Nube y sincronización](./nube-supabase.md)
- [Arquitectura](./arquitectura.md)
- [Flujo colaborativo](./flujo-colaborativo.md)
