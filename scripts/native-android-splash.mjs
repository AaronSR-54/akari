#!/usr/bin/env node
// Genera el icono y el splash nativos de Android a partir de apps/web/assets.
// Capacitor crea `android/` sin versionar, así que este script parchea los
// recursos generados para que el splash de Android 12+ use la marca real.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const web = resolve(root, 'apps/web');
const res = resolve(web, 'android/app/src/main/res');
const assets = resolve(web, 'assets');

if (!existsSync(res)) {
  console.error('No existe apps/web/android. Ejecuta antes `npm run native:add:android`.');
  process.exit(1);
}

const SPLASH_LIGHT = '#F7F2E9';
const SPLASH_DARK = '#14110D';

function writeColors(dir, value) {
  mkdirSync(dir, { recursive: true });
  const file = resolve(dir, 'colors.xml');
  const block = `<color name="akari_splash_background">${value}</color>`;
  const xml = existsSync(file)
    ? readFileSync(file, 'utf8')
    : '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n</resources>\n';
  if (xml.includes('akari_splash_background')) return;
  writeFileSync(file, xml.replace('</resources>', `    ${block}\n</resources>`));
}

function patchStyles() {
  const file = resolve(res, 'values/styles.xml');
  let xml = readFileSync(file, 'utf8');
  if (xml.includes('windowSplashScreenBackground')) return;

  const items = [
    '        <item name="windowSplashScreenBackground">@color/akari_splash_background</item>',
    '        <item name="windowSplashScreenAnimatedIcon">@drawable/akari_splash_icon</item>',
    '        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>',
  ].join('\n');

  xml = xml.replace(
    /(<style name="AppTheme\.NoActionBarLaunch"[^>]*>)([\s\S]*?)(<\/style>)/,
    (_, open, body, close) => `${open}${body.replace(/\s+$/, '')}\n${items}\n    ${close}`,
  );
  writeFileSync(file, xml);
}

function copySplashIcon() {
  const dir = resolve(res, 'drawable-nodpi');
  mkdirSync(dir, { recursive: true });
  copyFileSync(resolve(assets, 'icon-only.png'), resolve(dir, 'akari_splash_icon.png'));
}

writeColors(resolve(res, 'values'), SPLASH_LIGHT);
writeColors(resolve(res, 'values-night'), SPLASH_DARK);
copySplashIcon();
patchStyles();
console.log('Recursos nativos de Android actualizados (icono y splash).');
