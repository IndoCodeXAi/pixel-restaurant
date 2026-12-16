package com.pixelrestaurant.engine

import java.util.concurrent.ConcurrentLinkedQueue

/** Tombol gaya Game Boy klasik */
enum class Btn { UP, DOWN, LEFT, RIGHT, A, B, START, SELECT }

/** Status input sentuh, thread-safe (ditulis dari UI thread, dibaca dari game thread) */
class Input {
    private val n = Btn.values().size
    val down = BooleanArray(n)
    val pressed = BooleanArray(n) // true hanya 1 frame saat tombol baru ditekan
    private val queue = ConcurrentLinkedQueue<Int>()

    fun press(b: Btn) {
        if (!down[b.ordinal]) {
            down[b.ordinal] = true
            queue.add(b.ordinal)
        }
    }

    fun release(b: Btn) {
        down[b.ordinal] = false
    }

    fun releaseAll() {
        for (i in 0 until n) down[i] = false
    }

    /** Dipanggil di awal frame game: pindahkan event tekan ke pressed */
    fun beginFrame() {
        pressed.fill(false)
        while (true) {
            val b = queue.poll() ?: break
            pressed[b] = true
        }
    }
}
