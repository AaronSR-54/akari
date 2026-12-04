# Línea base de rendimiento

Generado: 2026-12-03T11:52:56.631Z
Commit: `5cd7546`
Viewport: 1440x900 · CPU: 4× · Reloj: 2026-11-29T12:00:00
Plataforma: darwin-arm64 · Node: v26.4.0

| Ruta | TTFB | DCL | Load | LCP | CLS | Tareas largas | JS | CSS | Total | IDB (open/tx) | Muestras |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `/` | 3 ms | 24 ms | 67 ms | 228 ms | 0.000 | 1 (52 ms) | 307.4 kB | 60.9 kB | 389.4 kB | 1/60 | 2 |
| `/cuentas/demo-acc-day` | 14 ms | 96 ms | 97 ms | 304 ms | 0.131 | 0.5 (27 ms) | 315.1 kB | 60.9 kB | 395.0 kB | 1/52 | 2 |
| `/movimientos` | 4 ms | 28 ms | 78 ms | 290 ms | 0.000 | 0.5 (46 ms) | 307.4 kB | 60.9 kB | 383.6 kB | 1/46 | 2 |
| `/movimientos/demo-mov-dinner` | 11 ms | 78 ms | 82 ms | 268 ms | 0.000 | 0 (0 ms) | 311.8 kB | 60.9 kB | 390.1 kB | 1/51 | 2 |
| `/pagos` | 7 ms | 135 ms | 158 ms | 564 ms | 0.000 | 2 (308 ms) | 307.4 kB | 60.9 kB | 391.9 kB | 1/47 | 2 |
| `/cuotas/demo-plan-trip` | 37 ms | 161 ms | 165 ms | 424 ms | 0.000 | 0.5 (34 ms) | 313.4 kB | 60.9 kB | 391.8 kB | 1/44 | 2 |
| `/recurrentes/demo-rec-netflix` | 19 ms | 77 ms | 81 ms | 288 ms | 0.000 | 0 (0 ms) | 314.8 kB | 60.9 kB | 393.1 kB | 1/45 | 2 |
| `/grupos/demo-grp-flat` | 9 ms | 74 ms | 74 ms | 262 ms | 0.000 | 0.5 (25 ms) | 316.6 kB | 60.9 kB | 394.0 kB | 1/51 | 2 |
| `/ajustes` | 4 ms | 30 ms | 84 ms | 266 ms | 0.000 | 0 (0 ms) | 307.4 kB | 60.9 kB | 383.5 kB | 1/42 | 2 |

Los bytes usan `encodedBodySize`, así que no dependen de la caché. Los contadores de IndexedDB son aproximados: cuentan aperturas y transacciones, no consultas individuales.
