package com.pixelrestaurant.engine

import android.graphics.Bitmap

/**
 * Semua sprite digambar prosedural dari data pixel (palet index 0-3) supaya
 * game jalan offline penuh tanpa file gambar. Sprite 8x8 dan 16x16.
 */
object Sprites {

    private fun parse(rows: List<String>): IntArray {
        val h = rows.size
        val w = rows[0].length
        val a = IntArray(w * h)
        for (y in 0 until h) for (x in 0 until w) a[y * w + x] = rows[y][x] - '0'
        return a
    }

    private fun bmp(a: IntArray, w: Int, h: Int): Bitmap {
        val b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        for (y in 0 until h) for (x in 0 until w) {
            b.setPixel(x, y, G.PALETTE[a[y * w + x]])
        }
        return b
    }

    private fun fromRows(rows: List<String>): Bitmap =
        bmp(parse(rows), rows[0].length, rows.size)

    private fun flipped(b: Bitmap): Bitmap {
        val out = Bitmap.createBitmap(b.width, b.height, Bitmap.Config.ARGB_8888)
        for (y in 0 until b.height) for (x in 0 until b.width) {
            out.setPixel(b.width - 1 - x, y, b.getPixel(x, y))
        }
        return out
    }

    private fun genTile(size: Int = 8, f: (Int, Int) -> Int): Bitmap {
        val b = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
        for (y in 0 until size) for (x in 0 until size) b.setPixel(x, y, G.PALETTE[f(x, y)])
        return b
    }

    private fun tileFloor() = genTile { x, y -> if ((x / 4 + y / 4) % 2 == 0) 3 else 2 }
    private fun tileKitchenFloor() = genTile { x, y -> if (x % 4 == 0 || y % 4 == 0) 1 else 2 }
    private fun tileWall() = genTile { x, y ->
        val off = if ((y / 4) % 2 == 0) 0 else 2
        if (y % 4 == 3 || (x + off) % 4 == 3) 2 else 1
    }
    private fun tileRug() = genTile(16) { x, y ->
        if (x == 0 || x == 15 || y == 0 || y == 15) 2
        else if ((x / 2 + y / 2) % 2 == 0) 3 else 2
    }

    // ---- data pixel karakter ----
    private fun charRows(hat0: String, hat1: String, eyeRow: String, shirt: Char,
                         legs: String): List<String> {
        val body = "01" + shirt + shirt + shirt + shirt + "10"
        return listOf(hat0, hat1, "10333301", eyeRow, "01333310", body, body, legs)
    }

    val FLOOR: Bitmap by lazy { tileFloor() }
    val KFLOOR: Bitmap by lazy { tileKitchenFloor() }
    val WALL: Bitmap by lazy { tileWall() }
    val RUG: Bitmap by lazy { tileRug() }

    val DOOR: Bitmap by lazy {
        fromRows(listOf(
            "22222222",
            "20000002",
            "20000002",
            "20000002",
            "20000002",
            "20000002",
            "20000002",
            "22222222"
        ))
    }

    val WINDOW: Bitmap by lazy {
        fromRows(listOf(
            "11111111",
            "11111111",
            "13333331",
            "13333331",
            "13333331",
            "13333331",
            "11111111",
            "11111111"
        ))
    }

    val TABLE: Bitmap by lazy {
        fromRows(listOf(
            "1111111111111111",
            "1333333333333331",
            "1333333333333331",
            "1322222222222231",
            "1333333333333331",
            "1333333333333331",
            "1333333333333331",
            "1333333333333331",
            "1333333333333331",
            "1333333333333331",
            "1333333333333331",
            "1333333333333331",
            "1322222222222231",
            "1333333333333331",
            "1111111111111111",
            "1000000000000001"
        ))
    }

    val STOVE: Bitmap by lazy {
        fromRows(listOf(
            "1111111111111111",
            "1222222222222221",
            "1200002222000021",
            "1203302222033021",
            "1200002222000021",
            "1222222222222221",
            "1111111111111111",
            "1222222222222221",
            "1222222222222221",
            "1222222222222221",
            "1222222222222221",
            "1222222222222221",
            "1222222222222221",
            "1233333333333321",
            "1222222222222221",
            "1111111111111111"
        ))
    }

    val COUNTER: Bitmap by lazy {
        fromRows(listOf(
            "1111111111111111",
            "1333333333333331",
            "1333333333333331",
            "1333333333333331",
            "1333333333333331",
            "1333333333333331",
            "1111111111111111",
            "1222222222222221",
            "1222222222222221",
            "1222222222222221",
            "1222222222222221",
            "1222222222222221",
            "1222222222222221",
            "1222222222222221",
            "1222222222222221",
            "1000000000000001"
        ))
    }

    val CASHIER: Bitmap by lazy {
        fromRows(listOf(
            "1111111111111111",
            "1222222222222221",
            "1200002222222221",
            "1203302222222221",
            "1200002222222221",
            "1222222222222221",
            "1111111111111111",
            "1333333333333331",
            "1333333333333331",
            "1333333333333331",
            "1333333333333331",
            "1333333333333331",
            "1333333333333331",
            "1333333333333331",
            "1333333333333331",
            "1000000000000001"
        ))
    }

