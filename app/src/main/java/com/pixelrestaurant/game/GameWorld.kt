package com.pixelrestaurant.game

import android.content.Context
import com.pixelrestaurant.cooking.CounterSlot
import com.pixelrestaurant.cooking.GameData
import com.pixelrestaurant.cooking.Ingredient
import com.pixelrestaurant.cooking.Stove
import com.pixelrestaurant.cooking.Ticket
import com.pixelrestaurant.customers.Customer
import com.pixelrestaurant.customers.CustState
import com.pixelrestaurant.economy.Economy
import com.pixelrestaurant.engine.Btn
import com.pixelrestaurant.engine.G
import com.pixelrestaurant.engine.Input
import com.pixelrestaurant.engine.P
import com.pixelrestaurant.engine.Pathfinder
import com.pixelrestaurant.engine.Rng
import com.pixelrestaurant.employees.Employee
import com.pixelrestaurant.employees.StaffRole
import com.pixelrestaurant.player.Player
import com.pixelrestaurant.restaurant.FurnKind
import com.pixelrestaurant.restaurant.Furniture
import com.pixelrestaurant.restaurant.FurnitureCatalog
import com.pixelrestaurant.restaurant.FurnitureDef
import com.pixelrestaurant.restaurant.TileMap
import com.pixelrestaurant.save.SaveManager
import com.pixelrestaurant.ui.Dialog
import com.pixelrestaurant.ui.DialogItem

/**
 * Jantung game: dunia restoran, simulasi pelanggan & karyawan, ekonomi,
 * menu, penempatan furnitur, dan siklus siang-malam. Fixed-timestep 30 fps.
 */
class GameWorld(val context: Context) {

    val rng = Rng(987654321L)
    val map = TileMap()
    val econ = Economy()
    val save = SaveManager(this)
    val player = Player(7, 13)

    val customers = ArrayList<Customer>()
    val employees = ArrayList<Employee>()
    val stoves = ArrayList<Stove>()
    val counterSlots = ArrayList<CounterSlot>()
    val tickets = ArrayList<Ticket>()

    private var nextTicketId = 1
    private var nextCustomerId = 1
    private val claimedSeats = HashSet<P>()

    var minutes = G.DAY_START_MIN.toFloat()   // menit game (float agar halus)
    var spawnTimer = 4f
    var gameSpeed = 1f
    var kitchenLevel = 0
    var carrying: Ticket? = null

    var dialog: Dialog? = null
    var dialogSel = 0
    var dialogScroll = 0

    var placing: FurnitureDef? = null
    var cursorX = 0
    var cursorY = 0

    var toast: String? = null
    var toastTimer = 0f

    var titleMode = true
    var titleSel = 0
    var summaryOpen = false

    init {
        GameData.ensure(context)
        map.buildDefault()
        setupInitialFurniture()
        econ.initPrices()
        updateStorageCap()
    }

    // ================= setup =================

    private fun setupInitialFurniture() {
        placeInitial(FurnKind.TABLE, 3, 4)
        placeInitial(FurnKind.TABLE, 8, 4)
        placeInitial(FurnKind.STOVE, 15, 2)
        placeInitial(FurnKind.COUNTER, 15, 5)
        placeInitial(FurnKind.CASHIER, 5, 13)
        placeInitial(FurnKind.RAK, 15, 12)
        rebuildStovesAndCounters()
    }

    private fun placeInitial(k: FurnKind, x: Int, y: Int) {
        val d = FurnitureCatalog.byKind(k)
        map.place(Furniture(k, x, y, d.w, d.h, d.solid))
    }

    fun allFurniture(): List<Furniture> {
        val set = LinkedHashSet<Furniture>()
        for (f in map.occ) if (f != null) set.add(f)
        return set.toList()
    }

    fun rebuildStovesAndCounters() {
        stoves.clear()
        counterSlots.clear()
        for (f in allFurniture()) {
            if (f.kind == FurnKind.STOVE) stoves.add(Stove(f))
            else if (f.kind == FurnKind.COUNTER) {
                counterSlots.add(CounterSlot(f))
                counterSlots.add(CounterSlot(f))
            }
        }
    }

    fun updateStorageCap() {
        econ.storageCap = 60 + 40 * allFurniture().count { it.kind == FurnKind.RAK }
    }

