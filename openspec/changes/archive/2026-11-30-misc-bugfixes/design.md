# Design

## Context

Ver `proposal.md`. El reloj, el perfil y el seed de demo comparten valores que nacieron para que la demo fuera reproducible y que ahora se aplican también a cuentas reales. La modal de avisos vive dentro de cabeceras con `backdrop-filter`, lo que crea un bloque contenedor para sus descendientes `fixed`. Las tarjetas de saldo reciben `[]` cuando no hay importes y la capa presentacional pinta un guion.

## Goals / Non-Goals

**Goals:**

- Separar la fecha y el nombre de la demo de los de una cuenta real.
- Mantener el determinismo de demo y E2E mediante una variable de entorno explícita.
- Eliminar los guiones en los saldos sin importes una vez cargados los datos.
- Quitar la guía de «Primeros pasos» sin romper los estados vacíos principales.
- Corregir el desenfoque de avisos sin renunciar al de la cabecera.

**Non-Goals:**

- No se cambia el modelo de sincronización ni el esquema remoto.
- No se toca el modo demo aislado de `demo-local-only`; este change solo retira el nombre y la fecha fija del flujo real.
- No se rediseñan las pantallas ni se añaden nuevos componentes visuales.

## Decisions

### Reloj real con override explícito

`appNow()` devolverá `new Date()` por defecto y usará `NEXT_PUBLIC_AKARI_NOW` cuando exista. El seed de demo seguirá recibiendo `appNow()` al cargarse, así que su histórico será relativo al día real. `playwright.config.ts` fijará `NEXT_PUBLIC_AKARI_NOW` en el `webServer` para que el E2E siga esperando el domingo 29 de noviembre.

Alternativa descartada: dejar el mock fijo y añadir un flag solo para producción. Mantiene el bug en cualquier build de revisión y complica la condición.

Se sube `DEMO_SEED_VERSION` para que las demos antiguas, sembradas alrededor del 29 de noviembre, se refresquen con la fecha real al abrir la app.

### «Marta» como centinela exclusivo de la demo

`defaultSettings` deja de incluir `displayName`. `loadDemoDatabase` escribe `displayName: 'Marta'` junto a `demoLoaded: true`. Un helper `resolveProfileName` resuelve el nombre en este orden: nombre local válido, nombre remoto válido, correo de la cuenta. Un nombre «Marta» solo se considera válido si `demoLoaded` es verdadero; si no, se ignora tanto en local como en remoto.

El perfil remoto se guarda con el nombre resuelto, nunca con el literal de la demo. Así una cuenta creada desde `/entrar` sin nombre recibe el prefijo del correo en lugar de «Marta».

Alternativa descartada: mantener `defaultSettings.displayName = 'Marta'` y limitarse a no sincronizarlo. La interfaz seguiría mostrando «Marta» al recargar hasta que llegara el perfil remoto.

### Cero en los saldos sin importes

Los componentes presentacionales siguen mostrando el guion cuando reciben una lista vacía, porque eso sirve para la carga. La decisión de pintar cero se toma en la capa que conoce los ajustes: el resumen y el listado de movimientos pasan `[{ minor: 0, currency: primaryCurrency }]` cuando los datos ya están cargados y no hay cuentas incluidas. La divisa sale de `settings.primaryCurrency` y cae a `EUR`.

Alternativa descartada: cambiar `BalanceCard` para pintar cero siempre. Convertiría un estado de carga legítimo en un cero engañoso.

### Fuera la guía de primeros pasos

Se eliminan las dos tarjetas `data-first-steps` del resumen, el banner «Primer paso completado» del detalle de cuenta y su estado vacío con llamada a la acción. Se conservan los estados vacíos principales («Tu resumen empieza con una cuenta» y la lista de movimientos vacía), que explican el siguiente paso sin duplicar mensajes.

### Portal y desenfoque por capas en los avisos

El fondo de la modal se renderiza con `createPortal` en `document.body`, fuera de cualquier ancestro con `backdrop-filter`. Cada cabecera sube a `z-50` mientras el panel está abierto y añade una capa interna con `backdrop-blur` que cubre su contenido; la campana y el panel se envuelven en un contenedor `z-30` para quedar por encima de esa capa. En móvil, el desenfoque de la píldora superior se mueve a una capa hija con `backdrop-blur` para que la píldora deje de ser bloque contenedor del panel `fixed`, y el logo queda bajo el portal para difuminarse con la página.

Alternativa descartada: quitar el desenfoque de la cabecera. Arregla el recorte, pero degrada una decisión visual ya aprobada.

### Últimos movimientos a altura completa

La columna izquierda del hero deja de repartir el espacio con `justify-between` y la tarjeta de últimos movimientos pasa a `flex-1`, de modo que su altura la marca la columna derecha (gráfica y balance) y el bloque se ve completo aunque haya pocas filas o ninguna.

Alternativa descartada: dar una altura mínima fija a la tarjeta. Se rompe en viewports bajos y no acompaña al alto real del hero.

## Risks / Trade-offs

- **Una persona real llamada Marta pierde el nombre por defecto** → el nombre es editable en Ajustes y, mientras tanto, se usa el correo de la cuenta; el caso es poco frecuente y el daño es reversible.
- **Las demos existentes se refrescan al subir la versión del seed** → se documenta que cargar ejemplos sustituye los datos; quien quiera conservar sus pruebas debe exportar antes.
- **El E2E depende de una variable de entorno** → si falta en CI, las expectativas de fecha fallan de forma visible; se fija en `playwright.config.ts` y se documenta.
- **Conflicto con `demo-local-only`** → ambos changes tocan `Providers` y `CloudProvider`; se rebasa sobre `main` cuando la otra rama entre y se conserva solo el alcance de cada una.
