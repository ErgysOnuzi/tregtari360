# Tregtari360 native applications

The web application, native Android/iOS application and desktop application use one existing Node/PostgreSQL marketplace backend at https://tregtari360.ergys.dev. The desktop framework is Electron, not Express (which is a server framework). No backend rewrite or paid services are required. The desktop client is a constrained website window; the Capacitor client packages the current web UI as local assets and uses native HTTPS for JSON requests. No server files, database, .env, passwords or merchant keys are bundled.

## Requirements
Install Node.js 24 LTS and Git. Install current Android Studio with the SDK and JDK required by Capacitor 9 for Android. For iOS, use a Mac with Xcode 27 or newer and command-line tools. Capacitor core, Android, iOS and CLI use the same pinned version. Native tools are separate from the root npm installation.

## Windows desktop (PowerShell)
From the repository root:
```powershell
git pull --ff-only origin main
cd apps\desktop
npm.cmd install
npm.cmd run check
npm.cmd start
npm.cmd run build:win
```
The Windows build targets unsigned NSIS setup and portable executables in apps/desktop/dist. Test before distributing; Windows may warn about unsigned software. No certificate is purchased and no upload or automatic updater is configured. To test against the local backend, start the root server in another terminal (npm.cmd ci; npm.cmd start), then run npm.cmd run local. Packaged clients always use the fixed HTTPS origin. macOS and Linux build scripts are available for local builds on those operating systems; signing/notarization remain separate.

## Android (PowerShell)
From the repository root:
```powershell
cd apps\mobile
npm.cmd install
npm.cmd run android:add
npm.cmd run android:open
```
The add command generates the Android platform on the first run only. For subsequent source updates use npm.cmd run android:sync. In Android Studio connect a device or emulator, sync Gradle, and use Run or Build > Build APK(s). For a local unsigned debug APK, after platform generation:
```powershell
cd android
.\gradlew.bat assembleDebug
```
Expected path: apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk. A release APK/AAB requires the owner's signing configuration. Never commit the private signing key. The app targets the actual HTTPS server; it does not point to the developer's laptop or bypass TLS.

## iOS (macOS Terminal)
From the repository root:
```sh
cd apps/mobile
npm install
npm run ios:add
npm run ios:open
```
On subsequent updates, use npm run ios:sync. Select a simulator or your own device in Xcode. Set the appropriate signing team when testing on a device. An IPA/archive for distribution requires signing and the applicable Apple distribution requirements.

## Release checklist
- Generate and review the native Android/iOS project files. These are intentionally not committed as unverified generated projects. The package manifests pin direct versions; generate and review per-app package-lock.json with npm install before reproducible release builds.
- Confirm the production HTTPS backend is reachable, including /api/health, and configure bank-transfer-only, database, email and admin security first. Do not open insecure tunnels.
- Verify native login, cookie persistence, logout, password reset and email verification on physical Android and iOS devices. The native transport uses the platform cookie store; existing web cookie and origin checks are not weakened. If native cookie behavior differs by platform, fix the transport before releasing.
- Test registration, listing photo selection, sale/stock/rental/auction flows, bank references and manual confirmations, native navigation, keyboard layout, safe areas, language switching, document printing, CSV/JSON downloads and offline recovery. Email links currently open the website; universal links and Android app links require additional native configuration. Native push notifications and branded launcher/splash resources are not implemented by this initial integration. No offline order or payment processing is enabled.
- Test unsigned desktop installers and their navigation/permissions, session storage, printing, downloads and updates; production Windows code signing and macOS notarization are not configured.
- Store publication is not performed. App Store review requires additional native quality/compliance checks, including marketplace moderation, privacy, and payment policy review (particularly paid digital promotions). Apple Developer Program and Google Play accounts can entail fees. Continue with local development and private testing unless the owner explicitly approves any charges.

## Source checks
Run npm test in the repository root for desktop origin policy and native request transport unit tests along with marketplace tests. These unit tests use a mock native HTTP adapter; they are not a substitute for native builds or real-device checks. The root server's dependency lock and Dockerfile remain unchanged.
