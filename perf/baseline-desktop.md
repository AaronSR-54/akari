# Línea base de rendimiento

Generado: 2026-12-03T11:30:32.309Z
Commit: `c9559e5`
Viewport: 1440x900 · CPU: 4× · Reloj: 2026-11-29T12:00:00
Plataforma: darwin-arm64 · Node: v26.4.0

| Ruta | TTFB | DCL | Load | LCP | CLS | Tareas largas | JS | CSS | Total | IDB (open/tx) | Muestras |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `/` | 4 ms | 28 ms | 81 ms | 278 ms | 0.000 | 1 (57 ms) | 307.2 kB | 60.9 kB | 389.1 kB | 1/60 | 2 |
| `/cuentas/demo-acc-day` | 18 ms | 101 ms | 101 ms | 296 ms | 0.131 | 0 (0 ms) | 314.9 kB | 60.9 kB | 395.3 kB | 1/52 | 2 |
| `/movimientos` | 3 ms | 23 ms | 72 ms | 264 ms | 0.000 | 0.5 (25 ms) | 307.2 kB | 60.9 kB | 383.3 kB | 1/46 | 2 |
| `/movimientos/demo-mov-dinner` | 11 ms | 68 ms | 72 ms | 296 ms | 0.000 | 0 (0 ms) | 311.5 kB | 60.9 kB | 389.9 kB | 1/51 | 2 |
| `/pagos` | 3 ms | 83 ms | 133 ms | 584 ms | 0.000 | 2 (355 ms) | 307.2 kB | 60.9 kB | 391.7 kB | 1/47 | 2 |
| `/cuotas/demo-plan-trip` | 8 ms | 77 ms | 77 ms | 258 ms | 0.000 | 0 (0 ms) | 313.2 kB | 60.9 kB | 391.5 kB | 1/44 | 2 |
| `/recurrentes/demo-rec-netflix` | 62 ms | 104 ms | 105 ms | 342 ms | 0.000 | 0.5 (26 ms) | 314.6 kB | 60.9 kB | 392.9 kB | 1/45 | 2 |
| `/grupos/demo-grp-flat` | 9 ms | 81 ms | 81 ms | 328 ms | 0.000 | 0 (0 ms) | 316.4 kB | 60.9 kB | 393.7 kB | 1/51 | 2 |
| `/ajustes` | 4 ms | 29 ms | 82 ms | 276 ms | 0.000 | 0 (0 ms) | 307.2 kB | 60.9 kB | 383.3 kB | 1/42 | 2 |

Los bytes usan `encodedBodySize`, así que no dependen de la caché. Los contadores de IndexedDB son aproximados: cuentan aperturas y transacciones, no consultas individuales.
