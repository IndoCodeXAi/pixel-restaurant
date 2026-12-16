package com.pixelrestaurant.employees

import com.pixelrestaurant.cooking.CounterSlot
import com.pixelrestaurant.cooking.Stove
import com.pixelrestaurant.cooking.Ticket
import com.pixelrestaurant.customers.Customer
import com.pixelrestaurant.engine.Entity
import com.pixelrestaurant.engine.Pathfinder
import com.pixelrestaurant.engine.P
import com.pixelrestaurant.game.GameWorld

/** Peran karyawan yang bisa direkrut + gaji harian */
enum class StaffRole(val label: String, val salary: Long) {
    CHEF("Koki", 45_000L),
    WAITER("Pelayan", 30_000L),
    CASHIER("Kasir", 25_000L)
}

/**
 * NPC karyawan dengan AI sederhana:
 * Koki memasak tiket di kompor, pelayan mengantar makanan & mencatat pesanan,
 * kasir melayani pembayaran. Level karyawan mempercepat kerjanya.
 */
class Employee(val role: StaffRole, tx: Int, ty: Int) : Entity(tx, ty) {

    var level = 1

    private var task = 0 // 0=idle, 1=pergi masak, 2=pergi antar, 3=pergi catat pesanan
    private var targetTicket: Ticket? = null
    private var targetSlot: CounterSlot? = null
    private var targetCustomer: Customer? = null
    private var targetStove: Stove? = null

    init { speed = 18f }

    fun update(dt: Float, w: GameWorld) {
        if (moving) {
            updateMove(dt)
            return
        }
        if (task != 0) {
            val t = task
            task = 0
            when (t) {
                1 -> {
                    val ticket = targetTicket
                    val stove = targetStove
                    if (ticket != null && stove != null) w.startCooking(ticket, stove)
                }
                2 -> {
                    val slot = targetSlot
                    val cust = targetCustomer
                    if (slot != null && cust != null) w.deliverFood(slot, cust)
                }
                3 -> {
                    val cust = targetCustomer
                    if (cust != null) w.takeOrder(cust)
                }
            }
            targetTicket = null; targetSlot = null; targetCustomer = null; targetStove = null
        }
        think(w)
        updateMove(dt)
    }

    private fun goHome(w: GameWorld) {
        val home = w.employeeHomeTile(role)
        if (home != null && (tx != home.x || ty != home.y)) {
            val path = Pathfinder.findPath(w.map, tx, ty, home.x, home.y)
            if (path != null) setPath(path)
        }
    }

    private fun think(w: GameWorld) {
        when (role) {
            StaffRole.CHEF -> {
                val ticket = w.nextTicketToCook()
                if (ticket != null) {
                    val stove = w.freeStove()
                    if (stove != null) {
                        val spot = w.adjacentFreeTile(stove.furn, tx, ty)
                        if (spot != null) {
                            val path = Pathfinder.findPath(w.map, tx, ty, spot.x, spot.y)
                            if (path != null) {
                                targetTicket = ticket
                                targetStove = stove
                                task = 1
                                setPath(path)
                                return
                            }
                        }
                    }
                }
                goHome(w)
            }
            StaffRole.WAITER -> {
                // prioritas: antar makanan siap
                val ready = w.readyDelivery()
                if (ready != null) {
                    val slot = ready.first
                    val cust = ready.second
                    val path = Pathfinder.findPath(w.map, tx, ty, cust.seat.x, cust.seat.y)
                    if (path != null) {
                        targetSlot = slot
                        targetCustomer = cust
                        task = 2
                        setPath(path)
                        return
                    }
                }
                // catat pesanan pelanggan
                val ordering = w.customerNeedingOrder()
                if (ordering != null) {
                    val path = Pathfinder.findPath(w.map, tx, ty, ordering.seat.x, ordering.seat.y)
                    if (path != null) {
                        targetCustomer = ordering
                        task = 3
                        setPath(path)
                        return
                    }
                }
                goHome(w)
            }
            StaffRole.CASHIER -> {
                val stand = w.cashierStandTile()
                if (stand != null && (tx != stand.x || ty != stand.y)) {
                    val path = Pathfinder.findPath(w.map, tx, ty, stand.x, stand.y)
                    if (path != null) setPath(path)
                }
            }
        }
    }
}
