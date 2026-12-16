# Tregtari360 native applications

The web application, Capacitor mobile applications and Electron desktop client use the same Node/PostgreSQL backend at `https://tregtari360.ergys.dev`. Native packages bundle only the compiled web UI and official client plugins. No server source, database, `.env`, passwords or signing credentials are bundled.

## Requirements

- Node.js 24 LTS and Git.
- Android Studio with API 36 and JDK 21. The project compiles and targets API 36, matching the stable Google Play requirement. AndroidX Core is pinned to 1.18.0 because 1.19+ requires the Android 17 preview SDK (API 37), which is not yet a stable store target.
- A Mac with current Xcode and command-line tools for iOS archives.
- Apple Developer Program and Google Play Console accounts for store distribution.

## Installed mobile dependencies

The versions are pinned exactly in [apps/mobile/package.json](mobile/package.json):

```sh
npm install --save-exact @capacitor/core@9.2.0 @capacitor/android@9.2.0 @capacitor/ios@9.2.0 @capacitor/app@9.0.2 @capacitor/browser@9.0.2 @capacitor/keyboard@9.0.0 @capacitor/filesystem@9.0.0 @capacitor/share@9.0.2 @capacitor/network@9.0.2
npm install --save-dev --save-exact @capacitor/cli@9.2.0 typescript@5.9.3 esbuild@0.28.2
```

Capacitor 9 includes `CapacitorHttp`, `CapacitorCookies` and modern `SystemBars` in `@capacitor/core`; a separate status-bar plugin is intentionally unnecessary. `SystemBars` handles Android 15+ edge-to-edge insets, while CSS applies `env(safe-area-inset-*)` to the header, navigation, dialogs, toast and footer.

## Mobile architecture

- `capacitor.config.ts` keeps production cleartext disabled. `CAPACITOR_LIVE_RELOAD_URL` accepts only explicit local HTTP hosts (`localhost`, `127.0.0.1` or Android emulator host `10.0.2.2`).
- `CapacitorHttp` performs JSON API requests over HTTPS without WebView CORS failures. `CapacitorCookies` shares the native cookie store so the server's HttpOnly session cookie persists on Android and iOS. iOS `WKAppBoundDomains` contains `localhost` and `tregtari360.ergys.dev`.
- External HTTPS links open in `@capacitor/browser` (Safari View Controller or Chrome Custom Tabs). The app has no third-party OAuth login yet; custom-scheme callbacks are registered for a future OAuth flow, and an `appUrlOpen` listener emits `t360-app-url-open` so a flow can be completed in the system browser without using the main WebView.
- Android hardware and predictive back are handled with `App.addListener('backButton', ...)`: dialogs close first, non-root routes move back in history, and root minimizes the app.
- `@capacitor/keyboard` uses native resize mode. The WebView hides the bottom navigation while typing and scrolls the focused field into view.
- JSON, CSV and reconciliation exports are written to cache using `@capacitor/filesystem` and presented through `@capacitor/share`. Sharing listings also uses the native share sheet. Browser downloads remain the web fallback.
- Selected photos are decoded and resized to at most 1600 px before JPEG encoding, allowing modern phone photos and HEIC/HEIF selection to meet the server's 1 MiB JPEG/PNG/WebP limit.
- Local assets plus `server.errorPath=offline.html` prevent raw WebView network error pages. `@capacitor/network` and browser online/offline events display an offline banner, while API failures show a clean retryable message.
- The source Android manifest requests only `INTERNET`; the official Network plugin merges the normal `ACCESS_NETWORK_STATE` permission used to detect connectivity. Cleartext and Android backup are disabled. There is no camera, microphone, location, storage or push-notification permission because the current app does not use those capabilities. iOS declares a photo-library purpose for user-selected listing photos; CSV import uses the system document picker.

## Mobile build and sync

The generated `android/` and `ios/` projects are committed so manifest, privacy and signing configuration is reviewable. `www/` and copied native web assets remain ignored.

```sh
cd apps/mobile
npm ci
npm run check
npm run android:sync
npm run ios:sync
```

Optional UI live reload during development:

```sh
CAPACITOR_LIVE_RELOAD_URL=http://10.0.2.2:3000 npm run android:sync
```

Production builds do not set that variable and always bundle the reviewed `www/` output with HTTPS requests to `https://tregtari360.ergys.dev`.

## Android

```sh
cd apps/mobile
npm ci
npm run android:sync
cd android
./gradlew assembleDebug
./gradlew bundleRelease
```

Debug APK output is under `android/app/build/outputs/apk/debug/`; the Play Store bundle is under `android/app/build/outputs/bundle/release/`. A signed release bundle requires a private upload keystore. Provide it through ignored `android/keystore.properties` (copy `android/keystore.properties.example`) or CI secrets using the same four `T360_ANDROID_*` names. Never commit the keystore or passwords. Increment `versionCode` for every Play Console upload.

## iOS

```sh
cd apps/mobile
npm ci
npm run ios:sync
npm run ios:open
```

In Xcode select the `App` scheme, set the Apple team and signing profile, choose a physical device for debug or `Any iOS Device (arm64)` for an archive, verify a clean Release build, then use Product > Archive and Xcode Organizer to validate and upload to App Store Connect. Increment `CURRENT_PROJECT_VERSION` for every upload. The project includes `PrivacyInfo.xcprivacy`, export-compliance configuration and branded icons/splash screens.

## Desktop

From `apps/desktop`, run `npm install`, `npm run check`, `npm start`, and `npm run build:win` or the matching platform script. The desktop app is a constrained website window with blocked permissions, blocked popups and a same-origin download policy. Windows code signing and macOS notarization are not configured because certificates were not supplied.

## Store publication blockers that require owner decisions

- **Legal pages:** App Store Connect requires a public privacy-policy URL. Google Play requires privacy-policy and data-deletion URLs. Approved operator identity, contact, retention and terms/privacy text are still required; do not publish the unapproved templates under `deploy/`.
- **Account deletion:** both stores require in-app account deletion for apps with account creation, plus a web deletion URL for Google Play. This must be implemented and tested before submission.
- **Paid promotions and subscriptions:** App Store and Google Play require their billing systems for digital in-app features, including paid listing promotion. The native UI therefore hides priced plans/promotions and explains that the website is required. Do not re-enable paid digital purchases in mobile until StoreKit and Play Billing receipt validation are implemented.
- **Signing and store metadata:** Apple/Google developer accounts, certificates/profiles, Play upload key, screenshots, descriptions, content ratings, support URL, test accounts and store privacy questionnaires are not created by the repository.
- **Device acceptance:** login/session persistence, photo upload, keyboard, safe areas, back navigation, exports, deep links and offline recovery must be tested on physical Android and iOS devices before release. CI compilation is necessary but does not replace device validation.

## Source checks

`cd apps/mobile && npm run check` type-checks the TypeScript configuration, builds the native asset bundles, and runs transport and native-project regression tests. `npm test` at the repository root runs the marketplace, desktop policy and native transport tests.
