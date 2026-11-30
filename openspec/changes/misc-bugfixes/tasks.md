# Tasks

## 1. Reloj real (AKA-80)

- [x] 1.1 Cambiar `appNow()` para usar la fecha real por defecto y mantener `NEXT_PUBLIC_AKARI_NOW` como override válido, con una prueba del helper.
- [x] 1.2 Subir `DEMO_SEED_VERSION` y verificar que la demo se refresca con un histórico relativo al día de carga.
- [x] 1.3 Fijar `NEXT_PUBLIC_AKARI_NOW` en `playwright.config.ts` y actualizar `docs/desarrollo/puesta-en-marcha.md`, `.env.example` y `docs/desarrollo/desviaciones.md`.

## 2. Saldo cero en lugar de guion (AKA-78)

- [x] 2.1 Pasar `0,00 €` en la divisa principal al bloque de saldo del resumen cuando haya cuentas pero ninguna aporte al total.
- [x] 2.2 Pasar `0,00 €` en la divisa principal a la tarjeta de saldo del listado cuando los datos estén cargados y no haya cuentas incluidas o la cuenta filtrada no exista.
- [x] 2.3 Pasar `0,00 €` al compromiso mensual de Pagos cuando no haya pagos programados.
- [x] 2.4 Cubrir con pruebas el saldo cero del resumen, del listado y de Pagos, y comprobar que la carga sigue mostrando el guion.

## 3. Perfil sin «Marta» (AKA-77)

- [x] 3.1 Quitar `displayName` de `defaultSettings` y fijar `'Marta'` solo en `loadDemoDatabase`.
- [x] 3.2 Añadir `resolveProfileName` e `initialsFromName` con el centinela de demo y usarlo en el shell, el resumen, Ajustes y el perfil remoto.
- [x] 3.3 Revisar que el perfil remoto no recibe nunca «Marta» para una cuenta real y que un perfil remoto antiguo con «Marta» se sustituye por el correo.
- [x] 3.4 Añadir pruebas del helper de perfil y de la resolución local/remota.

## 4. Fuera la tarjeta de primeros pasos (AKA-75)

- [x] 4.1 Eliminar las tarjetas `data-first-steps` del resumen con y sin movimientos.
- [x] 4.2 Eliminar la invitación de una cuenta sin movimientos y el banner «Primer paso completado» del detalle de cuenta.
- [x] 4.3 Actualizar `docs/desarrollo/nube-supabase.md` y comprobar que los estados vacíos principales siguen visibles.
- [x] 4.4 Hacer que la tarjeta de últimos movimientos ocupe el alto completo de la columna del hero en escritorio.

## 5. Desenfoque completo de avisos (AKA-73)

- [x] 5.1 Renderizar el fondo de la modal de avisos en un portal fuera de la cabecera y subir la cabecera a `z-50` mientras está abierta.
- [x] 5.2 Añadir una capa de desenfoque interna a la cabecera que cubra su contenido salvo la campana y el panel.
- [x] 5.3 Mover el desenfoque de la píldora móvil a una capa hija para que el panel `fixed` no quede confinado.
- [x] 5.4 Añadir una prueba de que el fondo se monta fuera del contenedor del panel y conservar las pruebas de apertura, cierre y foco.

## 6. Verificación

- [x] 6.1 `npm run typecheck`
- [x] 6.2 `npm run lint`
- [x] 6.3 `npm test`
- [x] 6.4 `npm run build`
- [x] 6.5 Añadir el E2E del saldo a cero y de la retirada de «Primeros pasos», sin ejecutarlo hasta que se pida.
