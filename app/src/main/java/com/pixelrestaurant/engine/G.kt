package com.pixelrestaurant.engine

/**
 * Konstanta global game. Resolusi internal 160x144 seperti Game Boy original,
 * palet 4 tingkat hijau DMG, tanpa warna RGB.
 */
object G {
    const val SCREEN_W = 160
    const val SCREEN_H = 144
    const val TILE = 8
    const val MAP_W = 20
    const val MAP_H = 18

    // Palet Game Boy DMG (4 tingkat monokrom hijau)
    const val C0 = 0xFF0F380F.toInt() // hijau sangat gelap
    const val C1 = 0xFF306230.toInt() // hijau gelap
    const val C2 = 0xFF8BAC0F.toInt() // hijau muda
    const val C3 = 0xFF9BBC0F.toInt() // hijau sangat terang

    val PALETTE = intArrayOf(C0, C1, C2, C3)

    const val LOGIC_FPS = 30
    const val LOGIC_DT = 1f / LOGIC_FPS

    // Jam operasional (menit dalam sehari)
    const val DAY_START_MIN = 8 * 60      // 08:00
    const val CLOSE_MIN = 22 * 60         // 22:00, pelanggan baru berhenti
    const val DAY_END_MIN = 23 * 60       // 23:00, rekap hari

    const val START_MONEY = 150_000L

    /** Format Rupiah: 150000 -> Rp150.000 */
    fun rp(v: Long): String {
        val s = java.lang.Long.toString(v)
        val sb = StringBuilder()
        for (i in s.indices) {
            sb.append(s[i])
            val rem = s.length - 1 - i
            if (rem > 0 && rem % 3 == 0) sb.append('.')
        }
        return "Rp" + sb.toString()
    }

    fun clockText(minOfDay: Int): String {
        val h = minOfDay / 60
        val m = minOfDay % 60
        return (if (h < 10) "0" else "") + h + ":" + (if (m < 10) "0" else "") + m
    }
}
