# Tasks

## 1. Identidad en el dominio

- [x] 1.1 Añadir `isSelf?: boolean` a `Member` en `packages/domain/src/types.ts` y comprobar con `npm test -- group` que el dominio sigue compilando y las pruebas existentes pasan
- [x] 1.2 Implementar `resolveCurrentMember(group, profileName)` en `packages/domain/src/group.ts` con el orden marcador → nombre → `undefined`, y probar los tres casos en `test/packages/domain/src/group.test.ts`
- [x] 1.3 Marcar al creador en `createGroup` (primer miembro si ninguno viene marcado) y validar que no haya más de un `isSelf`, con pruebas de alta y de conflicto en `group.test.ts`
- [x] 1.4 Añadir `addGroupMember(repositories, groupId, { name, role? })` con nombre obligatorio, duplicado normalizado y rol por defecto, probado en `group.test.ts`
- [x] 1.5 Sustituir la búsqueda por nombre en `packages/domain/src/notifications.ts` por `resolveCurrentMember` y verificar con las pruebas de avisos existentes más un caso con nombre distinto

## 2. Alta y gestión de grupos en web

- [x] 2.1 Prerrellenar la primera fila de `GroupForm` con `currentUserName(settings)`, marcarla como «Tú», impedir quitarla y enviar `isSelf` al crear el grupo; probar el alta en `group-form.test.tsx`
- [x] 2.2 Añadir al formulario y a `GroupMembersDialog` un selector de contactos guardados que no sean miembros, con alta inmediata desde el diálogo; probar ambos flujos en sus pruebas de componente
- [x] 2.3 Implementar la acción de alta de miembro en `useGroupDetailActions` con su toast y refresco del grupo, cubierta en `use-group-detail-actions.test.ts`
- [x] 2.4 Usar `resolveCurrentMember` en `groups.tsx`, `group-detail.tsx` y `groups-widget.tsx` para la posición personal y la etiqueta «Tú»; actualizar `groups.test.tsx`, `group-detail.test.tsx` y `groups-widget.test.tsx`
- [x] 2.5 Actualizar el E2E de grupos para crear un grupo, ver la persona creadora como «Tú» y comprobar que la posición personal aparece sin coincidencia exacta de nombre

## 3. Documentación y verificación

- [x] 3.1 Actualizar `docs/desarrollo/arquitectura.md` (identidad del grupo y alta desde contactos), `docs/desarrollo/ui-design-system.md` (decisión de UI y catálogo si cambia un componente) y `docs/desarrollo/mapa-diseno-codigo.md`
- [x] 3.2 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` y dejarlos en verde

## Workflow follow-up

- Presentar la propuesta y esperar la revisión del usuario antes de aplicar.
- Archivar el change y abrir la PR solo cuando el usuario lo pida expresamente.

## 4. Rediseño del widget de grupos

- [x] 4.1 Convertir cada grupo del widget en una mini-tarjeta con «Debes» y «Te deben» separados, contraparte y avatares; verificar con `groups-widget.test.tsx`
- [x] 4.2 Actualizar el delta de `producto/dashboard-hero`, `docs/desarrollo/arquitectura.md`, `docs/desarrollo/ui-design-system.md` y `docs/desarrollo/mapa-diseno-codigo.md`
- [x] 4.3 Repetir `npm run typecheck`, `npm run lint`, `npm test` y `npm run build`
- [x] 4.4 Paginar los grupos de uno en uno con `useCarousel` y `CarouselDots`, sin puntos cuando solo hay un grupo; verificar con `groups-widget.test.tsx`
- [x] 4.5 Repetir `npm run typecheck`, `npm run lint`, `npm test` y `npm run build`
- [x] 4.6 Subir la fila de «Mayores gastos» a 58 px y recortar el padding vertical del widget de Grupos para acercar alturas; verificar con `top-expenses.test.tsx` y `groups-widget.test.tsx`
- [x] 4.7 Devolver los puntos de paginación al pie del widget, dentro del padding inferior, sin alterar la altura; verificar con `groups-widget.test.tsx` y la medición del frontal

## 5. Rediseño de la lista y el detalle de grupos

- [x] 5.1 Extraer `GroupTile`, `GroupTotals`, `GroupPositionBlock` y la posición compartida a `group-summary.tsx` y reutilizarlos en el widget del resumen
- [x] 5.2 Rediseñar la pestaña de Grupos con el panel de balance por divisa y la rejilla de tarjetas blancas sobre bloques hundidos; probar en `groups.test.tsx`
- [x] 5.3 Llevar la tarjeta de posición a `GroupDetailHero` y convertir estadísticas, liquidación, gastos, historial y miembros a filas blancas sobre bloques hundidos; probar en `group-detail.test.tsx`
- [x] 5.4 Actualizar `producto/gastos-grupales`, `docs/desarrollo/arquitectura.md`, `docs/desarrollo/ui-design-system.md` y `docs/desarrollo/mapa-diseno-codigo.md`
- [x] 5.5 Repetir `npm run typecheck`, `npm run lint`, `npm test` y `npm run build`

## 6. Detalle con columna lateral clara

- [x] 6.1 Mover la posición al rail lateral claro 7/13 con importe neto, avatares, direcciones, acción y el gasto acumulado en línea; separar el historial de `GroupSettlement` y componer historial y últimos gastos en dos columnas
- [x] 6.2 Actualizar `producto/gastos-grupales`, `docs/desarrollo/arquitectura.md`, `docs/desarrollo/ui-design-system.md` y `docs/desarrollo/mapa-diseno-codigo.md`
- [x] 6.3 Repetir `npm run typecheck`, `npm run lint`, `npm test` y `npm run build`

## 7. Actividad y accesos de miembros en el rail

- [x] 7.1 Crear `GroupActivityCard` con total gastado, gastos, media por gasto y los botones «Gestionar miembros» y «Añadir miembro»; colocarla bajo la posición en el rail 7/13
- [x] 7.2 Abrir «Miembros y roles» con el alta desde contactos enfocada desde «Añadir miembro», con aviso cuando no quedan contactos nuevos; probar en `group-detail.test.tsx` y `group-members-dialog.test.tsx`
- [x] 7.3 Actualizar `producto/gastos-grupales`, `docs/desarrollo/arquitectura.md`, `docs/desarrollo/ui-design-system.md` y `docs/desarrollo/mapa-diseno-codigo.md`
- [x] 7.4 Repetir `npm run typecheck`, `npm run lint`, `npm test` y `npm run build`

## 8. Ajustes del detalle: sin pestaña Miembros, cajas y alta con QR

- [x] 8.1 Quitar la pestaña Miembros y `GroupMembersCard`; la gestión de roles, cuentas e ingresos queda en `GroupMembersDialog` desde «Gestionar miembros»
- [x] 8.2 Envolver liquidación, historial, últimos gastos y la lista de Gastos en cajas blancas con la cabecera dentro
- [x] 8.3 Añadir `GroupAddMemberDialog` con el QR y el código propios y la libreta de contactos, reutilizando `ContactInvitePanel`; «Añadir miembro» lo abre desde el rail
- [x] 8.4 Actualizar `producto/gastos-grupales`, `docs/desarrollo/arquitectura.md`, `docs/desarrollo/ui-design-system.md`, `docs/desarrollo/mapa-diseno-codigo.md` y el E2E de grupos
- [ ] 8.5 Repetir `npm run typecheck`, `npm run lint`, `npm test` y `npm run build`
