package com.pixelrestaurant.customers

import com.pixelrestaurant.cooking.GameData
import com.pixelrestaurant.engine.Entity
import com.pixelrestaurant.engine.P
import com.pixelrestaurant.game.GameWorld

/** Status pelanggan: siklus datang sampai pulang */
enum class CustState {
    ENTER, NO_TABLE, DECIDE, ORDERING, WAIT_FOOD, EATING, TO_CASHIER, WAIT_PAY, LEAVE, ANGRY_LEAVE
}

/**
 * NPC pelanggan. Punya kesabaran, menu favorit, uang bawaan, waktu makan,
 * dan tingkat kepuasan. Kalau menunggu terlalu lama, dia pergi marah.
 */
class Customer(val id: Int, val variant: Int, spawnX: Int, spawnY: Int) : Entity(spawnX, spawnY) {

    var state = CustState.ENTER
    var table: com.pixelrestaurant.restaurant.Furniture? = null
    var seat = P(spawnX, spawnY)
    var ticket: com.pixelrestaurant.cooking.Ticket? = null
    var pendingRecipe: String? = null
    var favorite: String = "nasi_goreng"
    var moneyCarried: Long = 10000
    var maxPatience: Float = 60f
    var patience: Float = 60f
    var eatTimer: Float = 0f
    var decideTimer: Float = 0f
    var payTimer: Float = 0f
    var lingerTimer: Float = 0f
    var satisfaction: Float = 0.5f

    init { speed = 14f }

    fun update(dt: Float, w: GameWorld) {
        when (state) {
            CustState.ENTER -> {
                if (!moving) {
                    state = CustState.DECIDE
                    decideTimer = 1.5f + w.rng.pickFloat() * 2f
                }
            }
            CustState.NO_TABLE -> {
                lingerTimer -= dt
                if (lingerTimer <= 0f) w.customerLeave(this, false)
            }
            CustState.DECIDE -> {
                decideTimer -= dt
                if (decideTimer <= 0f) pickDish(w)
            }
            CustState.ORDERING -> {
                patience -= dt
                if (patience <= 0f) w.customerAngryLeave(this)
            }
            CustState.WAIT_FOOD -> {
                patience -= dt
                if (patience <= 0f) w.customerAngryLeave(this)
            }
            CustState.EATING -> {
                eatTimer -= dt
                if (eatTimer <= 0f) w.customerGoPay(this)
            }
            CustState.TO_CASHIER -> {
                if (!moving) { state = CustState.WAIT_PAY; payTimer = 5f }
            }
            CustState.WAIT_PAY -> {
                payTimer -= dt
                if (payTimer <= -15f) {
                    // kecewa, pergi tanpa membayar
                    w.customerLeave(this, false)
                    w.econ.addRep(-1f)
                }
            }
            CustState.LEAVE, CustState.ANGRY_LEAVE -> {
                if (!moving) w.removeCustomer(this)
            }
        }
        updateMove(dt)
    }

    private fun pickDish(w: GameWorld) {
        val unlocked = GameData.unlockedRecipes(w.econ.level)
        val fav = GameData.recipeById(favorite)
        var rec: com.pixelrestaurant.cooking.Recipe? = null
        if (fav != null && unlocked.any { it.id == fav.id } && w.econ.priceOf(fav.id) <= moneyCarried) {
            rec = fav
        }
        if (rec == null) {
            val affordable = unlocked.filter { w.econ.priceOf(it.id) <= moneyCarried }
            rec = if (affordable.isNotEmpty()) affordable[w.rng.range(affordable.size)] else null
        }
        if (rec == null) {
            // tidak ada menu yang mampu dibeli
            w.customerLeave(this, false)
            return
        }
        pendingRecipe = rec.id
        state = CustState.ORDERING
        patience = maxPatience
    }
}
