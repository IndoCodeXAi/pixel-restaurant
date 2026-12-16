package com.pixelrestaurant.restaurant

import com.pixelrestaurant.engine.G

/**
 * Tilemap restoran 20x18 tile (160x144 pixel). Zona: ruang makan, dapur,
 * gudang, kasir, pintu masuk. Area ekspansi terkunci sampai dibeli.
 */
class TileMap {

    companion object {
        const val MW = G.MAP_W  // 20
        const val MH = G.MAP_H  // 18

        const val T_WALL = 0
        const val T_FLOOR = 1
        const val T_KFLOOR = 2
        const val T_DOOR = 3
        const val T_WINDOW = 4
    }

    val tiles = IntArray(MW * MH)
    val occ = arrayOfNulls<Furniture>(MW * MH)
    var expanded = false
    val doorX = 2
    val doorY = MH - 1 // pintu di dinding bawah

    fun idx(x: Int, y: Int): Int = y * MW + x

    fun inBounds(x: Int, y: Int): Boolean = x in 0 until MW && y in 0 until MH

    fun tileAt(x: Int, y: Int): Int = tiles[idx(x, y)]

    fun walkable(x: Int, y: Int): Boolean {
        if (!inBounds(x, y)) return false
        val t = tiles[idx(x, y)]
        if (t == T_WALL || t == T_WINDOW) return false
        val f = occ[idx(x, y)]
        if (f != null && f.solid) return false
        return true
    }

    fun furnitureAt(x: Int, y: Int): Furniture? = occ[idx(x, y)]

    fun buildDefault() {
        java.util.Arrays.fill(tiles, T_FLOOR)
        occ.fill(null)
        // dinding keliling
        for (x in 0 until MW) { tiles[idx(x, 0)] = T_WALL; tiles[idx(x, MH - 1)] = T_WALL }
        for (y in 0 until MH) { tiles[idx(0, y)] = T_WALL; tiles[idx(MW - 1, y)] = T_WALL }
        // pintu masuk
        tiles[idx(doorX, doorY)] = T_DOOR
        // jendela dekoratif di dinding atas
        for (x in 5..8) tiles[idx(x, 0)] = T_WINDOW
        for (x in 11..12) tiles[idx(x, 0)] = T_WINDOW

        // DAPUR (kanan atas): lantai dapur + pemisah
        for (y in 2..8) for (x in 14..18) tiles[idx(x, y)] = T_KFLOOR
        for (y in 2..8) tiles[idx(13, y)] = T_WALL
        tiles[idx(13, 5)] = T_DOOR // pintu ke dapur

        // GUDANG (kanan bawah)
        for (y in 11..16) for (x in 14..18) tiles[idx(x, y)] = T_KFLOOR
        for (y in 11..16) tiles[idx(13, y)] = T_WALL
        tiles[idx(13, 13)] = T_DOOR // pintu ke gudang

        // AREA EKSPANSI (tengah kanan): terkunci sampai dibeli
        for (y in 9..10) for (x in 13..18) tiles[idx(x, y)] = T_WALL
        expanded = false
    }

    /** Beli ekspansi: buka area restoran baru di tengah kanan */
    fun expandRoom() {
        for (y in 9..10) for (x in 13..18) tiles[idx(x, y)] = T_FLOOR
        tiles[idx(13, 9)] = T_FLOOR
        tiles[idx(13, 10)] = T_FLOOR
        expanded = true
    }

    fun place(f: Furniture): Boolean {
        for (y in f.ty until f.ty + f.h) for (x in f.tx until f.tx + f.w) {
            if (!inBounds(x, y)) return false
            val t = tiles[idx(x, y)]
            if (t == T_WALL || t == T_WINDOW || t == T_DOOR) return false
            if (occ[idx(x, y)] != null) return false
        }
        for (y in f.ty until f.ty + f.h) for (x in f.tx until f.tx + f.w) {
            occ[idx(x, y)] = f
        }
        return true
    }

    fun canPlace(f: Furniture): Boolean {
        for (y in f.ty until f.ty + f.h) for (x in f.tx until f.tx + f.w) {
            if (!inBounds(x, y)) return false
            val t = tiles[idx(x, y)]
            if (t == T_WALL || t == T_WINDOW || t == T_DOOR) return false
            if (occ[idx(x, y)] != null) return false
        }
        return true
    }
}
