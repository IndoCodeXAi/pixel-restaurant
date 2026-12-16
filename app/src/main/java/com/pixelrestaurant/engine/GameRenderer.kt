package com.pixelrestaurant.engine

import android.graphics.Canvas
import android.graphics.Paint
import com.pixelrestaurant.customers.CustState
import com.pixelrestaurant.customers.Customer
import com.pixelrestaurant.employees.Employee
import com.pixelrestaurant.employees.StaffRole
import com.pixelrestaurant.game.GameWorld
import com.pixelrestaurant.player.Player
import com.pixelrestaurant.restaurant.FurnKind
import com.pixelrestaurant.restaurant.Furniture

/** Render semua ke canvas virtual 160x144, pixel tajam tanpa blur */
class GameRenderer {

    private val paint = Paint()
    private val ghost = Paint()
    private val fill = Paint()

    init {
        paint.isFilterBitmap = false
        ghost.isFilterBitmap = false
        ghost.alpha = 130
    }

    private fun fillRect(c: Canvas, x0: Int, y0: Int, x1: Int, y1: Int, color: Int) {
        fill.color = color
        c.drawRect(x0.toFloat(), y0.toFloat(), x1.toFloat(), y1.toFloat(), fill)
    }

    private fun border(c: Canvas, x0: Int, y0: Int, x1: Int, y1: Int, color: Int) {
        fillRect(c, x0, y0, x1, y0 + 1, color)
        fillRect(c, x0, y1 - 1, x1, y1, color)
        fillRect(c, x0, y0, x0 + 1, y1, color)
        fillRect(c, x1 - 1, y0, x1, y1, color)
    }

    fun draw(c: Canvas, w: GameWorld) {
        if (w.titleMode) {
            drawTitle(c, w)
            drawToast(c, w)
            return
        }
        drawTiles(c, w)
        drawFurniture(c, w)
        drawEntities(c, w)
        drawHud(c, w)
        val d = w.dialog
        if (d != null) drawDialog(c, d, w.dialogSel, w.dialogScroll)
        if (w.placing != null) drawPlacing(c, w)
        drawToast(c, w)
    }

    // ---------- tiles ----------
    private fun drawTiles(c: Canvas, w: GameWorld) {
        for (y in 0 until com.pixelrestaurant.restaurant.TileMap.MH) {
            for (x in 0 until com.pixelrestaurant.restaurant.TileMap.MW) {
                val t = w.map.tileAt(x, y)
                val bmp = when (t) {
                    0 -> Sprites.WALL
                    2 -> Sprites.KFLOOR
                    3 -> Sprites.DOOR
                    4 -> Sprites.WINDOW
                    else -> Sprites.FLOOR
                }
                c.drawBitmap(bmp, x * 8f, y * 8f, paint)
            }
        }
    }

    // ---------- furnitur ----------
    private fun spriteForKind(k: FurnKind): android.graphics.Bitmap = when (k) {
        FurnKind.TABLE -> Sprites.TABLE
        FurnKind.STOVE -> Sprites.STOVE
        FurnKind.COUNTER -> Sprites.COUNTER
        FurnKind.CASHIER -> Sprites.CASHIER
        FurnKind.RAK -> Sprites.RAK
        FurnKind.CHAIR -> Sprites.CHAIR
        FurnKind.PLANT -> Sprites.PLANT
        FurnKind.RUG -> Sprites.RUG
    }

    private fun drawFurn(c: Canvas, f: Furniture) {
        c.drawBitmap(spriteForKind(f.kind), f.tx * 8f, f.ty * 8f, paint)
    }

    private fun drawFurniture(c: Canvas, w: GameWorld) {
        val all = w.allFurniture()
        for (f in all) if (f.kind == FurnKind.RUG) drawFurn(c, f)
        for (f in all) if (f.kind != FurnKind.RUG) drawFurn(c, f)

        // progress memasak di atas kompor
        for (s in w.stoves) {
            val t = s.ticket ?: continue
            val bx = s.furn.tx * 8
            val by = s.furn.ty * 8 - 3
            fillRect(c, bx, by, bx + 16, by + 2, G.C3)
            val frac = (s.progress / s.cookTime).coerceIn(0f, 1f)
            fillRect(c, bx, by, bx + (16 * frac).toInt().coerceIn(0, 16), by + 2, G.C0)
        }

        // makanan siap di meja antar
        val byCounter = HashMap<Furniture, Int>()
        for (slot in w.counterSlots) {
            val t = slot.ticket ?: continue
            val bmp = Sprites.FOOD[t.recipeId] ?: continue
            val n = byCounter.getOrPut(slot.counter) { 0 }
            byCounter[slot.counter] = n + 1
            val ox = if (n == 0) 4 else 12
            c.drawBitmap(bmp, (slot.counter.tx * 8 + ox).toFloat(), (slot.counter.ty * 8 + 2).toFloat(), paint)
        }
    }

