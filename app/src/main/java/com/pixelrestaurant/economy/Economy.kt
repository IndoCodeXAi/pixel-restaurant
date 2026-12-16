package com.pixelrestaurant.economy

import com.pixelrestaurant.engine.G

/** Semua uang, bahan, reputasi, dan level restoran. Transaksi nyata. */
class Economy {
    var money: Long = G.START_MONEY
    var reputation: Float = 20f          // 0..100
    var level: Int = 1
    var xp: Long = 0

    var day = 1
    val inventory = HashMap<String, Int>()
    var storageCap: Int = 60

    // Harga jual per menu yang bisa diatur pemain
    val prices = HashMap<String, Long>()

    // Statistik hari ini
    var dayRevenue: Long = 0
    var dayIngredientCost: Long = 0
    var daySalary: Long = 0
    var dayOpCost: Long = 0
    var dayCustomers: Int = 0
    var dayAngry: Int = 0

    // Statistik total
    var totalRevenue: Long = 0
    var totalDays: Int = 0

    fun reset() {
        money = G.START_MONEY
        reputation = 20f
        level = 1
        xp = 0
        day = 1
        inventory.clear()
        prices.clear()
        storageCap = 60
        dayRevenue = 0; dayIngredientCost = 0; daySalary = 0; dayOpCost = 0
        dayCustomers = 0; dayAngry = 0
        totalRevenue = 0; totalDays = 0
    }

    fun resetDayStats() {
        dayRevenue = 0; dayIngredientCost = 0; daySalary = 0; dayOpCost = 0
        dayCustomers = 0; dayAngry = 0
    }

    fun initPrices() {
        for (r in com.pixelrestaurant.cooking.GameData.recipes) {
            if (!prices.containsKey(r.id)) prices[r.id] = r.basePrice
        }
    }

    fun priceOf(recipeId: String): Long = prices[recipeId] ?: 0L

    fun xpNeeded(lvl: Int): Long = lvl * 80_000L

    fun addXp(v: Long): Int {
        // return jumlah level naik
        xp += v
        var ups = 0
        while (level < 10 && xp >= xpNeeded(level)) {
            xp -= xpNeeded(level)
            level++
            ups++
        }
        if (level >= 10) xp = 0
        return ups
    }

    fun addRep(v: Float) {
        reputation = (reputation + v).coerceIn(0f, 100f)
    }

    fun canAfford(v: Long): Boolean = money >= v

    fun spend(v: Long): Boolean {
        if (money < v) return false
        money -= v
        return true
    }

    fun earn(v: Long) {
        money += v
        dayRevenue += v
        totalRevenue += v
    }

    fun countOf(ingId: String): Int = inventory[ingId] ?: 0

    fun capacity(): Int {
        return storageCap
    }

    fun canStore(add: Int): Boolean {
        val total = inventory.values.sum()
        return total + add <= capacity()
    }

    fun addIngredient(id: String, n: Int, cost: Long): Boolean {
        if (!canStore(n)) return false
        inventory[id] = countOf(id) + n
        dayIngredientCost += cost
        return true
    }

    fun hasIngredients(need: Map<String, Int>): Boolean =
        need.all { countOf(it.key) >= it.value }

    fun consumeIngredients(need: Map<String, Int>): Boolean {
        if (!hasIngredients(need)) return false
        for ((k, v) in need) inventory[k] = countOf(k) - v
        return true
    }

    fun dayProfit(): Long = dayRevenue - daySalary - dayOpCost
}