    fun newGame() {
        rng.seed = 987654321L
        map.buildDefault()
        econ.reset()
        econ.initPrices()
        setupInitialFurniture()
        kitchenLevel = 0
        carrying = null
        customers.clear()
        employees.clear()
        tickets.clear()
        nextTicketId = 1
        nextCustomerId = 1
        claimedSeats.clear()
        minutes = G.DAY_START_MIN.toFloat()
        spawnTimer = 4f
        summaryOpen = false
        titleMode = false
        dialog = null
        placing = null
        player.tx = 7; player.ty = 13
        player.px = player.tx * 8f; player.py = player.ty * 8f
        player.clearPath()
        updateStorageCap()
        toastMsg("Hari 1: selamat membuka restoran!")
    }

    fun saveGame() {
        if (save.save()) toastMsg("Game tersimpan") else toastMsg("Gagal menyimpan")
    }

    fun loadGame() {
        if (save.load()) {
            titleMode = false
            toastMsg("Game dimuat")
        } else toastMsg("Tidak ada save")
    }

    // ================= loop utama =================

    fun update(dt: Float, input: Input) {
        if (toastTimer > 0f) {
            toastTimer -= dt
            if (toastTimer <= 0f) toast = null
        }
        val d = dialog
        if (d != null) {
            handleDialog(d, input)
            return
        }
        if (placing != null) {
            handlePlacing(input)
            return
        }
        if (titleMode) {
            handleTitle(input)
            return
        }
        player.update(dt, this, input)
        if (input.pressed[Btn.A.ordinal]) interact()
        if (input.pressed[Btn.B.ordinal] && carrying != null) dropCarrying()
        if (input.pressed[Btn.START.ordinal]) openDialog(startMenuDialog())
        if (input.pressed[Btn.SELECT.ordinal]) openDialog(infoDialog())
        simulate(dt * gameSpeed)
    }

    private fun simulate(sdt: Float) {
        minutes += sdt * 2.5f   // 2.5 menit game per detik nyata

        if (isOpen()) {
            spawnTimer -= sdt
            if (spawnTimer <= 0f) {
                trySpawnCustomer()
                spawnTimer = spawnInterval()
            }
        }

        // kompor memasak
        for (s in stoves) {
            val t = s.ticket ?: continue
            s.progress += sdt
            if (s.progress >= s.cookTime) {
                val slot = freeCounterSlot()
                if (slot != null) {
                    slot.ticket = t
                    s.ticket = null
                    t.state = 2
                } else {
                    s.progress = s.cookTime  // tunggu meja antar kosong
                }
            }
        }

        for (c in customers.toList()) c.update(sdt, this)
        for (e in employees.toList()) e.update(sdt, this)

        // pembayaran: otomatis, kasir mempercepat
        val kasir = employeeOf(StaffRole.CASHIER)
        for (c in customers.toList()) {
            if (c.state == CustState.WAIT_PAY) {
                if (c.payTimer <= 0f) payCustomer(c)
                else if (kasir != null && c.payTimer <= 4f) payCustomer(c)
            }
        }

        if (minutes >= G.DAY_END_MIN && !summaryOpen) {
            for (c in customers.toList()) customerLeave(c, false)
            customers.clear()
            tickets.clear()
            for (s in stoves) s.ticket = null
            for (s2 in counterSlots) s2.ticket = null
            carrying = null
            openSummary()
        } else if (minutes >= G.CLOSE_MIN && customers.isEmpty() && !summaryOpen && nothingPending()) {
            openSummary()
        }
    }

    private fun nothingPending(): Boolean {
        if (stoves.any { it.ticket != null }) return false
        if (counterSlots.any { it.ticket != null }) return false
        return carrying == null
    }

    fun isOpen(): Boolean = minutes >= G.DAY_START_MIN && minutes < G.CLOSE_MIN

    // ================= pelanggan =================

    private fun spawnInterval(): Float = (10f - econ.reputation * 0.06f).coerceIn(3f, 10f)

    private fun trySpawnCustomer() {
        val tables = allFurniture().count { it.kind == FurnKind.TABLE }
        if (customers.size >= tables + 2) return
        val hour = minutes / 60f
        val busy = (hour in 11f..13f) || (hour in 18f..20f)
        val chance = 0.5f + econ.reputation / 200f + (if (busy) 0.25f else 0f)
        if (!rng.chance(chance)) return
        spawnCustomer()
    }

