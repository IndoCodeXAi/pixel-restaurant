package com.pixelrestaurant

import android.app.Activity
import android.os.Bundle
import android.view.View
import android.view.WindowManager

/** Activity utama: fullscreen landscape, layar tetap menyala */
class MainActivity : Activity() {

    private var view: com.pixelrestaurant.game.GameView? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        hideSystemUi()
        view = com.pixelrestaurant.game.GameView(this)
        setContentView(view)
    }

    override fun onResume() {
        super.onResume()
        hideSystemUi()
        view?.resume()
    }

    override fun onPause() {
        super.onPause()
        view?.pause()
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) hideSystemUi()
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
