package com.pixelrestaurant

import android.annotation.SuppressLint
import android.app.Activity
import android.os.Bundle
import android.view.View
import android.view.WindowManager
import android.webkit.WebSettings
import android.webkit.WebView

/** Activity utama: WebView fullscreen yang menjalankan game Phaser (file asset lokal, 100% offline) */
class MainActivity : Activity() {

    private lateinit var webView: WebView

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        hideSystemUi()
        webView = WebView(this)
        setContentView(webView)
        webView.setBackgroundColor(0xFF0F380F.toInt())
        webView.overScrollMode = View.OVER_SCROLL_NEVER
        val s: WebSettings = webView.settings
        s.javaScriptEnabled = true
        s.domStorageEnabled = true          // untuk localStorage save game
        s.allowFileAccess = true            // muat game dari file:///android_asset
        s.mediaPlaybackRequiresUserGesture = false  // BGM chiptune langsung jalan
        webView.loadUrl("file:///android_asset/www/index.html")
    }

    override fun onResume() {
        super.onResume()
        hideSystemUi()
        webView.evaluateJavascript("window.onAndroidPause && window.onAndroidPause(false)", null)
    }

    override fun onPause() {
        super.onPause()
        webView.evaluateJavascript("window.onAndroidPause && window.onAndroidPause(true)", null)
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) hideSystemUi()
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        // Teruskan tombol back ke game (dianggap tombol B)
        webView.evaluateJavascript("window.onAndroidBack && window.onAndroidBack()", null)
    }

    private fun hideSystemUi() {
        @Suppress("DEPRECATION")
        window.decorView.systemUiVisibility = (
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                or View.SYSTEM_UI_FLAG_FULLSCREEN
                or View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
        )
    }
}