    private fun spawnCustomer() {
        val id = nextCustomerId++
        val c = Customer(id, rng.range(3), map.doorX, map.doorY - 1)
        val unlocked = GameData.unlockedRecipes(econ.level)
        if (unlocked.isNotEmpty()) c.favorite = unlocked[rng.range(unlocked.size)].id
        c.moneyCarried = 3000L + rng.rangeIn(0, 17) * 1000L + (econ.reputation * 100L).toLong()
        c.maxPatience = 40f + econ.reputation * 0.3f + rng.rangeIn(0, 20)
        c.patience = c.maxPatience
        customers.add(c)
        assignTable(c)
    }

    private fun assignTable(c: Customer) {
        val tables = allFurniture().filter { it.kind == FurnKind.TABLE }
        val free = tables.filter { t -> customers.none { it.table === t } }
        if (free.isEmpty()) {
            c.state = CustState.NO_TABLE
            c.lingerTimer = 6f
            return
        }
        val t = free[rng.range(free.size)]
        val seatTile = freeSeatNear(t)
        if (seatTile == null) {
            c.state = CustState.NO_TABLE
            c.lingerTimer = 6f
            return
        }
        val path = Pathfinder.findPath(map, c.tx, c.ty, seatTile.x, seatTile.y)
        if (path == null) {
            c.state = CustState.NO_TABLE
            c.lingerTimer = 6f
            return
        }
        c.table = t
        c.seat = seatTile
        claimedSeats.add(seatTile)
        c.setPath(path)
    }

    private fun freeSeatNear(t: Furniture): P? {
        val cand = ArrayList<P>()
        cand.add(P(t.tx, t.ty - 1))
        cand.add(P(t.tx + t.w - 1, t.ty - 1))
        cand.add(P(t.tx, t.ty + t.h))
        cand.add(P(t.tx + t.w - 1, t.ty + t.h))
        cand.add(P(t.tx - 1, t.ty))
        cand.add(P(t.tx - 1, t.ty + t.h - 1))
        cand.add(P(t.tx + t.w, t.ty))
        cand.add(P(t.tx + t.w, t.ty + t.h - 1))
        for (p in cand) {
            if (map.walkable(p.x, p.y) && !claimedSeats.contains(p)) return p
        }
        return null
    }

    fun takeOrder(c: Customer) {
        if (c.state != CustState.ORDERING) return
        val rid = c.pendingRecipe ?: return
        val t = c.table ?: return
        val ticket = Ticket(nextTicketId++, c.id, rid, t)
        c.ticket = ticket
        tickets.add(ticket)
        c.state = CustState.WAIT_FOOD
        c.patience = c.maxPatience
    }

    fun customerGoPay(c: Customer) {
        c.state = CustState.TO_CASHIER
        val desk = cashierDesk()
        if (desk != null) {
            val p1 = P(desk.tx, desk.ty + 2)
            val p2 = P(desk.tx + desk.w - 1, desk.ty + 2)
            val spot = listOf(p1, p2).firstOrNull { map.walkable(it.x, it.y) }
            if (spot != null) {
                val path = Pathfinder.findPath(map, c.tx, c.ty, spot.x, spot.y)
                if (path != null) {
                    c.setPath(path)
                    return
                }
            }
        }
        c.state = CustState.WAIT_PAY
        c.payTimer = 3f
    }

    fun payCustomer(c: Customer) {
        if (c.state != CustState.WAIT_PAY && c.state != CustState.TO_CASHIER) return
        val t = c.ticket
        val r = t?.let { GameData.recipeById(it.recipeId) }
        val price = if (r != null) econ.priceOf(r.id) else 0L
        val tip = (price * c.satisfaction * 0.2f).toLong()
        econ.earn(price + tip)
        econ.dayCustomers++
        var repGain = 0.4f + c.satisfaction * 1.2f
        if (employeeOf(StaffRole.CASHIER) != null) repGain += 0.2f
        econ.addRep(repGain)
        val ups = if (r != null) econ.addXp(price) else 0
        if (ups > 0) onLevelUp()
        claimedSeats.remove(c.seat)
        if (t != null) tickets.remove(t)
        c.table = null
        c.ticket = null
        c.state = CustState.LEAVE
        sendToDoor(c)
    }

    fun customerAngryLeave(c: Customer) {
        if (c.state == CustState.ANGRY_LEAVE || c.state == CustState.LEAVE) return
        econ.addRep(-2f)
        econ.dayAngry++
        customerLeave(c, true)
    }

