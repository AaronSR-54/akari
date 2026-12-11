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

function ensureColor(dir, name, value) {
  mkdirSync(dir, { recursive: true });
  const file = resolve(dir, 'colors.xml');
  const xml = existsSync(file)
    ? readFileSync(file, 'utf8')
    : '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n</resources>\n';
  if (xml.includes(`name="${name}"`)) return;
  writeFileSync(
    file,
    xml.replace(
      '</resources>',
      `    <color name="${name}">${value}</color>\n</resources>`,
    ),
  );
}

function writeColors(dir, value) {
  ensureColor(dir, 'akari_splash_background', value);
}

function writeIconBackground() {
  ensureColor(resolve(res, 'values'), 'akari_icon_background', ICON_BACKGROUND);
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

function styleBlock(name, parent, items) {
  const body = items
    .map(([item, value]) => `        <item name="${item}">${value}</item>`)
    .join('\n');
  return `    <style name="${name}" parent="${parent}">\n${body}\n    </style>`;
}

function upsertStyle(xml, name, block) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`[ \\t]*<style name="${escaped}"[^>]*>[\\s\\S]*?</style>`);
  if (pattern.test(xml)) return xml.replace(pattern, block);
  return xml.replace('</resources>', `${block}\n</resources>`);
}

function patchStyles() {
  const file = resolve(res, 'values/styles.xml');
  let xml = readFileSync(file, 'utf8');

  // Tema de arranque por defecto: sigue al sistema mediante values-night.
  xml = upsertStyle(
    xml,
    'AppTheme.NoActionBarLaunch',
    styleBlock('AppTheme.NoActionBarLaunch', 'Theme.SplashScreen', [
      ['windowSplashScreenBackground', '@color/akari_splash_background'],
      ['windowSplashScreenAnimatedIcon', '@drawable/akari_splash_icon'],
      ['android:windowBackground', '@drawable/akari_window_background'],
      ['postSplashScreenTheme', '@style/AppTheme.NoActionBar'],
    ]),
  );

  // Variantes explícitas: la preferencia de tema de la app puede no coincidir
  // con el modo del sistema. La actividad elige una u otra antes de instalar
  // el splash para que el primer frame ya tenga el fondo correcto.
  xml = upsertStyle(
    xml,
    'AppTheme.NoActionBarLaunch.Light',
    styleBlock('AppTheme.NoActionBarLaunch.Light', 'Theme.SplashScreen', [
      ['windowSplashScreenBackground', '@color/akari_splash_background_light'],
      ['windowSplashScreenAnimatedIcon', '@drawable/akari_splash_icon_light'],
      ['android:windowBackground', '@drawable/akari_window_background_light'],
      ['postSplashScreenTheme', '@style/AppTheme.NoActionBar.Light'],
    ]),
  );
  xml = upsertStyle(
    xml,
    'AppTheme.NoActionBarLaunch.Dark',
    styleBlock('AppTheme.NoActionBarLaunch.Dark', 'Theme.SplashScreen', [
      ['windowSplashScreenBackground', '@color/akari_splash_background_dark'],
      ['windowSplashScreenAnimatedIcon', '@drawable/akari_splash_icon_dark'],
      ['android:windowBackground', '@drawable/akari_window_background_dark'],
      ['postSplashScreenTheme', '@style/AppTheme.NoActionBar.Dark'],
    ]),
  );
  xml = upsertStyle(
    xml,
    'AppTheme.NoActionBar.Light',
    styleBlock('AppTheme.NoActionBar.Light', 'AppTheme.NoActionBar', [
      ['android:windowBackground', '@drawable/akari_window_background_light'],
      ['android:windowLightStatusBar', 'true'],
    ]),
  );
  xml = upsertStyle(
    xml,
    'AppTheme.NoActionBar.Dark',
    styleBlock('AppTheme.NoActionBar.Dark', 'AppTheme.NoActionBar', [
      ['android:windowBackground', '@drawable/akari_window_background_dark'],
      ['android:windowLightStatusBar', 'false'],
    ]),
  );

  writeFileSync(file, xml);
}

