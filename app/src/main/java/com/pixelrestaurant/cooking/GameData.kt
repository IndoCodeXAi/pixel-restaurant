package com.pixelrestaurant.cooking

import android.content.Context
import org.json.JSONObject

class Ingredient(val id: String, val label: String, val price: Long)

class Recipe(
    val id: String,
    val label: String,
    val unlockLevel: Int,
    val cookTime: Int,          // detik
    val basePrice: Long,
    val cost: Long,             // biaya produksi
    val ingredients: Map<String, Int>
)

/**
 * Data game dimuat dari JSON di assets/data. Bila file tak tersedia,
 * dipakai data bawaan agar game tetap jalan offline penuh.
 */
object GameData {
    val ingredients = ArrayList<Ingredient>()
    val recipes = ArrayList<Recipe>()
    private var loaded = false

    fun ensure(context: Context?) {
        if (loaded) return
        fallback()
        if (context != null) {
            try {
                val s = context.assets.open("data/menu.json").bufferedReader().use { it.readText() }
                parseMenu(JSONObject(s))
            } catch (_: Exception) {
                // pakai fallback
            }
            try {
                val s = context.assets.open("data/furniture.json").bufferedReader().use { it.readText() }
                parseFurniture(JSONObject(s))
            } catch (_: Exception) {
            }
        }
        loaded = true
    }

    private fun parseMenu(root: JSONObject) {
        ingredients.clear()
        val ing = root.getJSONArray("ingredients")
        for (i in 0 until ing.length()) {
            val o = ing.getJSONObject(i)
            ingredients.add(Ingredient(o.getString("id"), o.getString("label"), o.getLong("price")))
        }
        recipes.clear()
        val rc = root.getJSONArray("recipes")
        for (i in 0 until rc.length()) {
            val o = rc.getJSONObject(i)
            val m = HashMap<String, Int>()
            val ims = o.getJSONObject("ingredients")
            val keys = ims.keys()
            while (keys.hasNext()) {
                val k = keys.next()
                m[k] = ims.getInt(k)
            }
            recipes.add(Recipe(
                o.getString("id"), o.getString("label"), o.getInt("unlockLevel"),
                o.getInt("cookTime"), o.getLong("basePrice"), o.getLong("cost"), m
            ))
        }
    }

    private fun parseFurniture(root: JSONObject) {
        val arr = root.getJSONArray("furniture")
        for (i in 0 until arr.length()) {
            val o = arr.getJSONObject(i)
            val kind = com.pixelrestaurant.restaurant.FurnKind.fromId(o.getString("id")) ?: continue
            com.pixelrestaurant.restaurant.FurnitureCatalog.defs[kind.id] =
                com.pixelrestaurant.restaurant.FurnitureDef(
                    kind, o.getInt("w"), o.getInt("h"), o.getLong("price"),
                    o.getBoolean("solid"), o.getInt("unlockLevel")
                )
        }
    }

    private fun fallback() {
        ingredients.clear()
        listOf(
            Triple("beras", "Beras", 800L), Triple("mie", "Mie", 900L),
            Triple("ayam", "Ayam", 3500L), Triple("telur", "Telur", 900L),
            Triple("minyak", "Minyak", 600L), Triple("kecap", "Kecap", 700L),
            Triple("sayur", "Sayur", 800L), Triple("teh", "Teh", 400L),
            Triple("kopi", "Kopi", 1500L), Triple("gula", "Gula", 500L)
        ).forEach { ingredients.add(Ingredient(it.first, it.second, it.third)) }

        recipes.clear()
        fun m(vararg p: Pair<String, Int>) = mapOf(*p)
        recipes.add(Recipe("nasi_goreng", "Nasi Goreng", 1, 12, 8000L, 3000L, m("beras" to 1, "minyak" to 1, "kecap" to 1, "telur" to 1)))
        recipes.add(Recipe("mie_goreng", "Mie Goreng", 2, 10, 7000L, 2500L, m("mie" to 1, "minyak" to 1, "kecap" to 1, "sayur" to 1)))
        recipes.add(Recipe("ayam_goreng", "Ayam Goreng", 4, 16, 13000L, 5000L, m("ayam" to 1, "minyak" to 1, "beras" to 1)))
        recipes.add(Recipe("telur_dadar", "Telur Dadar", 1, 8, 6000L, 2000L, m("telur" to 2, "minyak" to 1)))
        recipes.add(Recipe("es_teh", "Es Teh", 1, 3, 3000L, 900L, m("teh" to 1, "gula" to 1)))
        recipes.add(Recipe("kopi", "Kopi", 3, 4, 4000L, 2000L, m("kopi" to 1, "gula" to 1)))
        com.pixelrestaurant.restaurant.FurnitureCatalog.defaults()
    }

    fun ingredientById(id: String): Ingredient? = ingredients.firstOrNull { it.id == id }
    fun recipeById(id: String): Recipe? = recipes.firstOrNull { it.id == id }
    fun unlockedRecipes(level: Int): List<Recipe> = recipes.filter { it.unlockLevel <= level }
}
