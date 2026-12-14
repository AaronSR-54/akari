# Proposal

## Why

En una PWA instalada en móvil, las hojas inferiores de akari solo se cierran con la ✕, con Escape o pulsando el scrim. Las apps nativas permiten arrastrar la hoja hacia abajo con el dedo, y su ausencia se nota como una carencia del sistema: el asa superior ya invita a arrastrar, pero al hacerlo no ocurre nada.

## What Changes

- Las hojas inferiores en móvil se pueden cerrar arrastrando el asa o la cabecera hacia abajo.
- La hoja sigue al dedo mientras se arrastra y, al soltar, se cierra si el recorrido o la velocidad superan un umbral; si no, vuelve a su posición con una animación corta.
- El gesto convive con los controles de la cabecera: pulsar la ✕ o el título no inicia un arrastre.
- Al arrastrar desde el cuerpo con scroll no se cierra la hoja: el gesto solo vive en el asa y la cabecera.
- Los diálogos centrados en móvil (`placement="center"`) no adoptan el gesto, porque no están anclados al borde inferior.
- En escritorio no cambia nada: el gesto no se activa.
- Con `prefers-reduced-motion`, el cierre es inmediato y sin animación; el resto de vías de cierre (✕, Escape y scrim) siguen igual.
- No cambia la API pública de `Modal` ni de `BottomSheet`.

## Capabilities

### New Capabilities

<!-- Ninguna. -->

### Modified Capabilities

- `producto/componentes`: se añade el cierre por arrastre de las hojas inferiores en móvil, con umbral de distancia o velocidad, retorno animado y respeto al movimiento reducido.

## Impact

- `packages/ui/src/feedback.tsx`: gesto de arrastre en la cabecera de `Modal`.
- `packages/ui/src/sheet-drag.ts` (nuevo): lógica de seguimiento del puntero, umbral y animación de salida, separada del componente.
- `test/packages/ui/src/feedback.test.tsx`: pruebas unitarias del gesto (cierre por distancia, por velocidad, retorno y exclusión en escritorio).
- `e2e/overlays.spec.ts`: comprobación en navegador de una hoja cerrada arrastrando.
- `docs/desarrollo/ui-design-system.md`: catálogo y decisión del cierre por arrastre.
- Sin cambios en datos, dominio, sincronización ni en el resto de pantallas que consumen `Modal`.