    fun customerLeave(c: Customer, angry: Boolean) {
        if (c.state == CustState.ANGRY_LEAVE || c.state == CustState.LEAVE) return
        claimedSeats.remove(c.seat)
        c.table = null
        val t = c.ticket
        if (t != null) {
            tickets.remove(t)
            for (s in stoves) if (s.ticket === t) s.ticket = null
            for (s2 in counterSlots) if (s2.ticket === t) s2.ticket = null
            if (carrying === t) carrying = null
            c.ticket = null
        }
        c.state = if (angry) CustState.ANGRY_LEAVE else CustState.LEAVE
        sendToDoor(c)
    }

    private fun sendToDoor(c: Customer) {
        val path = Pathfinder.findPath(map, c.tx, c.ty, map.doorX, map.doorY)
        if (path != null) c.setPath(path)
        else c.setPath(emptyList())
    }

    fun removeCustomer(c: Customer) {
        customers.remove(c)
        claimedSeats.remove(c.seat)
    }

    // ================= memasak =================

    fun nextTicketToCook(): Ticket? = tickets.firstOrNull { it.state == 0 }

    fun freeStove(): Stove? = stoves.firstOrNull { !it.busy }

    fun freeCounterSlot(): CounterSlot? = counterSlots.firstOrNull { it.ticket == null }

    fun cookSpeedFactor(): Float {
        var f = 1f
        if (kitchenLevel >= 1) f *= 0.8f
        if (kitchenLevel >= 2) f *= 0.8f
        val chef = employeeOf(StaffRole.CHEF)
        if (chef != null) f *= 1f - 0.1f * (chef.level - 1)
        return f.coerceAtLeast(0.5f)
    }

    fun startCooking(t: Ticket, s: Stove) {
        if (t.state != 0 || s.busy) return
        if (!tickets.contains(t)) return
        val r = GameData.recipeById(t.recipeId) ?: return
        if (!econ.consumeIngredients(r.ingredients)) {
            toastMsg("Bahan kurang untuk " + r.label)
            return
        }
        s.ticket = t
        s.progress = 0f
        s.cookTime = r.cookTime * cookSpeedFactor()
        t.state = 1
    }

    fun deliverFood(slot: CounterSlot, c: Customer) {
        val t = slot.ticket ?: return
        if (c.state != CustState.WAIT_FOOD || c.ticket !== t) return
        slot.ticket = null
        t.state = 3
        tickets.remove(t)
        finishServing(c)
    }

    fun deliverCarrying(c: Customer) {
        val t = carrying ?: return
        if (c.state != CustState.WAIT_FOOD || c.ticket !== t) return
        carrying = null
        t.state = 3
        tickets.remove(t)
        finishServing(c)
    }

    private fun finishServing(c: Customer) {
        c.state = CustState.EATING
        c.eatTimer = 6f + rng.pickFloat() * 6f
        c.satisfaction = (c.patience / c.maxPatience).coerceIn(0f, 1f)
    }

    fun readyDelivery(): Pair<CounterSlot, Customer>? {
        for (s in counterSlots) {
            val t = s.ticket ?: continue
            val c = customers.firstOrNull { it.ticket === t && it.state == CustState.WAIT_FOOD }
            if (c != null) return Pair(s, c)
        }
        return null
    }

    fun customerNeedingOrder(): Customer? =
        customers.firstOrNull { it.state == CustState.ORDERING }

    // ================= karyawan =================

    fun employeeOf(role: StaffRole): Employee? = employees.firstOrNull { it.role == role }

    fun employeeHomeTile(role: StaffRole): P? = when (role) {
        StaffRole.CHEF -> P(16, 4)
        StaffRole.WAITER -> P(10, 8)
        StaffRole.CASHIER -> cashierStandTile()
    }

    fun cashierDesk(): Furniture? = allFurniture().firstOrNull { it.kind == FurnKind.CASHIER }

    fun cashierStandTile(): P? {
        val desk = cashierDesk() ?: return null
        val p1 = P(desk.tx, desk.ty + 2)
        if (map.walkable(p1.x, p1.y)) return p1
        val p2 = P(desk.tx + desk.w - 1, desk.ty + 2)
        if (map.walkable(p2.x, p2.y)) return p2
        return null
    }