    val RAK: Bitmap by lazy {
        fromRows(listOf(
            "1111111111111111",
            "1222222222222221",
            "1211211211211221",
            "1211211211211221",
            "1222222222222221",
            "1111111111111111",
            "1222222222222221",
            "1211211211211221",
            "1211211211211221",
            "1222222222222221",
            "1111111111111111",
            "1222222222222221",
            "1211211211211221",
            "1211211211211221",
            "1222222222222221",
            "1111111111111111"
        ))
    }

    val CHAIR: Bitmap by lazy {
        fromRows(listOf(
            "11111111",
            "10000001",
            "12222221",
            "12222221",
            "12222221",
            "12222221",
            "12222221",
            "11111111"
        ))
    }

    val PLANT: Bitmap by lazy {
        fromRows(listOf(
            "00111100",
            "01222210",
            "11222211",
            "01222210",
            "00122100",
            "00111100",
            "00111100",
            "01111110"
        ))
    }

    // Pemain: [turunA, turunB, atasA, atasB, sampingA, sampingB]
    val PLAYER: List<Bitmap> by lazy {
        val legsA = "01011010"
        val legsB = "00111100"
        listOf(
            fromRows(charRows("00111100", "01111110", "10303001", '2', legsA)),
            fromRows(charRows("00111100", "01111110", "10303001", '2', legsB)),
            fromRows(charRows("00111100", "01111110", "10333301", '2', legsA)),
            fromRows(charRows("00111100", "01111110", "10333301", '2', legsB)),
            fromRows(charRows("00111100", "01111110", "10300310", '2', legsA)),
            fromRows(charRows("00111100", "01111110", "10300310", '2', legsB))
        )
    }

    val PLAYER_FLIP: List<Bitmap> by lazy { PLAYER.map { flipped(it) } }

    // Pelanggan: 3 varian, masing-masing [turunA, turunB, sampingA, sampingB]
    val CUSTOMERS: List<List<Bitmap>> by lazy {
        val v = ArrayList<List<Bitmap>>()
        // v0: topi bulat, baju gelap
        v.add(listOf(
            fromRows(charRows("03333330", "03333330", "10303001", '1', "01011010")),
            fromRows(charRows("03333330", "03333330", "10303001", '1', "00111100")),
            fromRows(charRows("03333330", "03333330", "10300310", '1', "01011010")),
            fromRows(charRows("03333330", "03333330", "10300310", '1', "00111100"))
        ))
        // v1: rambut, baju muda
        v.add(listOf(
            fromRows(charRows("00111100", "01111110", "10303001", '2', "01011010")),
            fromRows(charRows("00111100", "01111110", "10303001", '2', "00111100")),
            fromRows(charRows("00111100", "01111110", "10300310", '2', "01011010")),
            fromRows(charRows("00111100", "01111110", "10300310", '2', "00111100"))
        ))
        // v2: wanita berambut panjang, rok
        val wA = charRows("00111100", "01333310", "10303001", '2', "01222210")
        val wB = charRows("00111100", "01333310", "10303001", '2', "01222210")
        val wSA = charRows("00111100", "01333310", "10300310", '2', "01222210")
        val wSB = charRows("00111100", "01333310", "10300310", '2', "01222210")
        v.add(listOf(fromRows(wA), fromRows(wB), fromRows(wSA), fromRows(wSB)))
        v
    }

    // Karyawan
    val CHEF: List<Bitmap> by lazy {
        listOf(
            fromRows(charRows("03333330", "03333330", "10303001", '3', "01011010")),
            fromRows(charRows("03333330", "03333330", "10303001", '3', "00111100"))
        )
    }
    val WAITER: List<Bitmap> by lazy {
        listOf(
            fromRows(charRows("00111100", "01333310", "10303001", '3', "01011010")),
            fromRows(charRows("00111100", "01333310", "10303001", '3', "00111100"))
        )
    }
    val KASIR: List<Bitmap> by lazy {
        listOf(
            fromRows(charRows("01111110", "01111110", "10303001", '2', "01011010")),
            fromRows(charRows("01111110", "01111110", "10303001", '2', "00111100"))
        )
    }

    // Ikon makanan per resep
    val FOOD: Map<String, Bitmap> by lazy {
        mapOf(
            "nasi_goreng" to fromRows(listOf(
                "00000000", "00122100", "01222210", "13212231",
                "01111110", "13333331", "13333331", "01111110")),
            "mie_goreng" to fromRows(listOf(
                "00000000", "00122100", "01211210", "13212131",
                "01111110", "13333331", "13333331", "01111110")),
            "ayam_goreng" to fromRows(listOf(
                "00000000", "00111100", "01111100", "13111130",
                "01111110", "13333331", "13333331", "01111110")),
            "telur_dadar" to fromRows(listOf(
                "00000000", "00111100", "01333100", "13331110",
                "01111110", "13333331", "13333331", "01111110")),
            "es_teh" to fromRows(listOf(
                "00001000", "01111110", "12222221", "12222221",
                "12222221", "12222221", "01111110", "00000000")),
            "kopi" to fromRows(listOf(
                "00000000", "00000000", "01111100", "13333301",
                "13333301", "01111100", "00111100", "00000000"))
        )
    }
}
