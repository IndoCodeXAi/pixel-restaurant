package com.pixelrestaurant.engine

/**
 * RNG deterministik (mulberry32-style). Seed disimpan di save file agar
 * hasil identik saat game dilanjutkan. Jangan pakai kotlin.random di gameplay.
 */
class Rng(var seed: Long) {

    private fun next(): Int {
        seed += 0x6D2B79F5L
        var t = seed
        t = (t xor (t ushr 15)) * (t or 1L)
        t = t xor (t + (t xor (t ushr 7)) * (t or 61L))
        return (t xor (t ushr 14)).toInt()
    }

    /** Bilangan bulat acak 0..n-1 */
    fun range(n: Int): Int {
        if (n <= 1) return 0
        return ((next().toLong() and 0x7FFFFFFFL) % n.toLong()).toInt()
    }

    /** Acak dalam rentang inklusif [a, b] */
    fun rangeIn(a: Int, b: Int): Int = a + range(b - a + 1)

    /** Peluang true dengan probabilitas p (0..1) */
    fun chance(p: Float): Boolean {
        val v = ((next().toLong() and 0x7FFFFFFFL) % 100000L).toInt()
        return v < (p * 100000f).toInt().coerceAtMost(100000)
    }

    fun pickFloat(): Float = ((next().toLong() and 0x7FFFFFFFL) % 10001L) / 10000f
}
