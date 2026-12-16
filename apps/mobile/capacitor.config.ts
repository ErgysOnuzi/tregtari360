import type { CapacitorConfig } from '@capacitor/cli';
import { KeyboardResize } from '@capacitor/keyboard';

const liveReloadUrl = (process.env.CAPACITOR_LIVE_RELOAD_URL || '').trim();
const isLocalDevServer = /^http:\/\/(?:localhost|127\.0\.0\.1|10\.0\.2\.2)(?::\d{1,5})?\/?$/.test(liveReloadUrl);
if (liveReloadUrl && !isLocalDevServer) {
  throw new Error('CAPACITOR_LIVE_RELOAD_URL must use http on localhost, 127.0.0.1 or the Android emulator host 10.0.2.2');
}
const localDevelopment = Boolean(liveReloadUrl);
const debugging = process.env.CAPACITOR_DEBUG === '1' && localDevelopment;

const config = {
  appId: 'dev.ergys.tregtari360',
  appName: 'Tregtari360',
  webDir: 'www',
  loggingBehavior: 'none',
  backgroundColor: '#faf9f7',
  zoomEnabled: false,
  server: {
    hostname: 'localhost',
    androidScheme: 'https',
    iosScheme: 'capacitor',
    cleartext: localDevelopment,
    errorPath: 'offline.html',
    ...(localDevelopment ? { url: liveReloadUrl } : {})
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#faf9f7',
    webContentsDebuggingEnabled: debugging
  },
  ios: {
    backgroundColor: '#faf9f7',
    contentInset: 'never',
    scrollEnabled: true,
    preferredContentMode: 'mobile',
    limitsNavigationsToAppBoundDomains: true,
    webContentsDebuggingEnabled: debugging
  },
  plugins: {
    CapacitorHttp: {
      enabled: true
    },
    CapacitorCookies: {
      enabled: true
    },
    SystemBars: {
      insetsHandling: 'native',
      initialViewportFitValueHint: 'cover',
      style: 'LIGHT',
      hidden: false,
      animation: 'NONE'
    },
    Keyboard: {
      resize: KeyboardResize.Native,
      resizeOnFullScreen: true,
      autoBackdropColor: 'auto'
    },
    App: {
      disableBackButtonHandler: false,
      enableEdgeGestureHandler: false
    }
  }
} satisfies CapacitorConfig;

export default config;
