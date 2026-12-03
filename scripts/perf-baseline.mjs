#!/usr/bin/env node
/**
 * Línea base de rendimiento de Akari.
 *
 * Compila producción en un `distDir` aislado, arranca el servidor, siembra los
 * datos de ejemplo y mide una lista fija de rutas con Playwright + CDP.
 *
 * Uso:
 *   npm run perf:baseline
 *   npm run perf:baseline -- --no-build --keep
 *   npm run perf:baseline -- --mobile
 *   npm run perf:baseline -- --cloud
 */
import { execFileSync, spawn } from 'node:child_process';
import { closeSync, existsSync, mkdirSync, openSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const WEB_DIR = join(ROOT, 'apps/web');
const DIST_DIR = '.next-perf';
const DIST_PATH = join(WEB_DIR, DIST_DIR);
const OUTPUT_DIR = join(ROOT, 'perf');
const CLOCK = '2026-11-29T12:00:00';
const RUNS_PER_ROUTE = 3;
const SETTLE_MS = 600;

const ROUTES = [
  '/',
  '/cuentas/demo-acc-day',
  '/movimientos',
  '/movimientos/demo-mov-dinner',
  '/pagos',
  '/cuotas/demo-plan-trip',
  '/recurrentes/demo-rec-netflix',
  '/grupos/demo-grp-flat',
  '/ajustes',
];

const args = process.argv.slice(2);
const hasFlag = (name) => args.includes(name);
const getOption = (name, fallback) => {
  const index = args.indexOf(name);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};

const noBuild = hasFlag('--no-build');
const keep = hasFlag('--keep');
const mobile = hasFlag('--mobile');
const cloud = hasFlag('--cloud');
const throttle = !hasFlag('--no-throttle');
const port = Number(getOption('--port', process.env.PERF_PORT ?? '3300'));

// La instalación por defecto es local-first: el SDK de Supabase no debe
// contarse salvo que se pida medir una instalación con nube configurada.
const cloudEnv = cloud
  ? {}
  : { NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '' };

if (!Number.isInteger(port) || port <= 0) {
  console.error('El puerto debe ser un entero positivo.');
  process.exit(1);
}

const baseUrl = `http://127.0.0.1:${port}`;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let server;
let browser;
let cleaned = false;

function run(command, commandArgs, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, commandArgs, { cwd: ROOT, stdio: 'inherit', ...options });
    child.on('error', reject);
    child.on('exit', (code, signal) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`${command} ${commandArgs.join(' ')} terminó con ${signal ?? code}`));
      }
    });
  });
}

function gitCommit() {
  try {
    return execFileSync('git', ['rev-parse', '--short', 'HEAD'], {
      cwd: ROOT,
      encoding: 'utf8',
    }).trim();
  } catch {
    return 'desconocido';
  }
}

function startServer() {
  mkdirSync(DIST_PATH, { recursive: true });
  const logPath = join(DIST_PATH, 'perf-server.log');
  const log = openSync(logPath, 'a');
  const child = spawn('npm', ['run', 'start', '-w', '@akari/web', '--', '-p', String(port)], {
    cwd: ROOT,
    env: {
      ...process.env,
      ...cloudEnv,
      NEXT_DIST_DIR: DIST_DIR,
      NEXT_PUBLIC_AKARI_NOW: CLOCK,
    },
    stdio: ['ignore', log, log],
    detached: true,
  });
  closeSync(log);
  return { child, logPath };
}

function stopServer() {
  if (!server?.child?.pid) return;
  try {
    process.kill(-server.child.pid, 'SIGTERM');
  } catch {
    // El proceso ya había terminado.
  }
}

async function cleanup() {
  if (cleaned) return;
  cleaned = true;
  if (browser) await browser.close().catch(() => {});
  stopServer();
  if (!keep && !noBuild) {
    rmSync(DIST_PATH, { recursive: true, force: true });
  }
}

process.on('SIGINT', () => {
  cleanup().finally(() => process.exit(130));
});
process.on('SIGTERM', () => {
  cleanup().finally(() => process.exit(143));
});

async function waitForServer(url, timeoutMs = 120_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // El servidor todavía no escucha.
    }
    await sleep(500);
  }
  throw new Error(
    `El servidor no respondió en ${timeoutMs} ms. Revisa ${join(DIST_PATH, 'perf-server.log')}.`,
  );
}

