# KAVERI Android APK — Build, Deep Links & Release Signing Guide

The Android mobile shell wraps the **exact same React/Vite editorial storefront** via **Capacitor 7** (`in.kaverijewels.store`) with native status bar (`#3B0A14`), splash screen, camera try-on/receipt permissions, scoped storage permissions, and deep links.

## 1. Prerequisites
- Node.js 22+
- OpenJDK 21 (`java -version`)
- Android SDK (`ANDROID_HOME=/opt/android-sdk`) with Build Tools 34/35 and Platform API 34/35

## 2. Point the APK at Your Production Backend API
Before building a production APK, set your deployed HTTPS API origin in `.env` (or pass it at build time):

```bash
VITE_API_BASE_URL=https://api.kaverijewels.in npm run android:debug
```

## 3. Build Debug APK
```bash
npm run android:debug
# Output: android/app/build/outputs/apk/debug/app-debug.apk
```
Install on a connected device/emulator:
```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

## 4. Release Keystore & Signing
1. Generate a secure release keystore (keep this file backed up & out of git!):
   ```bash
   keytool -genkey -v -keystore android/app/kaveri-release.jks \
     -keyalg RSA -keysize 2048 -validity 10000 -alias kaveri-key
   ```
2. Copy `android/app/key.properties.example` → `android/app/key.properties` and fill in your passwords.
3. Build signed Release APK or Play Store AAB:
   ```bash
   npm run android:release
   # or Play Store bundle:
   bash scripts/build-apk.sh aab
   ```

## 5. Deep Link Testing
```bash
adb shell am start -W -a android.intent.action.VIEW -d "kaveri://product/maharani-kundan-bridal-choker" in.kaverijewels.store
adb shell am start -W -a android.intent.action.VIEW -d "kaveri://orders?track=KVR-2026-1042" in.kaverijewels.store
```

## 6. Permissions Configured
- `INTERNET`: Live bullion rates, catalog, checkout, Razorpay/UPI
- `CAMERA`: Virtual jewellery try-on preview & order receipt scanning
- `READ_MEDIA_IMAGES` (Android 13+) / `READ_EXTERNAL_STORAGE` (maxSdkVersion 32) / `WRITE_EXTERNAL_STORAGE` (maxSdkVersion 28): Saving receipts & uploading try-on selfies
