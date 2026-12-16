import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');

test('Capacitor config enables native HTTP/cookies and keeps cleartext opt-in', () => {
  const config = read('capacitor.config.ts');
  assert.match(config, /CapacitorHttp\s*:\s*\{\s*enabled:\s*true/s);
  assert.match(config, /CapacitorCookies\s*:\s*\{\s*enabled:\s*true/s);
  assert.match(config, /cleartext:\s*localDevelopment/);
  assert.doesNotMatch(config, /cleartext:\s*true/);
  assert.match(config, /CAPACITOR_LIVE_RELOAD_URL/);
  assert.match(config, /androidScheme:\s*'https'/);
  assert.match(config, /limitsNavigationsToAppBoundDomains:\s*true/);
  assert.match(config, /insetsHandling:\s*'native'/);
  assert.match(config, /resize:\s*KeyboardResize\.Native/);
});

test('iOS project declares privacy, safe domains, photo purpose and export compliance', () => {
  const plist = read('ios/App/App/Info.plist');
  assert.match(plist, /ITSAppUsesNonExemptEncryption[\s\S]*?<false\/>/);
  assert.match(plist, /NSPhotoLibraryUsageDescription/);
  assert.match(plist, /WKAppBoundDomains[\s\S]*?<string>localhost<\/string>[\s\S]*?<string>tregtari360\.ergys\.dev<\/string>/);
  assert.doesNotMatch(plist, /<string>armv7<\/string>/);
  const privacy = read('ios/App/App/PrivacyInfo.xcprivacy');
  assert.match(privacy, /NSPrivacyTracking[\s\S]*?<false\/>/);
  assert.match(privacy, /NSPrivacyCollectedDataTypeAddress/);
  assert.match(privacy, /NSPrivacyCollectedDataTypeOtherUserContent/);
  const project = read('ios/App/App.xcodeproj/project.pbxproj');
  assert.match(project, /PrivacyInfo\.xcprivacy in Resources/);
  assert.match(project, /MARKETING_VERSION = 3\.0\.0;/);
});

test('Android project blocks cleartext/backups and requests no unnecessary permissions', () => {
  const manifest = read('android/app/src/main/AndroidManifest.xml');
  assert.match(manifest, /android:allowBackup="false"/);
  assert.match(manifest, /android:usesCleartextTraffic="false"/);
  assert.match(manifest, /android:enableOnBackInvokedCallback="true"/);
  assert.match(manifest, /android.permission.INTERNET/);
  assert.doesNotMatch(manifest, /CAMERA|RECORD_AUDIO|ACCESS_FINE_LOCATION|ACCESS_COARSE_LOCATION|READ_EXTERNAL_STORAGE|WRITE_EXTERNAL_STORAGE/);
  const build = read('android/app/build.gradle');
  const variables = read('android/variables.gradle');
  assert.match(variables, /compileSdkVersion\s*=\s*36/);
  assert.match(variables, /targetSdkVersion\s*=\s*36/);
  assert.match(variables, /androidxCoreVersion\s*=\s*'1\.18\.0'/);
  assert.match(build, /versionName "3\.0\.0"/);
  assert.match(build, /T360_ANDROID_KEYSTORE_PATH/);
});

test('bundled web shell includes safe areas, offline UI and downloadable file bridge', () => {
  const html = read('www/index.html');
  assert.match(html, /viewport-fit=cover/);
  assert.match(html, /id="networkBanner"/);
  assert.match(html, /native-runtime\.bundle\.js/);
  assert.ok(fs.existsSync(path.join(root, 'www/offline.html')));
  const css = read('www/style.css');
  assert.match(css, /safe-area-inset-top/);
  assert.match(css, /safe-area-inset-bottom/);
  assert.match(css, /overscroll-behavior-y:none/);
  assert.match(css, /touch-action:manipulation/);
  assert.match(css, /100dvh/);
});
