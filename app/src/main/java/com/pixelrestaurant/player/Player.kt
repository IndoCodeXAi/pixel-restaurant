package com.pixelrestaurant.player

import com.pixelrestaurant.engine.Btn
import com.pixelrestaurant.engine.Entity
import com.pixelrestaurant.engine.Input
import com.pixelrestaurant.engine.P

/** Karakter pemain: pemilik restoran */
class Player(tx: Int, ty: Int) : Entity(tx, ty) {
    init { speed = 26f }

    fun update(dt: Float, w: com.pixelrestaurant.game.GameWorld, input: Input) {
        if (!moving) {
            var dx = 0
            var dy = 0
            if (input.down[Btn.UP.ordinal]) { dy = -1; facing = 1 }
            else if (input.down[Btn.DOWN.ordinal]) { dy = 1; facing = 0 }
            else if (input.down[Btn.LEFT.ordinal]) { dx = -1; facing = 3 }
            else if (input.down[Btn.RIGHT.ordinal]) { dx = 1; facing = 2 }
            if ((dx != 0 || dy != 0) && w.map.walkable(tx + dx, ty + dy)) {
                setPath(listOf(P(tx + dx, ty + dy)))
            }
        }
        updateMove(dt)
    }
}