function copySplashIcon() {
  const light = resolve(res, 'drawable-xxxhdpi');
  mkdirSync(light, { recursive: true });
  copyFileSync(resolve(assets, 'splash-icon-compact.png'), resolve(light, 'akari_splash_icon.png'));
  copyFileSync(
    resolve(assets, 'splash-icon-compact.png'),
    resolve(light, 'akari_splash_icon_light.png'),
  );
  copyFileSync(
    resolve(assets, 'splash-icon-compact-dark.png'),
    resolve(light, 'akari_splash_icon_dark.png'),
  );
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
  copyFileSync(
    resolve(assets, 'splash-logo-compact.png'),
    resolve(light, 'akari_splash_logo_light.png'),
  );
  copyFileSync(
    resolve(assets, 'splash-logo-compact-dark.png'),
    resolve(light, 'akari_splash_logo_dark.png'),
  );
  const dark = resolve(res, 'drawable-night-xxxhdpi');
  mkdirSync(dark, { recursive: true });
  copyFileSync(
    resolve(assets, 'splash-logo-compact-dark.png'),
    resolve(dark, 'akari_splash_logo.png'),
  );
}

function writeWindowBackgroundFile(fileName, colorName, logoName) {
  writeFileSync(
    resolve(res, `drawable/${fileName}`),
    `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:drawable="@color/${colorName}" />
    <item>
        <bitmap android:src="@drawable/${logoName}" android:gravity="center" />
    </item>
</layer-list>
`,
  );
}

