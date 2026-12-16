package com.pixelrestaurant

import android.annotation.SuppressLint
import android.app.Activity
import android.os.Bundle
import android.view.View
import android.view.WindowManager
import android.webkit.WebSettings
import android.webkit.WebView

/**
 * Pixel Restaurant 2.0 - Phaser Edition.
 * WebView wrapper: Phaser + Howler + seluruh game dibundel di assets/www,
 * 100% offline (tanpa CDN), save di localStorage.
 */
class MainActivity : Activity() {

    private lateinit var webView: WebView

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)

        webView = WebView(this)
        webView.setBackgroundColor(0xFF0F380F.toInt())
        webView.systemUiVisibility = (View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                or View.SYSTEM_UI_FLAG_FULLSCREEN)
        setContentView(webView)

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = true
            cacheMode = WebSettings.LOAD_NO_CACHE
            mediaPlaybackRequiresUserGesture = false
            useWideViewPort = true
            loadWithOverviewMode = true
            textZoom = 100
        }
        webView.loadUrl("file:///android_asset/www/index.html")
    }

    override fun onBackPressed() {
        webView.evaluateJavascript("if(window.onAndroidBack)window.onAndroidBack();", null)
    }

    override fun onPause() {
        super.onPause()
        webView.evaluateJavascript("if(window.onAndroidPause)window.onAndroidPause();", null)
    }

    override fun onDestroy() {
        webView.destroy()
        super.onDestroy()
    }
}
