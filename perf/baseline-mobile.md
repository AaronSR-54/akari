# Línea base de rendimiento

Generado: 2026-12-02T17:30:19.490Z
Commit: `4561514`
Viewport: 390x844 · CPU: 4× · Reloj: 2026-11-29T12:00:00
Plataforma: darwin-arm64 · Node: v26.4.0

| Ruta | TTFB | DCL | Load | LCP | CLS | Tareas largas | JS | CSS | Total | IDB (open/tx) | Muestras |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `/` | 2 ms | 23 ms | 69 ms | 226 ms | 0.000 | 0 (0 ms) | 353.0 kB | 60.3 kB | 431.6 kB | 1/50 | 2 |
| `/cuentas/demo-acc-day` | 8 ms | 58 ms | 67 ms | 324 ms | 0.000 | 0 (0 ms) | 354.3 kB | 60.3 kB | 432.2 kB | 1/44 | 2 |
| `/movimientos` | 2 ms | 24 ms | 82 ms | 262 ms | 0.000 | 0 (0 ms) | 347.9 kB | 60.3 kB | 424.5 kB | 1/38 | 2 |
| `/movimientos/demo-mov-dinner` | 8 ms | 66 ms | 66 ms | 210 ms | 0.000 | 0 (0 ms) | 353.9 kB | 60.3 kB | 431.8 kB | 1/43 | 2 |
| `/pagos` | 3 ms | 58 ms | 102 ms | 462 ms | 0.000 | 2 (265 ms) | 347.9 kB | 60.3 kB | 425.6 kB | 1/39 | 2 |
| `/cuotas/demo-plan-trip` | 7 ms | 73 ms | 73 ms | 236 ms | 0.000 | 0 (0 ms) | 351.5 kB | 60.3 kB | 429.4 kB | 1/36 | 2 |
| `/recurrentes/demo-rec-netflix` | 24 ms | 91 ms | 92 ms | 290 ms | 0.000 | 0 (0 ms) | 352.5 kB | 60.3 kB | 430.3 kB | 1/37 | 2 |
| `/grupos/demo-grp-flat` | 9 ms | 74 ms | 74 ms | 324 ms | 0.000 | 0 (0 ms) | 357.0 kB | 60.3 kB | 434.8 kB | 1/43 | 2 |
| `/preguntas` | 2 ms | 24 ms | 69 ms | 220 ms | 0.000 | 0 (0 ms) | 353.0 kB | 60.3 kB | 429.5 kB | 1/36 | 2 |
| `/ajustes` | 2 ms | 21 ms | 61 ms | 198 ms | 0.000 | 0 (0 ms) | 347.9 kB | 60.3 kB | 424.5 kB | 1/34 | 2 |

Los bytes usan `encodedBodySize`, así que no dependen de la caché. Los contadores de IndexedDB son aproximados: cuentan aperturas y transacciones, no consultas individuales.
