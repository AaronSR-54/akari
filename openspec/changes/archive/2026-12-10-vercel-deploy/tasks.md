# Tasks

## 1. Pipeline de despliegue

- [x] 1.1 Añadir a `.github/workflows/ci.yml` los trabajos `deploy-preview` y `deploy-production` con `needs: verify`, Node 24 y Vercel CLI (`vercel pull`, `vercel build` y `vercel deploy --prebuilt`), usando `--environment=preview`/`production` y `--prod` solo en producción; verificar que el YAML parsea y que ambos trabajos dependen de `verify` y declaran el entorno correcto.
- [x] 1.2 Aplicar las guardas de evento y repositorio: preview solo en `pull_request` del propio repositorio y producción solo en `push` a `main`; verificar con una matriz de condiciones revisada (fork, rama, tipo de evento) que ningún job de despliegue puede ejecutarse fuera de su caso.
- [x] 1.3 Capturar la URL del despliegue de preview y publicarla en la PR con `actions/github-script`, actualizando un comentario existente marcado con `<!-- akari-preview -->` en vez de crear otro; verificar la lógica de búsqueda/actualización y que el job pide `pull-requests: write` sin ampliar los permisos globales.
- [x] 1.4 Añadir `.vercel/` a `.gitignore` y comprobar con `git check-ignore -v .vercel/project.json` que la salida local de Vercel queda fuera de Git.

## 2. Documentación operativa

- [x] 2.1 Escribir `docs/desarrollo/despliegue.md` con requisitos, alta del proyecto (Root Directory `apps/web`, Node 24, *Include source files outside of the Root Directory*), secretos de GitHub, variables de Supabase por entorno, primer despliegue, comportamiento ante fallos, protección de previews y redirect URLs de Supabase Auth; verificar que cada comando y nombre de variable citado existe en el workflow o en la documentación de Vercel.
- [x] 2.2 Enlazar la guía desde `README.md`, `docs/desarrollo/puesta-en-marcha.md` y `docs/desarrollo/arquitectura.md`, y dejar constancia del pipeline en la sección de arquitectura; verificar que los enlaces relativos resuelven y que no se duplica la guía en tres sitios.
- [x] 2.3 Revisar la redacción de la guía contra la spec `desarrollo/despliegue`: producción desde `main`, preview por PR del repo, forks sin secretos, credenciales por entorno y build reproducible; verificar que cada requisito tiene su paso o explicación y no queda ninguno sin cubrir.

## 3. Verificación de integración

- [x] 3.1 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` sin variables de Supabase y comprobar que el build de producción sigue funcionando en modo local.
- [x] 3.2 Validar la sintaxis del workflow y revisar que no aparecen tokens, IDs ni claves con valores reales en el repositorio; verificar con un parseo YAML local y una búsqueda de `VERCEL_`/`SUPABASE` en ficheros versionados.
- [ ] 3.3 Comprobar el primer despliegue real cuando existan el proyecto de Vercel y los secretos: un push a `main` publica producción y una PR de prueba genera preview con su comentario; dejar constancia de las URLs en la PR del change.

## Workflow follow-up

- Archivar el change y abrir la PR solo cuando la persona lo pida.
- Ejecutar el E2E completo cuando la persona lo pida.
