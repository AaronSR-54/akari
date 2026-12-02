# Design

## Context

La navegación principal se genera desde una única lista, `navItems`, que consumen las cuatro variantes del shell: `NavList` en la sidebar, `HeaderNav` en escritorio, `TabletHeader` y `MobileNav`. El destino de cuentas no apunta a una ruta fija: `resolveNavHref` lo reescribe con `accountsHref`, que `AppShellInner` calcula con `resolveAccountsHref` (la cuenta activa más antigua o `/`). Ese valor se propaga como prop a las cuatro variantes.

El destino activo se decide en `isNavItemActive`: si el ítem declara `section`, compara por prefijo; si no, por `isActivePath`. Es lo que hoy mantiene «Cuentas» activo en `/cuentas/{id}` y en `/cuentas/{id}/editar`.

`MobileNav` reparte la lista en `slice(0, 2)` y `slice(2)` alrededor del botón central, y coloca la píldora del activo con una geometría calculada a mano para ese reparto de 2 + 3: el grupo izquierdo usa tercios (`columna / 3`) y el derecho cuartos (`columna / 4`), con el desplazamiento del botón central de 4.5 rem. Con cuatro destinos el reparto pasa a 2 + 2.

La decisión de producto congela el aspecto de la barra: superficie flotante, píldora que crece al doble, etiqueta solo del activo, botón central elevado y fijación al hacer scroll se mantienen tal cual.

`docs/desarrollo/arquitectura.md` describe hoy una navegación de cuatro destinos distinta de la implementada (Resumen, Movimientos, Cuentas y Grupos, sin Pagos), así que quedará desalineada en cuanto cambie el código.

## Goals / Non-Goals

**Goals:**

- Dejar una única lista de destinos, con cuatro entradas, consumida por las cuatro variantes.
- Retirar por completo el enlace resuelto de cuentas y la prop que lo transporta, sin dejar código muerto.
- Definir el dueño del estado activo para las rutas de cuenta sin duplicar la regla en cada variante.
- Mantener intacto el modelo visual y de interacción de la barra móvil.
- Dejar las specs, las pruebas y la documentación alineadas con el código.

**Non-Goals:**

- Recomponer el Dashboard o introducir widgets adaptativos: va en un change posterior.
- Retirar Preguntas rápidas o crear los widgets que la sustituyen.
- Añadir un atajo nuevo a las cuentas (tira, hoja desde el saldo, selector): se decidió no añadir nada.
- Cambiar el aspecto de la barra: superficie, píldora, etiqueta, botón central o comportamiento al hacer scroll.
- Medir uso real: la app no tiene analítica y este change no la introduce.

## Decisions

### Una sola fuente de destinos

`navItems` queda con Resumen, Movimientos, Grupos y Pagos, y se mantiene como única fuente para las cuatro variantes. La alternativa era mantener listas por variante y ajustarlas por separado, pero se desincronizan en cuanto una cambia; ya pasaría aquí, porque la cabecera de tablet y la barra móvil comparten la misma lista.

### Retirar el enlace dinámico en lugar de vaciarlo

Se eliminan `resolveNavHref`, `resolveAccountsHref`, el campo `section` del ítem de cuentas y la prop `accountsHref` de `AppShellInner`, `NavList`, `HeaderNav`, `TabletHeader` y `MobileNav`. La alternativa era dejar `accountsHref` apuntando siempre a `/`, pero deja una prop, una función y una rama de test que ya no significan nada, y el siguiente cambio no sabría si son residuo o contrato.

### El estado activo se hereda, no se duplica

`NavItem` gana una lista de secciones heredadas y `isNavItemActive` la consulta además de `href`. Resumen declara `/cuentas`, así que una cuenta abierta marca Resumen en las cuatro variantes con una sola regla. La alternativa era comprobar el prefijo en cada componente; son cuatro copias de la misma condición y cuatro oportunidades de divergir.

### La geometría del indicador se recalcula para 2 + 2

El reparto cambia de 2 + 3 a 2 + 2, así que los cuartos del grupo derecho dejan de ser válidos. Se mantiene el modelo (huecos iguales dentro del grupo, activo al doble) y se simplifica el cálculo: ambos grupos usan tercios y solo cambia el desplazamiento inicial del grupo derecho. No es un cambio de estilo, es la misma regla aplicada al nuevo número de destinos. La alternativa era reescribir el indicador como un elemento de ancho fijo; se descarta porque alteraría la interacción que el producto ha congelado.

### Las rutas sin destino no fingen uno

`/ajustes` y `/preguntas` no pertenecen a ningún destino, así que no marcan ninguno: la barra oculta su píldora, comportamiento que ya existe cuando ningún ítem coincide. Se prefiere eso a marcar Resumen por descarte, que haría creer que la ruta es parte del resumen.

## Risks / Trade-offs

- **Las cuentas pierden el atajo desde otras pantallas** → Se acepta por decisión de producto. Quedan el panel del resumen, el buscador y los enlaces contextuales. El coste es un paso más para abrir una cuenta desde Movimientos, Pagos o Grupos.
- **El hueco inactivo se estrecha en pantallas muy estrechas** → Con cuatro destinos, a 390 px el hueco inactivo queda en unos 44 px y el activo en unos 87; a 320 px baja a unos 32. La exigencia de la spec es de altura (56 px), que se mantiene, pero el ancho sigue siendo ajustado. Se documenta como limitación conocida y no se toca el estilo.
- **Olvidar una ruta en la herencia del activo** → Se cubre con pruebas de `isNavItemActive` para `/cuentas/{id}` y `/cuentas/{id}/editar`, y con una prueba de shell de cada variante.
- **Documentación desalineada** → `docs/desarrollo/arquitectura.md` se actualiza en el mismo change; es el único documento fuera de `openspec/` que describe los destinos.
- **Enlaces antiguos a `/cuentas`** → No existía una ruta de listado, así que no hay enlaces que romper; las rutas `/cuentas/{id}` siguen funcionando.

## Migration Plan

No hay migración de datos. El cambio es de presentación y navegación: se publica en la misma rama y, si hiciera falta revertir, basta con revertir el commit. No requiere bandera de funcionalidad ni coordinación con Supabase.

## Open Questions

- Si en el change del Dashboard conviene recuperar un atajo a cuentas (tira compacta o saldo pulsable). Se difiere a propósito: la recomposición decidirá dónde encaja y con qué forma.
