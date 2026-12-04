# Design

Cada paso recibe únicamente los datos y acciones que pinta. El diálogo sigue
siendo el dueño de:

- El flujo (`useCsvImportFlow`) y los refs del archivo y del popover.
- Los `toast` de guardar mapeo, asociar, desvincular y cerrar el popover.
- La navegación a `/movimientos` al terminar.
- El cálculo de opciones de columna y del booleano `canConfirm`.

Los componentes de paso no importan `@akari/data`, no usan hooks de datos y no
deciden el paso siguiente; solo llaman a las acciones recibidas. El pie agrupa
las cuatro variantes de botones para que el diálogo describa el flujo sin ramas
de presentación.

Se conservan los mismos `data-*` (`data-mapping-form`, `data-associate-line`,
`data-associate-row`), roles, etiquetas y clases, de modo que las pruebas y la
navegación por teclado no cambian.

## Riesgos

El riesgo es mover un manejador de sitio y perder el `void` de una promesa o el
`finally`. Se mantienen en el diálogo los `try/catch` y las llamadas asíncronas;
las pruebas de `import-csv-dialog` y `use-csv-import` validan el recorrido.