    fun adjacentFreeTile(f: Furniture, fromX: Int, fromY: Int): P? {
        val cand = ArrayList<P>()
        for (x in f.tx until f.tx + f.w) {
            cand.add(P(x, f.ty - 1))
            cand.add(P(x, f.ty + f.h))
        }
        for (y in f.ty until f.ty + f.h) {
            cand.add(P(f.tx - 1, y))
            cand.add(P(f.tx + f.w, y))
        }
        var best: P? = null
        var bestD = Int.MAX_VALUE
        for (p in cand) {
            if (!map.walkable(p.x, p.y)) continue
            val d = kotlin.math.abs(p.x - fromX) + kotlin.math.abs(p.y - fromY)
            if (d < bestD) { bestD = d; best = p }
        }
        return best
    }

    // ================= interaksi pemain =================

    private fun facingDx(): Int = intArrayOf(0, 0, 1, -1)[player.facing]
    private fun facingDy(): Int = intArrayOf(1, -1, 0, 0)[player.facing]

    private fun furnitureKindAt(x: Int, y: Int, kind: FurnKind): Furniture? {
        val f = map.furnitureAt(x, y) ?: return null
        return if (f.kind == kind) f else null
    }

    private fun interact() {
        val fx = player.tx + facingDx()
        val fy = player.ty + facingDy()

        // meja pelanggan: catat pesanan / antar makanan
        val cust = customers.firstOrNull { it.table?.covers(fx, fy) == true }
        if (cust != null) {
            if (cust.state == CustState.ORDERING) {
                takeOrder(cust)
                return
            }
            if (cust.state == CustState.WAIT_FOOD && carrying != null &&
                carrying!!.recipeId == cust.ticket?.recipeId
            ) {
                deliverCarrying(cust)
                return
            }
        }

        if (furnitureKindAt(fx, fy, FurnKind.STOVE) != null) {
            openCookDialog()
            return
        }

        val counter = furnitureKindAt(fx, fy, FurnKind.COUNTER)
        if (counter != null) {
            if (carrying == null) {
                val slot = counterSlots.firstOrNull { it.counter === counter && it.ticket != null }
                if (slot != null) {
                    carrying = slot.ticket
                    slot.ticket = null
                    toastMsg("Membawa: " + labelOf(carrying!!))
                } else toastMsg("Meja antar kosong")
            } else toastMsg("Tanganmu penuh (B untuk taruh)")
            return
        }

        if (furnitureKindAt(fx, fy, FurnKind.RAK) != null) {
            openDialog(shopDialog())
            return
        }

        if (furnitureKindAt(fx, fy, FurnKind.CASHIER) != null) {
            val waiting = customers.filter { it.state == CustState.WAIT_PAY }
                .minByOrNull { it.payTimer }
            if (waiting != null) {
                waiting.state = CustState.WAIT_PAY
                payCustomer(waiting)
            } else toastMsg("Tidak ada yang antri")
            return
        }

        toastMsg("Tidak ada yang bisa diinteraksi")
    }

    private fun labelOf(t: Ticket): String =
        GameData.recipeById(t.recipeId)?.label ?: t.recipeId

    private fun dropCarrying() {
        val slot = freeCounterSlot()
        if (slot != null) {
            slot.ticket = carrying
            carrying = null
            toastMsg("Makanan dikembalikan ke meja antar")
        } else toastMsg("Meja antar penuh!")
    }

    // ================= menu & dialog =================

    private fun openDialog(d: Dialog) {
        dialog = d
        dialogSel = 0
        dialogScroll = 0
    }

    private fun handleDialog(d: Dialog, input: Input) {
        val hasItems = d.items.isNotEmpty()
        if (hasItems) {
            if (input.pressed[Btn.UP.ordinal]) dialogSel--
            if (input.pressed[Btn.DOWN.ordinal]) dialogSel++
            dialogSel = dialogSel.coerceIn(0, d.items.size - 1)
            if (dialogSel < dialogScroll) dialogScroll = dialogSel
            if (dialogSel >= dialogScroll + 6) dialogScroll = dialogSel - 5
        }
        if (input.pressed[Btn.A.ordinal]) {
            if (!hasItems) {
                dialog = null
                d.onPick(0)
            } else if (!d.items[dialogSel].enabled) {
                toastMsg("Tidak tersedia")
            } else {
                val idx = dialogSel
                dialog = null
                d.onPick(idx)
            }
        }
        if (input.pressed[Btn.B.ordinal]) {
            dialog = null
            d.onClose?.invoke()
        }
    }