    // ---------- karakter ----------
    private fun spriteFor(w: GameWorld, e: com.pixelrestaurant.engine.Entity, frame: Int): android.graphics.Bitmap {
        return when (e) {
            is Player -> when (e.facing) {
                0 -> Sprites.PLAYER[frame]
                1 -> Sprites.PLAYER[2 + frame]
                2 -> Sprites.PLAYER[4 + frame]
                else -> Sprites.PLAYER_FLIP[4 + frame]
            }
            is Customer -> {
                val frames = Sprites.CUSTOMERS[e.variant % Sprites.CUSTOMERS.size]
                when (e.facing) {
                    0 -> frames[frame]
                    2 -> frames[2 + frame]
                    3 -> frames[2 + frame]
                    else -> frames[frame]
                }
            }
            is Employee -> when (e.role) {
                StaffRole.CHEF -> Sprites.CHEF[frame]
                StaffRole.WAITER -> Sprites.WAITER[frame]
                StaffRole.CASHIER -> Sprites.KASIR[frame]
            }
            else -> Sprites.PLAYER[0]
        }
    }

    private fun drawEntities(c: Canvas, w: GameWorld) {
        val list = ArrayList<com.pixelrestaurant.engine.Entity>()
        list.addAll(w.customers)
        list.addAll(w.employees)
        list.add(w.player)
        list.sortBy { it.py }
        for (e in list) {
            val bmp = spriteFor(w, e, e.walkFrame())
            c.drawBitmap(bmp, e.px, e.py, paint)
        }
        // bubble & bar kesabaran pelanggan
        for (cust in w.customers) drawCustomerOverlay(c, cust)
        // makanan dibawa pemain
        val carry = w.carrying
        if (carry != null) {
            val bmp = Sprites.FOOD[carry.recipeId]
            if (bmp != null) c.drawBitmap(bmp, w.player.px, w.player.py - 10f, paint)
        }
    }

    private fun drawBubble(c: Canvas, x: Int, y: Int, text: String) {
        val bx = x - 3
        val by = y - 16
        fillRect(c, bx, by, bx + 14, by + 11, G.C3)
        border(c, bx, by, bx + 14, by + 11, G.C0)
        PixelFont.drawText(c, text, bx + 2, by + 2, G.C0)
    }

    private fun bubbleIcon(c: Canvas, x: Int, y: Int, bmp: android.graphics.Bitmap) {
        val bx = x - 3
        val by = y - 16
        fillRect(c, bx, by, bx + 14, by + 11, G.C3)
        border(c, bx, by, bx + 14, by + 11, G.C0)
        c.drawBitmap(bmp, (bx + 3).toFloat(), (by + 1).toFloat(), paint)
    }

    private fun drawCustomerOverlay(c: Canvas, cust: Customer) {
        val px = cust.px.toInt()
        val py = cust.py.toInt()
        when (cust.state) {
            CustState.ORDERING -> drawBubble(c, px, py, "!")
            CustState.WAIT_FOOD -> {
                val t = cust.ticket
                if (t != null) {
                    val bmp = Sprites.FOOD[t.recipeId]
                    if (bmp != null) bubbleIcon(c, px, py, bmp)
                }
            }
            CustState.WAIT_PAY, CustState.TO_CASHIER -> drawBubble(c, px, py, "RP")
            else -> {}
        }
        if (cust.state == CustState.ORDERING || cust.state == CustState.WAIT_FOOD) {
            val ratio = (cust.patience / cust.maxPatience).coerceIn(0f, 1f)
            fillRect(c, px, py - 3, px + 8, py - 1, G.C3)
            fillRect(c, px, py - 3, px + (8 * ratio).toInt().coerceIn(0, 8), py - 1, G.C0)
        }
    }

    // ---------- HUD ----------
    private fun drawHud(c: Canvas, w: GameWorld) {
        fillRect(c, 0, 0, 160, 8, G.C0)
        PixelFont.drawText(c, G.rp(w.econ.money), 2, 1, G.C3)
        val right = "H" + w.econ.day + " " + G.clockText(w.minutes.toInt())
        PixelFont.drawText(c, right, 160 - PixelFont.width(right) - 2, 1, G.C3)
        if (w.minutes >= G.CLOSE_MIN) {
            PixelFont.drawText(c, "TUTUP", 66, 1, G.C2)
        }
    }