async function gotoWithFallback(page, url) {
  try {
    await page.goto(url, { waitUntil: 'networkidle', timeout: 12_000 });
  } catch {
    await page.goto(url, { waitUntil: 'load', timeout: 30_000 });
  }
}

/** Se serializa y se ejecuta antes de cualquier script de la app. */
function installPerfHooks() {
  const stats = {
    lcp: 0,
    cls: 0,
    longTasks: [],
    idbOpens: 0,
    idbTransactions: 0,
  };
  Object.defineProperty(window, '__akariPerf', { value: stats, configurable: true });

  const observe = (type, callback) => {
    try {
      const observer = new PerformanceObserver((list) => callback(list.getEntries()));
      observer.observe({ type, buffered: true });
    } catch {
      // El navegador no soporta este tipo de entrada.
    }
  };

  observe('largest-contentful-paint', (entries) => {
    for (const entry of entries) stats.lcp = entry.startTime;
  });
  observe('layout-shift', (entries) => {
    for (const entry of entries) {
      if (!entry.hadRecentInput) stats.cls += entry.value;
    }
  });
  observe('longtask', (entries) => {
    for (const entry of entries) stats.longTasks.push(entry.duration);
  });

  if (typeof IDBFactory !== 'undefined' && typeof IDBDatabase !== 'undefined') {
    const open = IDBFactory.prototype.open;
    IDBFactory.prototype.open = function patchedOpen(...openArgs) {
      stats.idbOpens += 1;
      return open.apply(this, openArgs);
    };

    const transaction = IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction = function patchedTransaction(...transactionArgs) {
      stats.idbTransactions += 1;
      return transaction.apply(this, transactionArgs);
    };
  }
}

/** Se serializa y se ejecuta dentro de la página después de asentarse. */
function collectMetrics() {
  const perf = window.__akariPerf ?? {
    lcp: 0,
    cls: 0,
    longTasks: [],
    idbOpens: 0,
    idbTransactions: 0,
  };
  const navigation = performance.getEntriesByType('navigation')[0];
  const bytes = { js: 0, css: 0, image: 0, other: 0, total: 0 };

  for (const entry of performance.getEntriesByType('resource')) {
    const size = entry.encodedBodySize ?? 0;
    const name = entry.name.split('?')[0];
    if (entry.initiatorType === 'script' || /\.m?js$/.test(name)) {
      bytes.js += size;
    } else if (entry.initiatorType === 'link' || entry.initiatorType === 'css' || /\.css$/.test(name)) {
      bytes.css += size;
    } else if (entry.initiatorType === 'img' || /\.(png|jpe?g|webp|avif|gif|svg)$/.test(name)) {
      bytes.image += size;
    } else {
      bytes.other += size;
    }
    bytes.total += size;
  }

  const documentBytes = navigation?.encodedBodySize ?? 0;
  return {
    ttfb: Math.round(navigation?.responseStart ?? 0),
    dcl: Math.round(navigation?.domContentLoadedEventEnd ?? 0),
    load: Math.round(navigation?.loadEventEnd ?? 0),
    lcp: Math.round(perf.lcp),
    cls: Number(perf.cls.toFixed(4)),
    longTaskCount: perf.longTasks.length,
    longTaskMs: Math.round(perf.longTasks.reduce((total, duration) => total + duration, 0)),
    documentBytes,
    jsBytes: bytes.js,
    cssBytes: bytes.css,
    imageBytes: bytes.image,
    otherBytes: bytes.other,
    totalBytes: bytes.total + documentBytes,
    idbOpens: perf.idbOpens,
    idbTransactions: perf.idbTransactions,
  };
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle];
}

function summarize(route, runs) {
  const samples = runs.length > 1 ? runs.slice(1) : runs;
  const metrics = {};
  for (const [key, value] of Object.entries(samples[0])) {
    if (typeof value === 'number') {
      metrics[key] = Number(median(samples.map((run) => run[key])).toFixed(4));
    }
  }
  return { route, runs, samples: samples.length, metrics };
}

const formatMs = (value) => `${Math.round(value)} ms`;
const formatBytes = (value) => `${(value / 1024).toFixed(1)} kB`;