    private fun handleTitle(input: Input) {
        if (input.pressed[Btn.UP.ordinal]) titleSel--
        if (input.pressed[Btn.DOWN.ordinal]) titleSel++
        titleSel = ((titleSel % 3) + 3) % 3
        if (input.pressed[Btn.A.ordinal]) {
            when (titleSel) {
                0 -> newGame()
                1 -> loadGame()
                2 -> openDialog(settingsDialog())
            }
        }
    }

    private fun handlePlacing(input: Input) {
        val def = placing ?: return
        if (input.pressed[Btn.UP.ordinal]) cursorY--
        if (input.pressed[Btn.DOWN.ordinal]) cursorY++
        if (input.pressed[Btn.LEFT.ordinal]) cursorX--
        if (input.pressed[Btn.RIGHT.ordinal]) cursorX++
        cursorX = cursorX.coerceIn(1, TileMap.MW - 1 - def.w)
        cursorY = cursorY.coerceIn(1, TileMap.MH - 1 - def.h)
        if (input.pressed[Btn.A.ordinal]) {
            val f = Furniture(def.kind, cursorX, cursorY, def.w, def.h, def.solid)
            if (!map.canPlace(f)) toastMsg("Tidak bisa ditempatkan di sini")
            else if (!econ.spend(def.price)) toastMsg("Uang tidak cukup")
            else {
                map.place(f)
                rebuildStovesAndCounters()
                updateStorageCap()
                toastMsg(def.kind.label + " terpasang!")
                placing = null
            }
        }
        if (input.pressed[Btn.B.ordinal]) placing = null
    }

    private fun openCookDialog() {
        val waiting = tickets.filter { it.state == 0 }
        if (waiting.isEmpty()) {
            toastMsg("Tidak ada pesanan menunggu")
            return
        }
        val items = waiting.map { t ->
            val r = GameData.recipeById(t.recipeId)
            val ok = r != null && econ.hasIngredients(r.ingredients)
            DialogItem(r?.label ?: t.recipeId, if (ok) "BAHAN OK" else "BAHAN KURANG", ok)
        }
        val list = waiting
        Dialog("PESANAN  A=MASAK", items) { i ->
            val t = list[i]
            val stove = freeStove()
            if (stove == null) toastMsg("Semua kompor sedang sibuk")
            else startCooking(t, stove)
        }.let { openDialog(it) }
    }

    private fun shopDialog(): Dialog {
        val items = GameData.ingredients.map { ing ->
            DialogItem(ing.label, G.rp(ing.price) + " x" + econ.countOf(ing.id))
        }
        return Dialog("BELI BAHAN", items) { i ->
            openDialog(buyAmountDialog(GameData.ingredients[i]))
        }
    }

    private fun buyAmountDialog(ing: Ingredient): Dialog {
        val items = listOf(
            DialogItem("BELI 1", G.rp(ing.price)),
            DialogItem("BELI 5", G.rp(ing.price * 5)),
            DialogItem("BELI 10", G.rp(ing.price * 10))
        )
        return Dialog("JUMLAH " + ing.label.toUpperCase(), items) { i ->
            val n = intArrayOf(1, 5, 10)[i]
            val cost = ing.price * n
            if (!econ.canStore(n)) toastMsg("Gudang penuh! Beli Rak Bahan.")
            else if (!econ.spend(cost)) toastMsg("Uang tidak cukup")
            else {
                econ.addIngredient(ing.id, n, cost)
                toastMsg("+" + n + " " + ing.label)
            }
        }
    }

    private fun furnitureDialog(): Dialog {
        val defs = FurnitureCatalog.defs.values.filter { it.unlockLevel <= econ.level }
        val items = defs.map { d ->
            DialogItem(d.kind.label, G.rp(d.price), econ.canAfford(d.price))
        }
        return Dialog("FURNITUR  A=BELI", items) { i ->
            placing = defs[i]
            cursorX = (player.tx + facingDx()).coerceIn(1, TileMap.MW - 2)
            cursorY = (player.ty + facingDy()).coerceIn(1, TileMap.MH - 2)
        }
    }

