package com.pixelrestaurant.engine

import android.graphics.Canvas
import android.graphics.Paint

/**
 * Font pixel 3x5 gaya Game Boy. Setiap glyph = 5 digit oktal (1 digit = 1 baris,
 * 3 bit = 3 kolom, bit kiri = kolom paling kiri). Hanya huruf besar agar autentik.
 */
object PixelFont {
    private val glyphs = mapOf(
        'A' to "25755", 'B' to "65656", 'C' to "34443", 'D' to "65556", 'E' to "74647",
        'F' to "74644", 'G' to "34553", 'H' to "55755", 'I' to "72227", 'J' to "11152",
        'K' to "55655", 'L' to "44447", 'M' to "57755", 'N' to "65555", 'O' to "25552",
        'P' to "65644", 'Q' to "25563", 'R' to "65655", 'S' to "34216", 'T' to "72222",
        'U' to "55557", 'V' to "55552", 'W' to "55775", 'X' to "55255", 'Y' to "55222",
        'Z' to "71247",
        '0' to "75557", '1' to "26227", '2' to "61247", '3' to "71317", '4' to "55711",
        '5' to "74616", '6' to "34652", '7' to "71222", '8' to "75257", '9' to "75716",
        ' ' to "00000",
        '.' to "00002", ',' to "00024", ':' to "02020", '!' to "22202", '?' to "61202",
        '-' to "00700", '+' to "02720", '/' to "11244", '%' to "51245", '\'' to "22000",
        '(' to "24442", ')' to "21112", '<' to "12421", '>' to "42124", '=' to "07770"
    )

    val paint = Paint()

    const val CHAR_W = 4 // 3 pixel + 1 spasi
    const val CHAR_H = 6 // 5 pixel + 1 spasi

    fun width(text: String): Int = text.length * CHAR_W

    fun drawText(c: Canvas, text: String, x: Int, y: Int, color: Int, scale: Int = 1) {
        paint.color = color
        var cx = x
        for (chRaw in text) {
            val ch = if (chRaw.isLowerCase()) chRaw.uppercaseChar() else chRaw
            val g = glyphs[ch]
            if (g == null) {
                cx += CHAR_W * scale
                continue
            }
            for (r in 0..4) {
                val bits = g[r] - '0'
                if (bits == 0) continue
                for (col in 0..2) {
                    if (bits and (4 shr col) != 0) {
                        c.drawRect(
                            (cx + col * scale).toFloat(), (y + r * scale).toFloat(),
                            (cx + (col + 1) * scale).toFloat(), (y + (r + 1) * scale).toFloat(),
                            paint
                        )
                    }
                }
            }
            cx += CHAR_W * scale
        }
    }

    fun drawTextCentered(c: Canvas, text: String, cx: Int, y: Int, color: Int, scale: Int = 1) {
        drawText(c, text, cx - width(text) * scale / 2, y, color, scale)
    }
}
