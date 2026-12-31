#!/usr/bin/env bash
set -euo pipefail

MODE="${1:-debug}"
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "▶ Building KAVERI Web bundle (Vite)..."
npm run build

echo "▶ Syncing Capacitor Android assets & plugins..."
npx cap sync android

cd android
if [ "$MODE" = "release" ]; then
  echo "▶ Assembling Release APK (requires android/app/key.properties)..."
  ./gradlew assembleRelease
  echo "✓ APK ready at: android/app/build/outputs/apk/release/"
elif [ "$MODE" = "aab" ]; then
  echo "▶ Building Play Store App Bundle (AAB)..."
  ./gradlew bundleRelease
  echo "✓ AAB ready at: android/app/build/outputs/bundle/release/"
else
  echo "▶ Assembling Debug APK..."
  ./gradlew assembleDebug
  echo "✓ APK ready at: android/app/build/outputs/apk/debug/app-debug.apk"
fi
