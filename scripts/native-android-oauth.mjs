#!/usr/bin/env node
// Registra en el proyecto Android generado el esquema propio con el que vuelve
// el acceso con Google. `apps/web/android/` no se versiona y se regenera con
// `native:add:android`, así que el retorno por deep link se aplica aquí.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = resolve(root, 'apps/web/android/app/src/main/AndroidManifest.xml');

/** Debe coincidir con NATIVE_AUTH_REDIRECT de apps/web/src/lib/native-auth.ts. */
const SCHEME = 'com.akarifinance.app';
const HOST = 'auth-callback';

if (!existsSync(manifest)) {
  console.error(
    'No existe apps/web/android. Ejecuta antes `npm run native:add:android` y vuelve a lanzar `npm run native:oauth`.',
  );
  process.exit(1);
}

const ACTIVITY = /<activity\b[^>]*android:name="[^"]*\.MainActivity"[^>]*>/;
const original = readFileSync(manifest, 'utf8');
let xml = original;

const initialTag = ACTIVITY.exec(xml)?.[0];
if (!initialTag) {
  console.error(
    'No se encontró la actividad principal en AndroidManifest.xml. Revisa el proyecto generado con `npm run native:add:android`.',
  );
  process.exit(1);
}

if (!/android:launchMode="singleTask"/.test(initialTag)) {
  const withLaunchMode = /android:launchMode="/.test(initialTag)
    ? initialTag.replace(/android:launchMode="[^"]*"/, 'android:launchMode="singleTask"')
    : initialTag.replace(/\s*>$/, ' android:launchMode="singleTask">');
  xml = xml.replace(initialTag, withLaunchMode);
}

if (!xml.includes(`android:scheme="${SCHEME}"`)) {
  const tag = ACTIVITY.exec(xml)?.[0];
  const openTagEnd = tag ? xml.indexOf(tag) + tag.length : -1;
  const closeIndex = openTagEnd === -1 ? -1 : xml.indexOf('</activity>', openTagEnd);
  if (closeIndex === -1) {
    console.error('La actividad principal no está cerrada en AndroidManifest.xml.');
    process.exit(1);
  }

  const intentFilter = `
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="${SCHEME}" android:host="${HOST}" />
            </intent-filter>`;
  xml = `${xml.slice(0, closeIndex)}${intentFilter}\n        ${xml.slice(closeIndex)}`;
}

if (xml === original) {
  console.log(`Esquema ${SCHEME}://${HOST} ya registrado en AndroidManifest.xml.`);
  process.exit(0);
}

writeFileSync(manifest, xml);
console.log(`Registrado ${SCHEME}://${HOST} en la actividad principal de Android.`);
