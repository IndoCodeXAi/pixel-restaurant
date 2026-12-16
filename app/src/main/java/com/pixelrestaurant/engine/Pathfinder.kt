package com.pixelrestaurant.engine

import com.pixelrestaurant.restaurant.TileMap

/** Pathfinding BFS di grid tilemap 20x18 (murah dan deterministik) */
object Pathfinder {

    fun findPath(map: TileMap, sx: Int, sy: Int, gx: Int, gy: Int): MutableList<P>? {
        if (!map.inBounds(sx, sy) || !map.inBounds(gx, gy)) return null
        if (sx == gx && sy == gy) return mutableListOf()
        val total = TileMap.MW * TileMap.MH
        val prev = IntArray(total) { -1 }
        val visited = BooleanArray(total)
        val queue = ArrayDeque<Int>()
        val start = sy * TileMap.MW + sx
        val goal = gy * TileMap.MW + gx
        visited[start] = true
        queue.add(start)
        val dx = intArrayOf(0, 0, -1, 1)
        val dy = intArrayOf(-1, 1, 0, 0)
        while (queue.isNotEmpty()) {
            val cur = queue.removeFirst()
            if (cur == goal) break
            val cx = cur % TileMap.MW
            val cy = cur / TileMap.MW
            for (d in 0 until 4) {
                val nx = cx + dx[d]
                val ny = cy + dy[d]
                if (!map.inBounds(nx, ny)) continue
                val ni = ny * TileMap.MW + nx
                if (visited[ni]) continue
                if (ni != goal && !map.walkable(nx, ny)) continue
                visited[ni] = true
                prev[ni] = cur
                queue.add(ni)
            }
        }
        if (!visited[goal]) return null
        val path = mutableListOf<P>()
        var cur = goal
        while (cur != start) {
            path.add(P(cur % TileMap.MW, cur / TileMap.MW))
            cur = prev[cur]
        }
        path.reverse()
        return path
    }
}
