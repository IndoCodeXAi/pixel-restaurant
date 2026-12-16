package com.pixelrestaurant.save

import com.pixelrestaurant.cooking.GameData
import com.pixelrestaurant.employees.Employee
import com.pixelrestaurant.employees.StaffRole
import com.pixelrestaurant.game.GameWorld
import com.pixelrestaurant.restaurant.FurnKind
import com.pixelrestaurant.restaurant.Furniture
import org.json.JSONObject
import java.io.File

/** Save/load progres ke JSON lokal di filesDir. Game tetap offline penuh. */
class SaveManager(private val world: GameWorld) {

    private val file: File get() = File(world.context.filesDir, "save.json")

    fun exists(): Boolean = file.exists()

    fun save(): Boolean {
        return try {
            val o = JSONObject()
            o.put("version", 1)
            o.put("seed", world.rng.seed)
            o.put("money", world.econ.money)
            o.put("reputation", world.econ.reputation.toDouble())
            o.put("level", world.econ.level)
            o.put("xp", world.econ.xp)
            o.put("day", world.econ.day)
            o.put("totalRevenue", world.econ.totalRevenue)
            o.put("totalDays", world.econ.totalDays)
            o.put("minutes", world.minutes.toDouble())
            o.put("kitchenLevel", world.kitchenLevel)
            o.put("expanded", world.map.expanded)
            o.put("playerX", world.player.tx)
            o.put("playerY", world.player.ty)

            val inv = JSONObject()
            for ((k, v) in world.econ.inventory) inv.put(k, v)
            o.put("inventory", inv)

            val pr = JSONObject()
            for ((k, v) in world.econ.prices) pr.put(k, v)
            o.put("prices", pr)

            val furn = org.json.JSONArray()
            for (f in world.allFurniture()) {
                val fo = JSONObject()
                fo.put("kind", f.kind.id)
                fo.put("x", f.tx)
                fo.put("y", f.ty)
                furn.put(fo)
            }
            o.put("furniture", furn)

            val emp = org.json.JSONArray()
            for (e in world.employees) {
                val eo = JSONObject()
                eo.put("role", e.role.name)
                eo.put("level", e.level)
                emp.put(eo)
            }
            o.put("employees", emp)

            file.writeText(o.toString())
            true
        } catch (_: Exception) {
            false
        }
    }

    fun load(): Boolean {
        return try {
            if (!file.exists()) return false
            val o = JSONObject(file.readText())
            val e = world.econ
            world.rng.seed = o.getLong("seed")
            e.money = o.getLong("money")
            e.reputation = o.getDouble("reputation").toFloat()
            e.level = o.getInt("level")
            e.xp = o.getLong("xp")
            e.day = o.getInt("day")
            e.totalRevenue = o.getLong("totalRevenue")
            e.totalDays = o.getInt("totalDays")
            world.kitchenLevel = o.getInt("kitchenLevel")
            world.minutes = o.getDouble("minutes").toFloat().coerceIn(
                com.pixelrestaurant.engine.G.DAY_START_MIN.toFloat(),
                com.pixelrestaurant.engine.G.DAY_END_MIN.toFloat()
            )

            e.inventory.clear()
            val inv = o.getJSONObject("inventory")
            val ik = inv.keys()
            while (ik.hasNext()) {
                val k = ik.next()
                e.inventory[k] = inv.getInt(k)
            }

            e.prices.clear()
            e.initPrices()
            val pr = o.getJSONObject("prices")
            val pk = pr.keys()
            while (pk.hasNext()) {
                val k = pk.next()
                e.prices[k] = pr.getLong(k)
            }

            // bangun ulang dunia
            world.map.buildDefault()
            if (o.getBoolean("expanded")) world.map.expandRoom()
            world.customers.clear()
            world.tickets.clear()
            world.carrying = null

            val furn = o.getJSONArray("furniture")
            for (i in 0 until furn.length()) {
                val fo = furn.getJSONObject(i)
                val kind = FurnKind.fromId(fo.getString("kind")) ?: continue
                val def = com.pixelrestaurant.restaurant.FurnitureCatalog.byKind(kind)
                world.map.place(Furniture(kind, fo.getInt("x"), fo.getInt("y"), def.w, def.h, def.solid))
            }
            world.rebuildStovesAndCounters()
            world.updateStorageCap()

            world.employees.clear()
            val emp = o.getJSONArray("employees")
            for (i in 0 until emp.length()) {
                val eo = emp.getJSONObject(i)
                val role = try { StaffRole.valueOf(eo.getString("role")) } catch (_: Exception) { continue }
                val home = world.employeeHomeTile(role) ?: continue
                val emp2 = Employee(role, home.x, home.y)
                emp2.level = eo.getInt("level")
                world.employees.add(emp2)
            }

            world.player.tx = o.getInt("playerX")
            world.player.ty = o.getInt("playerY")
            world.player.px = world.player.tx * 8f
            world.player.py = world.player.ty * 8f
            world.player.clearPath()

            world.dialog = null
            world.placing = null
            world.summaryOpen = false
            world.spawnTimer = 4f
            true
        } catch (_: Exception) {
            false
        }
    }
}