    private fun staffDialog(): Dialog {
        val roles = StaffRole.values().toList()
        val items = roles.map { r ->
            val e = employeeOf(r)
            DialogItem(
                r.label,
                if (e != null) "AKTIF Lv" + e.level else G.rp(r.salary) + "/HARI"
            )
        }
        return Dialog("KARYAWAN  A=PILIH", items) { i ->
            val r = roles[i]
            val e = employeeOf(r)
            if (e == null) {
                val home = employeeHomeTile(r) ?: P(10, 8)
                employees.add(Employee(r, home.x, home.y))
                toastMsg(r.label + " direkrut! Gaji " + G.rp(r.salary) + "/hari")
            } else if (e.level >= 3) {
                toastMsg(r.label + " sudah level maksimal")
            } else {
                val cost = 100_000L * e.level
                openDialog(Dialog(
                    r.label + " Lv" + e.level,
                    listOf(
                        DialogItem("NAIK KE Lv" + (e.level + 1), G.rp(cost), econ.canAfford(cost)),
                        DialogItem("KEMBALI")
                    )
                ) { j ->
                    if (j == 0) {
                        if (econ.spend(cost)) {
                            e.level++
                            toastMsg(r.label + " naik ke Lv" + e.level)
                        } else toastMsg("Uang tidak cukup")
                    }
                })
            }
        }
    }

    private fun priceDialog(): Dialog {
        val recs = GameData.unlockedRecipes(econ.level)
        val items = recs.map { DialogItem(it.label, G.rp(econ.priceOf(it.id))) }
        return Dialog("HARGA MENU  A=UBAH", items) { i ->
            val r = recs[i]
            openDialog(Dialog(
                r.label.toUpperCase(),
                listOf(
                    DialogItem("TAMBAH +Rp1.000", "MAKS " + G.rp(r.basePrice * 3),
                        econ.priceOf(r.id) + 1000L <= r.basePrice * 3),
                    DialogItem("KURANG -Rp1.000", "MIN " + G.rp(r.cost),
                        econ.priceOf(r.id) - 1000L >= r.cost),
                    DialogItem("RESET HARGA DASAR", G.rp(r.basePrice)),
                    DialogItem("KEMBALI")
                )
            ) { j ->
                when (j) {
                    0 -> { econ.prices[r.id] = econ.priceOf(r.id) + 1000L; toastMsg("Harga: " + G.rp(econ.priceOf(r.id))) }
                    1 -> { econ.prices[r.id] = econ.priceOf(r.id) - 1000L; toastMsg("Harga: " + G.rp(econ.priceOf(r.id))) }
                    2 -> { econ.prices[r.id] = r.basePrice; toastMsg("Harga direset") }
                }
            })
        }
    }

    private fun upgradeDialog(): Dialog {
        val items = ArrayList<DialogItem>()
        val actions = ArrayList<() -> Unit>()
        if (kitchenLevel < 2) {
            val cost = if (kitchenLevel == 0) 250_000L else 400_000L
            val ok = econ.canAfford(cost) && econ.level >= 2
            items.add(DialogItem("UPGRADE DAPUR Lv" + (kitchenLevel + 1), G.rp(cost), ok))
            actions.add {
                if (econ.spend(cost)) {
                    kitchenLevel++
                    toastMsg("Dapur Lv" + kitchenLevel + "! Memasak lebih cepat")
                } else toastMsg("Uang tidak cukup")
            }
        }
        if (!map.expanded) {
            val ok = econ.canAfford(500_000L) && econ.level >= 5
            items.add(DialogItem("EKSPANSI RUANG MAKAN", G.rp(500_000L), ok))
            actions.add {
                if (econ.spend(500_000L)) {
                    map.expandRoom()
                    toastMsg("Ruang makan baru terbuka!")
                } else toastMsg("Butuh level 5 & Rp500.000")
            }
        }
        if (items.isEmpty()) items.add(DialogItem("SEMUA SUDAH MAKSIMAL", null, false))
        items.add(DialogItem("KEMBALI"))
        val acts = actions
        return Dialog("UPGRADE", items) { i ->
            if (i < acts.size) acts[i]()
        }
    }

    private fun settingsDialog(): Dialog {
        return Dialog("PENGATURAN", listOf(
            DialogItem("KECEPATAN GAME", if (gameSpeed > 1f) "CEPAT" else "NORMAL"),
            DialogItem("RESET GAME"),
            DialogItem("KEMBALI")
        )) { i ->
            when (i) {
                0 -> {
                    gameSpeed = if (gameSpeed > 1f) 1f else 2f
                    toastMsg("Kecepatan: " + if (gameSpeed > 1f) "CEPAT" else "NORMAL")
                }
                1 -> openDialog(Dialog("YAKIN RESET GAME?", listOf(
                    DialogItem("YA, HAPUS SEMUA"),
                    DialogItem("TIDAK")
                )) { j -> if (j == 0) newGame() })
            }
        }
    }