function renderMarkdown(payload) {
  const rows = payload.routes.map(({ route, metrics, samples }) => {
    const longTasks = `${metrics.longTaskCount} (${formatMs(metrics.longTaskMs)})`;
    return `| \`${route}\` | ${formatMs(metrics.ttfb)} | ${formatMs(metrics.dcl)} | ${formatMs(metrics.load)} | ${formatMs(metrics.lcp)} | ${metrics.cls.toFixed(3)} | ${longTasks} | ${formatBytes(metrics.jsBytes)} | ${formatBytes(metrics.cssBytes)} | ${formatBytes(metrics.totalBytes)} | ${metrics.idbOpens}/${metrics.idbTransactions} | ${samples} |`;
  });

  return [
    '# Línea base de rendimiento',
    '',
    `Generado: ${payload.generatedAt}`,
    `Commit: \`${payload.commit}\``,
    `Viewport: ${payload.viewport} · CPU: ${payload.cpuThrottle}× · Reloj: ${payload.clock}`,
    `Plataforma: ${payload.platform} · Node: ${payload.node}`,
    '',
    '| Ruta | TTFB | DCL | Load | LCP | CLS | Tareas largas | JS | CSS | Total | IDB (open/tx) | Muestras |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
    ...rows,
    '',
    'Los bytes usan `encodedBodySize`, así que no dependen de la caché. Los contadores de IndexedDB son aproximados: cuentan aperturas y transacciones, no consultas individuales.',
    '',
  ].join('\n');
}

try {
  if (!noBuild) {
    console.log('· Compilando producción en .next-perf…');
    await run('npm', ['run', 'build'], {
      env: {
        ...process.env,
        ...cloudEnv,
        NEXT_DIST_DIR: DIST_DIR,
        NEXT_PUBLIC_AKARI_NOW: CLOCK,
      },
    });
  } else if (!existsSync(join(DIST_PATH, 'BUILD_ID'))) {
    throw new Error('No hay build en .next-perf. Ejecuta sin --no-build.');
  }

  console.log(`· Arrancando el servidor en el puerto ${port}…`);
  server = startServer();
  await waitForServer(`${baseUrl}/entrar`);

  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
  });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  if (throttle) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.addInitScript(installPerfHooks);

  console.log('· Sembrando datos de ejemplo…');
  await page.goto(`${baseUrl}/onboarding`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Ver con datos de ejemplo' }).click();
  await page.waitForURL((url) => url.pathname === '/', { timeout: 30_000 });
  await page.locator('[data-hero="balance"]').waitFor({ state: 'visible', timeout: 30_000 });
  await page
    .locator('.akari-loading--fullscreen')
    .waitFor({ state: 'detached', timeout: 30_000 })
    .catch(() => {});

  console.log('· Calentando rutas…');
  for (const route of ROUTES) {
    await gotoWithFallback(page, `${baseUrl}${route}`);
    await page.waitForTimeout(200);
  }

  const results = [];
  for (const route of ROUTES) {
    console.log(`· Midiendo ${route}…`);
    const runs = [];
    for (let index = 0; index < RUNS_PER_ROUTE; index += 1) {
      const startedAt = Date.now();
      await gotoWithFallback(page, `${baseUrl}${route}`);
      await page.waitForTimeout(SETTLE_MS);
      const metrics = await page.evaluate(collectMetrics);
      runs.push({ ...metrics, wallMs: Date.now() - startedAt });
    }
    results.push(summarize(route, runs));
  }

  const payload = {
    generatedAt: new Date().toISOString(),
    commit: gitCommit(),
    node: process.version,
    platform: `${process.platform}-${process.arch}`,
    viewport: mobile ? '390x844' : '1440x900',
    cpuThrottle: throttle ? 4 : 1,
    clock: CLOCK,
    routes: results,
  };

  mkdirSync(OUTPUT_DIR, { recursive: true });
  const suffix = mobile ? 'mobile' : 'desktop';
  writeFileSync(join(OUTPUT_DIR, `baseline-${suffix}.json`), `${JSON.stringify(payload, null, 2)}\n`);
  writeFileSync(join(OUTPUT_DIR, `baseline-${suffix}.md`), renderMarkdown(payload));

  console.log(`· Listo: ${join(OUTPUT_DIR, `baseline-${suffix}.json`)}`);
} catch (error) {
  console.error(`\n✖ ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
} finally {
  await cleanup();
}
