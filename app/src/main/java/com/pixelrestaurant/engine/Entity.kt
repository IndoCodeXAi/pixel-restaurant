package com.pixelrestaurant.engine

import kotlin.math.abs
import kotlin.math.min
import kotlin.math.sign

/** Posisi tile sederhana */
data class P(val x: Int, val y: Int)

/**
 * Basis semua karakter (pemain, pelanggan, karyawan). Bergerak tile-per-tile
 * lewat jalur BFS, posisi pixel diinterpolasi untuk animasi halus.
 */
open class Entity(var tx: Int, var ty: Int) {
    var px: Float = tx * 8f
    var py: Float = ty * 8f
    var path: MutableList<P> = mutableListOf()
        private set
    var speed: Float = 20f          // pixel per detik
    var facing: Int = 0             // 0=turun 1=atas 2=kanan 3=kiri
    var anim: Float = 0f

    val moving: Boolean get() = path.isNotEmpty()

    fun setPath(p: List<P>) {
        path.clear()
        path.addAll(p)
    }

    fun clearPath() {
        path.clear()
    }

    /** Gerak menuju tile berikutnya; return true bila masih bergerak */
    fun updateMove(dt: Float): Boolean {
        if (path.isEmpty()) {
            anim = 0f
            return false
        }
        anim += dt
        val tgt = path[0]
        val txp = tgt.x * 8f
        val typ = tgt.y * 8f
        val dx = txp - px
        val dy = typ - py
        val dist = abs(dx) + abs(dy)
        val step = speed * dt
        if (dist <= step) {
            px = txp; py = typ
            tx = tgt.x; ty = tgt.y
            path.removeAt(0)
            return path.isNotEmpty()
        }
        var rem = step
        if (abs(dx) > 0f) {
            val m = min(abs(dx), rem)
            px += sign(dx) * m
            rem -= m
            facing = if (dx > 0) 2 else 3
        }
        if (rem > 0f && abs(dy) > 0f) {
            val m = min(abs(dy), rem)
            py += sign(dy) * m
            facing = if (dy > 0) 0 else 1
        }
        return true
    }

    fun walkFrame(): Int = if (((anim * 4).toInt() % 2) == 0) 0 else 1
}