    private fun infoDialog(): Dialog {
        val lines = listOf(
            "SALDO: " + G.rp(econ.money),
            "HARI " + econ.day + "   JAM " + G.clockText(minutes.toInt()),
            "LEVEL " + econ.level + "  XP " + econ.xp + "/" + econ.xpNeeded(econ.level),
            "REPUTASI: " + econ.reputation.toInt() + "/100",
            "PELANGGAN DI DALAM: " + customers.size,
            "PENDAPATAN HARI INI: " + G.rp(econ.dayRevenue),
            "LABA HARI INI: " + G.rp(econ.dayProfit()),
            "TOTAL PENDAPATAN: " + G.rp(econ.totalRevenue)
        )
        return Dialog("INFO RESTORAN", emptyList(), infoLines = lines)
    }

    private fun startMenuDialog(): Dialog {
        val items = listOf(
            DialogItem("BELI BAHAN"),
            DialogItem("FURNITUR"),
            DialogItem("KARYAWAN"),
            DialogItem("HARGA MENU"),
            DialogItem("UPGRADE"),
            DialogItem("SIMPAN GAME"),
            DialogItem("MUAT GAME"),
            DialogItem("PENGATURAN"),
            DialogItem("KEMBALI")
        )
        return Dialog("MENU", items) { i ->
            when (i) {
                0 -> openDialog(shopDialog())
                1 -> openDialog(furnitureDialog())
                2 -> openDialog(staffDialog())
                3 -> openDialog(priceDialog())
                4 -> openDialog(upgradeDialog())
                5 -> saveGame()
                6 -> loadGame()
                7 -> openDialog(settingsDialog())
            }
        }
    }

    private fun openSummary() {
        summaryOpen = true
        val salary = employees.sumOf { it.role.salary }
        val opCost = 20_000L + 2_000L * allFurniture().size
        val profit = econ.dayRevenue - salary - opCost
        val lines = listOf(
            "PENDAPATAN: " + G.rp(econ.dayRevenue),
            "BAHAN TERPAKAI: " + G.rp(econ.dayIngredientCost),
            "GAJI KARYAWAN: " + G.rp(salary),
            "OPERASIONAL: " + G.rp(opCost),
            "LABA: " + G.rp(profit),
            "PELANGGAN: " + econ.dayCustomers + "  KABUR: " + econ.dayAngry,
            "REPUTASI: " + econ.reputation.toInt() + "/100",
            "SALDO: " + G.rp(econ.money)
        )
        Dialog("REKAP HARI " + econ.day, emptyList(), infoLines = lines) {
            finishDay(salary, opCost)
        }.let { openDialog(it) }
    }

    private fun finishDay(salary: Long, opCost: Long) {
        val bill = salary + opCost
        if (!econ.spend(bill)) {
            econ.money = 0
            econ.addRep(-5f)
            if (employees.isNotEmpty()) {
                employees.clear()
                toastMsg("Gaji tak terbayar! Karyawan resign.")
            }
        }
        econ.totalDays++
        econ.day++
        econ.resetDayStats()
        minutes = G.DAY_START_MIN.toFloat()
        spawnTimer = 4f
        summaryOpen = false
        dialog = null
        player.clearPath()
        saveGame()
        toastMsg("Hari " + econ.day + " dimulai! Buka lagi jam 08:00.")
    }

    private fun onLevelUp() {
        val newRecipes = GameData.recipes.filter { it.unlockLevel == econ.level }.map { it.label }
        val newFurn = FurnitureCatalog.defs.values.filter { it.unlockLevel == econ.level }.map { it.kind.label }
        var msg = "LEVEL " + econ.level + "!"
        if (newRecipes.isNotEmpty()) msg += " MENU: " + newRecipes.joinToString(",")
        if (newFurn.isNotEmpty()) msg += " FURNITUR: " + newFurn.joinToString(",")
        toastMsg(msg)
    }

    fun toastMsg(s: String) {
        toast = s
        toastTimer = 2.5f
    }
}
