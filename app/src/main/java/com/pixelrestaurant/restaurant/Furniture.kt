package com.pixelrestaurant.restaurant

/** Jenis furnitur yang bisa dibeli dan ditempatkan di grid */
enum class FurnKind(val id: String, val label: String) {
    TABLE("table", "Meja"),
    CHAIR("chair", "Kursi"),
    STOVE("stove", "Kompor"),
    COUNTER("counter", "Meja Antar"),
    CASHIER("cashier", "Meja Kasir"),
    RAK("rak", "Rak Bahan"),
    PLANT("plant", "Tanaman"),
    RUG("rug", "Karpet");

    companion object {
        fun fromId(id: String): FurnKind? = values().firstOrNull { it.id == id }
    }
}

class FurnitureDef(
    val kind: FurnKind,
    val w: Int,
    val h: Int,
    val price: Long,
    val solid: Boolean,
    val unlockLevel: Int
)

object FurnitureCatalog {
    val defs = LinkedHashMap<String, FurnitureDef>()

    fun defaults() {
        put(FurnKind.TABLE, 2, 2, 60_000L, true, 1)
        put(FurnKind.CHAIR, 1, 1, 15_000L, false, 1)
        put(FurnKind.STOVE, 2, 2, 120_000L, true, 2)
        put(FurnKind.COUNTER, 2, 2, 40_000L, true, 2)
        put(FurnKind.CASHIER, 2, 2, 80_000L, true, 1)
        put(FurnKind.RAK, 2, 2, 50_000L, true, 1)
        put(FurnKind.PLANT, 1, 1, 25_000L, true, 3)
        put(FurnKind.RUG, 2, 2, 20_000L, false, 3)
    }

    private fun put(k: FurnKind, w: Int, h: Int, price: Long, solid: Boolean, lvl: Int) {
        defs[k.id] = FurnitureDef(k, w, h, price, solid, lvl)
    }

    fun byKind(k: FurnKind): FurnitureDef = defs[k.id]!!

    fun countByKind(kind: FurnKind, placed: List<Furniture>): Int =
        placed.count { it.kind == kind }
}

/** Instance furnitur yang sudah berdiri di grid */
class Furniture(
    val kind: FurnKind,
    val tx: Int,
    val ty: Int,
    val w: Int,
    val h: Int,
    val solid: Boolean
) {
    fun covers(x: Int, y: Int): Boolean = x >= tx && x < tx + w && y >= ty && y < ty + h
}
