package com.safevoice

import android.app.*
import android.content.*
import android.content.pm.ServiceInfo
import android.location.*
import android.os.*
import android.speech.*
import android.telephony.SmsManager

class SafetyService : Service(), RecognitionListener {
    companion object {
        @Volatile var active = false
        @Volatile var status = "Disarmed"
        private const val STOP = "com.safevoice.STOP"
        private const val SENT = "com.safevoice.SENT"
        private const val CHANNEL = "safevoice_monitor"
    }
    private val handler = Handler(Looper.getMainLooper())
    private var recognizer: SpeechRecognizer? = null
    private var phone = ""
    private var live = false
    private var alerting = false
    private var finished = false
    private var locationListener: LocationListener? = null
    private var receiver: BroadcastReceiver? = null
    private var failures = 0
    override fun onBind(intent: Intent?) = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == STOP || intent == null) {
            finish("Disarmed"); return START_NOT_STICKY
        }
        phone = intent.getStringExtra("phone") ?: ""
        live = intent.getBooleanExtra("live", false)
        try {
            val manager = requireNotNull(getSystemService(NotificationManager::class.java))
            if (Build.VERSION.SDK_INT >= 26) manager.createNotificationChannel(
                NotificationChannel(CHANNEL, "Safety monitoring", NotificationManager.IMPORTANCE_LOW))
            val stop = PendingIntent.getService(this, 0, Intent(this, SafetyService::class.java).setAction(STOP),
                PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
            val open = PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java),
                PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
            val builder = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(this, CHANNEL) else Notification.Builder(this)
            val notification = builder.setSmallIcon(android.R.drawable.ic_dialog_alert)
                .setContentTitle("SafeVoice • " + if (live) "Live alert session" else "Test session")
                .setContentText("Tap to open SafeVoice. Disarm to stop monitoring.")
                .setContentIntent(open).setOngoing(true)
                .addAction(Notification.Action.Builder(null, "Disarm", stop).build()).build()
            if (Build.VERSION.SDK_INT >= 30) startForeground(41, notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE or ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION)
            else startForeground(41, notification)
            active = true
            handler.postDelayed({ finish("Session expired; reopen to arm again.") }, 15 * 60 * 1000L)
            if (intent.getBooleanExtra("manual", false)) trigger()
            else {
                if (!SpeechRecognizer.isRecognitionAvailable(this)) { finish("Speech recognition unavailable."); return START_NOT_STICKY }
                recognizer = SpeechRecognizer.createSpeechRecognizer(this).also { it.setRecognitionListener(this) }
                listen()
            }
        } catch (e: Exception) { finish("Could not start monitoring: " + e.javaClass.simpleName) }
        return START_NOT_STICKY
    }

    private fun listen() {
        if (finished || alerting) return
        status = if (live) "Live: listening for SafeVoice emergency" else "Test: listening for SafeVoice emergency"
        try {
            recognizer?.startListening(Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE, "en-IN")
                putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, false)
            })
        } catch (e: Exception) { finish("Speech recognition could not start.") }
    }

    override fun onResults(results: Bundle?) {
        failures = 0
        val phrases = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION).orEmpty()
        if (EmergencyPhrase.matches(phrases.firstOrNull())) trigger()
        else handler.postDelayed({ listen() }, 800)
    }
    override fun onError(error: Int) {
        if (finished || alerting) return
        if (error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS || ++failures >= 5) {
            finish("Speech recognition stopped (error $error). Please re-arm.")
        } else {
            status = "Speech recognition restarting"
            handler.postDelayed({ listen() }, 1500)
        }
    }

    private fun trigger() {
        if (finished || alerting) return
        alerting = true
        recognizer?.destroy()
        recognizer = null
        status = "Emergency phrase detected; disarm within 8 seconds to cancel."
        handler.postDelayed({ obtainLocation() }, 8000)
    }

    @Suppress("MissingPermission")
    private fun obtainLocation() {
        if (finished) return
        status = "Getting location"
        val lm = requireNotNull(getSystemService(LocationManager::class.java))
        try {
            val fresh = lm.getProviders(true).mapNotNull { lm.getLastKnownLocation(it) }
                .filter { System.currentTimeMillis() - it.time in 0..120000 }
                .minByOrNull { it.accuracy }
            if (fresh != null) { send(fresh); return }
            val provider = listOf(LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER)
                .firstOrNull { lm.isProviderEnabled(it) }
            if (provider == null) { send(null); return }
            val listener = object : LocationListener {
                override fun onLocationChanged(location: Location) { send(location) }
                override fun onProviderEnabled(provider: String) {}
                override fun onProviderDisabled(provider: String) { send(null) }
                override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {}
            }
            locationListener = listener
            lm.requestLocationUpdates(provider, 0L, 0f, listener, Looper.getMainLooper())
            handler.postDelayed({ if (locationListener != null) send(null) }, 12000)
        } catch (_: Exception) { send(null) }
    }

    private var sending = false
    private fun send(location: Location?) {
        if (finished || sending) return
        sending = true
        clearLocation()
        if (!live) { finish("Test complete; no SMS sent. Location " + if (location == null) "unavailable." else "obtained."); return }
        val message = "SAFEVOICE SOS: I may need help. Please contact me. " +
            (location?.let { "Location: https://maps.google.com/?q=${it.latitude},${it.longitude}" } ?: "Location unavailable.")
        try {
            val sms = if (Build.VERSION.SDK_INT >= 31) requireNotNull(getSystemService(SmsManager::class.java)) else SmsManager.getDefault()
            val parts = sms.divideMessage(message)
            var completed = 0
            var failed = false
            val listener = object : BroadcastReceiver() {
                override fun onReceive(context: Context?, intent: Intent?) {
                    if (intent?.action != SENT) return
                    completed++
                    failed = failed || resultCode != Activity.RESULT_OK
                    if (completed == parts.size) finish(if (failed) "SMS failed or partially sent; check your messaging app." else "SMS submitted by device; delivery unconfirmed.")
                }
            }
            receiver = listener
            if (Build.VERSION.SDK_INT >= 33) registerReceiver(listener, IntentFilter(SENT), Context.RECEIVER_NOT_EXPORTED)
            else registerReceiver(listener, IntentFilter(SENT))
            val sent = ArrayList(parts.indices.map { i ->
                PendingIntent.getBroadcast(this, i, Intent(SENT).setPackage(packageName),
                    PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
            })
            sms.sendMultipartTextMessage(phone, null, parts, sent, null)
            status = "SMS submitted; waiting for device result"
            handler.postDelayed({ finish("SMS result unavailable; delivery unconfirmed.") }, 30000)
        } catch (_: Exception) { finish("SMS could not be submitted.") }
    }
    private fun clearLocation() {
        locationListener?.let { getSystemService(LocationManager::class.java)?.removeUpdates(it) }
        locationListener = null
    }
    private fun finish(message: String) { if (finished) return; finished = true; status = message; active = false; stopSelf() }
    override fun onDestroy() {
        handler.removeCallbacksAndMessages(null)
        recognizer?.destroy()
        clearLocation()
        receiver?.let { unregisterReceiver(it) }
        if (!finished) status = "Disarmed; an already submitted SMS cannot be recalled."
        active = false
        stopForeground(STOP_FOREGROUND_REMOVE)
        super.onDestroy()
    }
    override fun onReadyForSpeech(params: Bundle?) {}
    override fun onBeginningOfSpeech() {}
    override fun onRmsChanged(rmsdB: Float) {}
    override fun onBufferReceived(buffer: ByteArray?) {}
    override fun onEndOfSpeech() {}
    override fun onPartialResults(partialResults: Bundle?) {}
    override fun onEvent(eventType: Int, params: Bundle?) {}
}