    // ---------- dialog ----------
    private fun drawDialog(c: Canvas, d: com.pixelrestaurant.ui.Dialog, sel: Int, scroll: Int) {
        val x = 8
        val x2 = 152
        val info = d.infoLines
        var rows = if (d.items.isEmpty() && info != null) info.size else d.items.size.coerceAtMost(6)
        if (rows == 0) rows = 1
        var y0 = 20
        var y1 = y0 + 13 + rows * 7 + 4
        if (y1 > 142) {
            y0 = 10
            y1 = 10 + 13 + rows * 7 + 4
            if (y1 > 143) y1 = 143
        }
        fillRect(c, x, y0, x2, y1, G.C3)
        border(c, x, y0, x2, y1, G.C0)
        fillRect(c, x, y0, x2, y0 + 10, G.C0)
        PixelFont.drawText(c, d.title, x + 3, y0 + 2, G.C3)

        if (d.items.isEmpty() && info != null) {
            var yy = y0 + 13
            for (line in info) {
                if (yy + 6 < y1 - 2) PixelFont.drawText(c, line, x + 4, yy, G.C0)
                yy += 7
            }
        } else {
            var yy = y0 + 13
            val last = minOf(d.items.size, scroll + 6)
            for (i in scroll until last) {
                val item = d.items[i]
                if (i == sel) PixelFont.drawText(c, ">", x + 3, yy, G.C0)
                val mainColor = if (item.enabled) G.C0 else G.C2
                PixelFont.drawText(c, item.label, x + 9, yy, mainColor)
                val v = item.value
                if (v != null) {
                    PixelFont.drawText(c, v, x2 - 4 - PixelFont.width(v), yy,
                        if (item.enabled) G.C1 else G.C2)
                }
                yy += 7
            }
            if (scroll > 0) PixelFont.drawText(c, "^", x2 - 8, y0 + 12, G.C0)
            if (scroll + 6 < d.items.size) PixelFont.drawText(c, "V", x2 - 8, y1 - 8, G.C0)
        }
    }

    // ---------- mode penempatan furnitur ----------
    private fun drawPlacing(c: Canvas, w: GameWorld) {
        val def = w.placing ?: return
        val bmp = spriteForKind(def.kind)
        val px = w.cursorX * 8f
        val py = w.cursorY * 8f
        c.drawBitmap(bmp, px, py, ghost)
        if ((System.currentTimeMillis() / 250) % 2 == 0L) {
            border(c, w.cursorX * 8, w.cursorY * 8,
                w.cursorX * 8 + def.w * 8, w.cursorY * 8 + def.h * 8, G.C3)
        }
        fillRect(c, 0, 134, 160, 144, G.C0)
        PixelFont.drawText(c, "A=PASANG B=BATAL", 14, 136, G.C3)
    }

    // ---------- toast ----------
    private fun drawToast(c: Canvas, w: GameWorld) {
        val t = w.toast ?: return
        // potong jadi 2 baris bila kepanjangan
        var l1 = t
        var l2: String? = null
        if (PixelFont.width(t) > 152) {
            var cut = t.length
            var acc = 0
            for (i in t.indices) {
                acc += PixelFont.CHAR_W
                if (acc > 150) { cut = i; break }
            }
            l1 = t.substring(0, cut)
            l2 = t.substring(cut)
        }
        val h = if (l2 != null) 14 else 9
        fillRect(c, 0, 144 - h, 160, 144, G.C0)
        PixelFont.drawTextCentered(c, l1, 80, 144 - h + 1, G.C3)
        if (l2 != null) PixelFont.drawTextCentered(c, l2, 80, 144 - h + 8, G.C3)
    }

    // ---------- title screen ----------
    private fun drawTitle(c: Canvas, w: GameWorld) {
        c.drawColor(G.C3)
        border(c, 0, 0, 160, 144, G.C0)
        PixelFont.drawTextCentered(c, "PIXEL", 80, 20, G.C0, 2)
        PixelFont.drawTextCentered(c, "RESTAURANT", 80, 34, G.C0, 2)
        PixelFont.drawTextCentered(c, "GAME BOY EDITION", 80, 54, G.C1)
        val items = arrayOf("NEW GAME", "CONTINUE", "SETTINGS")
        for (i in 0..2) {
            val enabled = i != 1 || w.save.exists()
            val color = if (!enabled) G.C2 else G.C0
            PixelFont.drawTextCentered(c, items[i], 84, 74 + i * 12, color)
            if (w.titleSel == i) PixelFont.drawText(c, ">", 62, 74 + i * 12, G.C0)
        }
        PixelFont.drawTextCentered(c, "A=OK  D-PAD=PILIH", 80, 122, G.C1)
        // dekorasi
        c.drawBitmap(Sprites.TABLE, 12f, 100f, paint)
        c.drawBitmap(Sprites.CUSTOMERS[0][0], 8f, 92f, paint)
        c.drawBitmap(Sprites.CUSTOMERS[1][0], 22f, 92f, paint)
        c.drawBitmap(Sprites.STOVE, 118f, 100f, paint)
        c.drawBitmap(Sprites.CHEF[0], 138f, 92f, paint)
    }
}
