package com.safevoice

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.*
import com.facebook.react.uimanager.ViewManager

class SafetyPackage : ReactPackage {
    override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> =
        listOf(SafetyModule(context))
    override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*, *>> = emptyList()
}
class SafetyModule(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
    override fun getName() = "SafeVoiceSafety"

    @ReactMethod
    fun start(phone: String, live: Boolean, manual: Boolean, promise: Promise) {
        try {
            require(phone.matches(Regex("^\\+?[0-9]{8,15}$"))) { "Enter a valid trusted contact number." }
            require(context.currentActivity != null) { "Open the app before arming." }
            val required = mutableListOf(Manifest.permission.RECORD_AUDIO, Manifest.permission.ACCESS_FINE_LOCATION)
            if (live) required.add(Manifest.permission.SEND_SMS)
            if (Build.VERSION.SDK_INT >= 33) required.add(Manifest.permission.POST_NOTIFICATIONS)
            require(required.all { context.checkSelfPermission(it) == PackageManager.PERMISSION_GRANTED }) {
                "Required permissions have not been granted."
            }
            require(!SafetyService.active) { "An alert session is already running." }
            val action = Intent(context, SafetyService::class.java)
                .putExtra("phone", phone).putExtra("live", live).putExtra("manual", manual)
            SafetyService.active = true
            SafetyService.status = "Starting session"
            try {
                if (Build.VERSION.SDK_INT >= 26) context.startForegroundService(action)
                else context.startService(action)
            } catch (e: Exception) {
                SafetyService.active = false
                throw e
            }
            promise.resolve(null)
        } catch (e: Exception) { promise.reject("START_FAILED", e.message, e) }
    }

    @ReactMethod
    fun stop(promise: Promise) {
        context.stopService(Intent(context, SafetyService::class.java))
        promise.resolve(null)
    }

    @ReactMethod
    fun status(promise: Promise) {
        promise.resolve(Arguments.createMap().apply {
            putBoolean("active", SafetyService.active)
            putString("message", SafetyService.status)
        })
    }
}