function writeWindowBackgrounds() {
  writeWindowBackgroundFile(
    'akari_window_background.xml',
    'akari_splash_background',
    'akari_splash_logo',
  );
  writeWindowBackgroundFile(
    'akari_window_background_light.xml',
    'akari_splash_background_light',
    'akari_splash_logo_light',
  );
  writeWindowBackgroundFile(
    'akari_window_background_dark.xml',
    'akari_splash_background_dark',
    'akari_splash_logo_dark',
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
//
// La app puede fijar tema claro u oscuro al margen del sistema. La web guarda
// esa preferencia en SharedPreferences a través de `AkariNative.setTheme`; al
// arrancar se elige la variante de splash y de windowBackground que coincide
// con ella, y se ajustan los iconos de las barras del sistema. Así no hay un
// frame claro antes de un loader oscuro (ni al contrario).
function patchMainActivity() {
  const file = resolve(
    web,
    'android/app/src/main/java/com/akarifinance/app/MainActivity.java',
  );
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(
    file,
    `package com.akarifinance.app;

import android.app.UiModeManager;
import android.content.res.Configuration;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.window.SplashScreenView;
import androidx.activity.EdgeToEdge;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private static final long SPLASH_MIN_MS = 350L;
    private static final long SPLASH_TIMEOUT_MS = 3000L;
    private static final String THEME_PREFS = "akari_native_theme";
    private static final String THEME_KEY = "preference";

    private boolean darkTheme;
    private boolean splashReady;
    private View splashIconView;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        String preference = readThemePreference();
        darkTheme = resolveDark(preference);
        if ("dark".equals(preference)) {
            setTheme(R.style.AppTheme_NoActionBarLaunch_Dark);
        } else if ("light".equals(preference)) {
            setTheme(R.style.AppTheme_NoActionBarLaunch_Light);
        }
        SplashScreen splashScreen = SplashScreen.installSplashScreen(this);
        // Al abrir desde el buscador del launcher, el teclado sigue visible y
        // redimensiona el WebView: el loader se centra en una altura menor y
        // salta al centro real cuando el teclado se cierra. Durante el arranque
        // la ventana no se redimensiona; se restaura adjustResize al terminar.
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_NOTHING);
        new Handler(Looper.getMainLooper()).postDelayed(this::restoreSoftInputMode, 8000L);
        captureSplashIcon();
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        applySystemBarAppearance();
        keepSplashUntilWebViewReady(splashScreen);
        makeWebViewTransparent();
        exposeThemeBridge();
        // El icono del sistema y el wordmark del fondo de ventana son el mismo
        // dibujo a la misma escala: retirar el splash sin animación deja un
        // cambio de píxeles idénticos en vez de un fundido con deriva.
        splashScreen.setOnExitAnimationListener(splashScreenView -> {
            // La animación de salida del launcher desplaza el icono hacia su
            // posición de origen durante un frame. Se oculta antes de retirar
            // la vista para que ese frame no llegue a dibujarse.
            splashScreenView.getView().setAlpha(0f);
            splashScreenView.remove();
        });
    }

    /** Preferencia de la app: light, dark o system (el valor por defecto). */
    private String readThemePreference() {
        String value = getSharedPreferences(THEME_PREFS, MODE_PRIVATE).getString(THEME_KEY, "system");
        return "light".equals(value) || "dark".equals(value) ? value : "system";
    }

    private boolean resolveDark(String preference) {
        if ("dark".equals(preference)) return true;
        if ("light".equals(preference)) return false;
        int mode = getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK;
        return mode == Configuration.UI_MODE_NIGHT_YES;
    }

    private void applySystemBarAppearance() {
        WindowInsetsControllerCompat controller =
                WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller == null) return;
        controller.setAppearanceLightStatusBars(!darkTheme);
        controller.setAppearanceLightNavigationBars(!darkTheme);
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        getWindow().setNavigationBarColor(Color.TRANSPARENT);
    }

    /** Vuelve al comportamiento normal de los formularios al acabar el arranque. */
    private void restoreSoftInputMode() {
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
    }

    /** La web avisa del tema para que el siguiente arranque ya sea del color correcto. */
    private void exposeThemeBridge() {
        WebView webView = getBridge() == null ? null : getBridge().getWebView();
        if (webView == null) return;
        webView.addJavascriptInterface(new ThemeBridge(), "AkariNative");
    }

    private final class ThemeBridge {
        @JavascriptInterface
        public void setTheme(String value) {
            final String preference =
                    "light".equals(value) || "dark".equals(value) ? value : "system";
            getSharedPreferences(THEME_PREFS, MODE_PRIVATE)
                    .edit()
                    .putString(THEME_KEY, preference)
                    .apply();
            applyApplicationNightMode(preference);
            final boolean dark = resolveDark(preference);
            runOnUiThread(() -> {
                darkTheme = dark;
                applySystemBarAppearance();
            });
        }

        /** La web avisa de que el loader de arranque ya ha terminado. */
        @JavascriptInterface
        public void bootDone() {
            runOnUiThread(MainActivity.this::restoreSoftInputMode);
        }
    }

    /**
     * Android dibuja el splash de arranque antes de ejecutar la actividad, así
     * que un setTheme en onCreate llega tarde. El modo nocturno por aplicación
     * sí se aplica a los recursos del siguiente arranque, incluido el splash:
     * es lo que mantiene alineados el tema de la app y el del sistema cuando no
     * coinciden. En Android anteriores a 12 no existe; allí manda el sistema.
     */
    private void applyApplicationNightMode(String preference) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return;
        UiModeManager manager = getSystemService(UiModeManager.class);
        if (manager == null) return;
        int mode = UiModeManager.MODE_NIGHT_AUTO;
        if ("dark".equals(preference)) mode = UiModeManager.MODE_NIGHT_YES;
        else if ("light".equals(preference)) mode = UiModeManager.MODE_NIGHT_NO;
        manager.setApplicationNightMode(mode);
    }

    /**
     * La animación de salida del sistema mueve el icono del splash hacia
     * arriba durante un frame. Se guarda la vista del icono en cuanto aparece
     * para poder ocultarla justo antes de soltar el splash y que la animación
     * no tenga nada que dibujar.
     */
    private void captureSplashIcon() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return;
        View decor = getWindow().getDecorView();
        if (!(decor instanceof ViewGroup)) return;
        ((ViewGroup) decor).setOnHierarchyChangeListener(new ViewGroup.OnHierarchyChangeListener() {
            @Override
            public void onChildViewAdded(View parent, View child) {
                if (child instanceof SplashScreenView) {
                    splashIconView = ((SplashScreenView) child).getIconView();
                    // La vista se transfiere al proceso justo cuando el splash
                    // se suelta. Si ya estábamos listos, se oculta al aparecer
                    // para que la animación de salida no llegue a dibujarla.
                    if (splashReady) {
                        child.setAlpha(0f);
                        if (splashIconView != null) splashIconView.setAlpha(0f);
                    }
                }
            }

            @Override
            public void onChildViewRemoved(View parent, View child) {}
        });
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
            boolean ready;
            if (elapsed < SPLASH_MIN_MS) {
                ready = false;
            } else if (elapsed >= SPLASH_TIMEOUT_MS) {
                ready = true;
            } else {
                WebView webView = getBridge() == null ? null : getBridge().getWebView();
                ready = webView != null && webView.getProgress() >= 100;
            }
            if (ready) {
                splashReady = true;
                if (splashIconView != null) splashIconView.setAlpha(0f);
            }
            return !ready;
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
ensureColor(resolve(res, 'values'), 'akari_splash_background_light', SPLASH_LIGHT);
ensureColor(resolve(res, 'values'), 'akari_splash_background_dark', SPLASH_DARK);
writeIconBackground();
patchAdaptiveIcon('ic_launcher');
patchAdaptiveIcon('ic_launcher_round');
copySplashIcon();
copySplashLogo();
writeWindowBackgrounds();
patchPostSplashTheme();
patchManifest();
patchStyles();
patchMainActivity();
console.log('Recursos nativos de Android actualizados (icono y splash).');
