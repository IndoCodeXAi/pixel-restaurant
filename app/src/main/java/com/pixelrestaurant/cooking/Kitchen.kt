package com.pixelrestaurant.cooking

import com.pixelrestaurant.restaurant.Furniture

/** Tiket pesanan: dari meja pelanggan sampai makanan diantar */
class Ticket(
    val id: Int,
    val customerId: Int,
    val recipeId: String,
    val table: Furniture
) {
    var state: Int = 0 // 0=menunggu dimasak, 1=sedang dimasak, 2=siap di meja antar, 3=sudah diantar
}

/** Satu kompor: bisa memasak satu pesanan */
class Stove(val furn: Furniture) {
    var ticket: Ticket? = null
    var progress: Float = 0f
    var cookTime: Float = 1f

    val busy: Boolean get() = ticket != null
}

/** Slot di meja antar untuk makanan siap */
class CounterSlot(val counter: Furniture) {
    var ticket: Ticket? = null
    val full: Boolean get() = ticket != null
}
