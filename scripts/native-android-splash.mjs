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
const ICON_BACKGROUND = '#F7F2E9';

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

function writeIconBackground() {
  const file = resolve(res, 'values/colors.xml');
  const xml = readFileSync(file, 'utf8');
  if (xml.includes('akari_icon_background')) return;
  writeFileSync(
    file,
    xml.replace(
      '</resources>',
      `    <color name="akari_icon_background">${ICON_BACKGROUND}</color>\n</resources>`,
    ),
  );
}

function patchAdaptiveIcon(name) {
  const file = resolve(res, `mipmap-anydpi-v26/${name}.xml`);
  if (!existsSync(file)) return;
  const xml = readFileSync(file, 'utf8');
  if (xml.includes('@color/akari_icon_background')) return;
  writeFileSync(
    file,
    xml.replace(
      /<background>[\s\S]*?<\/background>/,
      '<background android:drawable="@color/akari_icon_background" />',
    ),
  );
}

function patchStyles() {
  const file = resolve(res, 'values/styles.xml');
  let xml = readFileSync(file, 'utf8');

  const items = `        <item name="windowSplashScreenBackground">@color/akari_splash_background</item>
        <item name="windowSplashScreenAnimatedIcon">@drawable/akari_splash_icon</item>
        <item name="android:windowBackground">@drawable/akari_window_background</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>`;

  // El splash cuadrado de `@capacitor/assets` se estiraba como fondo de vistas.
  // El icono del sistema y el fondo de ventana comparten el wordmark a tamaño de loader.
  xml = xml.replace(
    /(<style name="AppTheme\.NoActionBarLaunch"[^>]*>)([\s\S]*?)(<\/style>)/,
    (_, open, _body, close) => `${open}\n${items}\n    ${close}`,
  );

  writeFileSync(file, xml);
}

function copySplashIcon() {
  const light = resolve(res, 'drawable-xxxhdpi');
  mkdirSync(light, { recursive: true });
  copyFileSync(resolve(assets, 'splash-icon-compact.png'), resolve(light, 'akari_splash_icon.png'));
  const dark = resolve(res, 'drawable-night-xxxhdpi');
  mkdirSync(dark, { recursive: true });
  copyFileSync(
    resolve(assets, 'splash-icon-compact-dark.png'),
    resolve(dark, 'akari_splash_icon.png'),
  );
}

function copySplashLogo() {
  const light = resolve(res, 'drawable-xxxhdpi');
  mkdirSync(light, { recursive: true });
  copyFileSync(resolve(assets, 'splash-logo-compact.png'), resolve(light, 'akari_splash_logo.png'));
  const dark = resolve(res, 'drawable-night-xxxhdpi');
  mkdirSync(dark, { recursive: true });
  copyFileSync(
    resolve(assets, 'splash-logo-compact-dark.png'),
    resolve(dark, 'akari_splash_logo.png'),
  );
}

function writeWindowBackground() {
  const file = resolve(res, 'drawable/akari_window_background.xml');
  writeFileSync(
    file,
    `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:drawable="@color/akari_splash_background" />
    <item>
        <bitmap android:src="@drawable/akari_splash_logo" android:gravity="center" />
    </item>
</layer-list>
`,
  );
}

function patchPostSplashTheme() {
  const file = resolve(res, 'values/styles.xml');
  const xml = readFileSync(file, 'utf8');
  if (xml.includes('akari_window_background')) return;
  writeFileSync(
    file,
    xml.replace(
      /(<style name="AppTheme\.NoActionBar"[\s\S]*?)(<\/style>)/,
      (_, body, close) =>
        `${body.replace(/\s+$/, '')}\n        <item name="android:windowBackground">@drawable/akari_window_background</item>\n    ${close}`,
    ),
  );
}

function patchManifest() {
  const file = resolve(web, 'android/app/src/main/AndroidManifest.xml');
  const xml = readFileSync(file, 'utf8');
  if (!xml.includes('android:roundIcon')) return;
  writeFileSync(
    file,
    xml.replace(/\s*android:roundIcon="@mipmap\/ic_launcher_round"/, ''),
  );
}

// El splash del sistema se retira en el primer frame de la actividad, pero el
// WebView tarda en cargar la página remota: entre medias se veía un hueco
// crema con la barra de estado negra. La librería splashscreen ya está en el
// proyecto, así que la usamos para mantener el wordmark hasta que la web ha
// cargado y el loader puede relevarlo sin cambiar de imagen.
function patchMainActivity() {
  const file = resolve(
    web,
    'android/app/src/main/java/com/akarifinance/app/MainActivity.java',
  );
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(
    file,
    `package com.akarifinance.app;

import android.graphics.Color;
import android.os.Bundle;
import android.os.SystemClock;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private static final long SPLASH_MIN_MS = 350L;
    private static final long SPLASH_TIMEOUT_MS = 3000L;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        SplashScreen splashScreen = SplashScreen.installSplashScreen(this);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        keepSplashUntilWebViewReady(splashScreen);
        makeWebViewTransparent();
        // El icono del sistema y el wordmark del fondo de ventana son el mismo
        // dibujo a la misma escala: retirar el splash sin animación deja un
        // cambio de píxeles idénticos en vez de un fundido con deriva.
        splashScreen.setOnExitAnimationListener(splashScreenView -> splashScreenView.remove());
    }

    /**
     * Mantiene el splash hasta que el WebView ha cargado la página. Sin esto el
     * icono desaparece en el primer frame de la actividad y deja un hueco antes
     * de que la app pinte su propio loader.
     */
    private void keepSplashUntilWebViewReady(SplashScreen splashScreen) {
        final long startedAt = SystemClock.uptimeMillis();
        splashScreen.setKeepOnScreenCondition(() -> {
            long elapsed = SystemClock.uptimeMillis() - startedAt;
            if (elapsed < SPLASH_MIN_MS) return true;
            if (elapsed >= SPLASH_TIMEOUT_MS) return false;
            WebView webView = getBridge() == null ? null : getBridge().getWebView();
            return webView == null || webView.getProgress() < 100;
        });
    }

    /**
     * Deja ver el wordmark de akari_window_background hasta que la web pinta
     * su propio loader. Capacitor pinta el WebView con el color de fondo de la
     * configuración; lo anulamos aquí para que no tape el splash mientras carga.
     */
    private void makeWebViewTransparent() {
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().setBackgroundColor(Color.TRANSPARENT);
        }
    }
}
`,
  );
}

writeColors(resolve(res, 'values'), SPLASH_LIGHT);
writeColors(resolve(res, 'values-night'), SPLASH_DARK);
writeIconBackground();
patchAdaptiveIcon('ic_launcher');
patchAdaptiveIcon('ic_launcher_round');
copySplashIcon();
copySplashLogo();
writeWindowBackground();
patchPostSplashTheme();
patchManifest();
patchStyles();
patchMainActivity();
console.log('Recursos nativos de Android actualizados (icono y splash).');
