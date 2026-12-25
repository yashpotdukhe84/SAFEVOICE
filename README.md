# SafeVoice

Voice-assisted personal safety prototype for Android, built with React Native and TypeScript. Designed to help users alert a trusted contact with their location.

> **Development status:** This is a reconstructed prototype. Original missing files were never committed to GitHub. Speech recognition, background operation and SMS delivery require physical-device validation. Do not rely on SafeVoice as your only emergency response.

## Features

- Local profile mode without Firebase; email/password sign-in when Firebase is configured.
- One trusted contact stored locally per profile.
- Opt-in Android foreground microphone monitoring with a persistent notification.
- Exact English emergency phrase: **SafeVoice emergency** (also accepts “Safe Voice emergency”).
- Test mode never sends SMS. Live mode requires explicit confirmation, permissions, a trusted number and an 8-second cancellation window.
- One alert per session; monitoring expires after 15 minutes.
- Fresh GPS/location attempt with timeout, fallback to a message without location.
- Direct SMS submission on Android, reporting device send result (delivery is not confirmed).

## Project layout

| Directory | Purpose |
|---|---|
| `App.tsx` | Firebase/authentication and local profile routing |
| `src/screens` | Safety dashboard and contact input |
| `src/safety` | Input validation |
| `android` | Android project, native speech/location/SMS foreground service |
| `ios` | Recreated iOS project; automatic SMS and monitoring unavailable |
| `scripts` | Tests and Firebase configuration check |
| `docs` | Device acceptance checklist |

## Setup (Windows / Android)

Install Node.js 24, JDK 21, Android Studio, SDK Platform 36, Build Tools 36.0.0 and NDK 27.1.12297006. Set ANDROID_HOME and add platform-tools to PATH. Enable USB debugging on a test Android phone.

```powershell
git clone https://github.com/yashpotdukhe84/SAFEVOICE.git
cd SAFEVOICE
npm ci
npm test
npm run typecheck
npm run android
```

To run Metro separately, use `npm start`.

## Firebase

Create/register Android app `com.safevoice` in your own Firebase project. Download `google-services.json` to `android/app/`. Enable Email/Password Authentication. Run `node scripts/check-firebase.cjs` to validate configuration structure. Then rebuild the app and verify register, sign-in and sign-out on a device. The JSON is intentionally ignored by Git. No real Firebase project was supplied. Cloud Firestore is installed for future synchronization, but contacts remain on-device.

For iOS, register bundle ID `com.safevoice`, add the downloaded GoogleService-Info.plist to the SafeVoice Xcode target (Copy Bundle Resources), then run `bundle install` and `cd ios && bundle exec pod install` on macOS. Open the xcworkspace. Android-only emergency features show an unavailable message on iOS.

## Build APK

```powershell
cd android
.\gradlew.bat assembleRelease
```

APK output: `android/app/build/outputs/apk/release/app-release.apk`. Without custom signing variables, the release-mode build uses the locally generated Android debug key for **QA only**. For production signing set SAFEVOICE_KEYSTORE (absolute path), SAFEVOICE_STORE_PASSWORD, SAFEVOICE_KEY_ALIAS and SAFEVOICE_KEY_PASSWORD privately using your own release keystore. Never commit the keystore or secrets. The GitHub Actions Android QA workflow also builds an ARM64 QA APK if Actions is enabled and runner minutes are available.

## Screenshots & acceptance tests

The following screenshot was captured from a real Android 35 emulator running the compiled release-mode app in local mode.

<img src="docs/screenshots/dashboard.png" alt="SafeVoice safety dashboard on an Android emulator" width="320" />

[Successful emulator launch and screenshot workflow](https://github.com/yashpotdukhe84/SAFEVOICE/actions/runs/51799403901)

[Successful ARM64 QA APK build and downloadable artifact](https://github.com/yashpotdukhe84/SAFEVOICE/actions/runs/51798675823)

Validation completed: three JavaScript contact/permission gate tests, nine native phrase-matching cases, TypeScript checks, Android release-mode APK compilation, and an Android emulator dashboard launch. Real SMS delivery, speech recognition and locked-screen background operation remain pending on physical hardware. See the [device validation checklist](docs/device-validation.md).

## Platform and privacy limits

Voice recognition may use the device speech provider and its network connection. Monitoring must be armed while the app is visible; Android may interrupt recognition, particularly when screen locked or battery restricted. SMS requires an active SIM and appropriate permissions. Google Play restricts SMS permissions; distribution requires a policy review. Background monitoring is not guaranteed, and direct SMS cannot confirm the recipient received the message. Test only with a consenting contact and never use emergency-service numbers for testing.
