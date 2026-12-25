# Physical Android device acceptance checklist

Status: **pending**. No physical Android handset or Firebase project was available during reconstruction.

- [ ] Install QA APK and cold-launch without Firebase.
- [ ] Configure Firebase, register, sign in, sign out; test incorrect credentials.
- [ ] Reject microphone, location, notification or SMS permission; app must explain failure.
- [ ] Enter malformed and valid trusted contact numbers.
- [ ] Test mode: say normal phrases; verify no trigger. Say "SafeVoice emergency"; verify one alert and no SMS.
- [ ] Manual test: verify no SMS, cancel within 8 seconds.
- [ ] With informed recipient and a test SIM, enable live manual alert; verify device sent state and recipient delivery separately.
- [ ] Live voice: repeat with distinct consenting test contact; confirm one SMS and fresh location.
- [ ] Turn off location; check location-unavailable fallback.
- [ ] Test screen lock, background app, notification Disarm, battery saver, loss of network, SIM absent, and session timeout.
- [ ] Check no restart after force-stop or reboot.
- [ ] Capture dashboard, permission dialog, monitoring notification and test result screenshots (hide phone numbers and location).
- [ ] Verify release signing certificate and test signed APK installation before distribution.

Record handset model, Android version, build SHA, result and timestamp for every case.
