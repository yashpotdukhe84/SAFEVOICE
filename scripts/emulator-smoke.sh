#!/usr/bin/env bash
set -euo pipefail
mkdir -p screenshots
adb install -r android/app/build/outputs/apk/release/app-release.apk
adb shell am start -W -n com.safevoice/.MainActivity
for i in $(seq 1 20); do
  adb shell uiautomator dump /sdcard/safevoice.xml >/dev/null 2>&1 || true
  if adb shell cat /sdcard/safevoice.xml | grep -q 'Your safety session'; then
    adb exec-out screencap -p > screenshots/dashboard.png
    adb shell cat /sdcard/safevoice.xml > screenshots/dashboard.xml
    echo "Dashboard visible in local mode."
    exit 0
  fi
  sleep 2
done
adb logcat -d -s AndroidRuntime ReactNativeJS | tail -100
exit 1
