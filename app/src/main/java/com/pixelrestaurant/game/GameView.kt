package com.pixelrestaurant.game

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.view.MotionEvent
import android.view.SurfaceHolder
import android.view.SurfaceView
import com.pixelrestaurant.engine.Btn
import com.pixelrestaurant.engine.G
import com.pixelrestaurant.engine.GameRenderer
import com.pixelrestaurant.engine.Input
import com.pixelrestaurant.engine.PixelFont
import kotlin.math.abs
import kotlin.math.hypot

/**
 * SurfaceView game: canvas virtual 160x144 di-scale integer di atas layar,
 * strip kontrol gaya Game Boy di bawah (D-Pad, A, B, START, SELECT).
 */
class GameView(context: Context) : SurfaceView(context), SurfaceHolder.Callback, Runnable {

    val world = GameWorld(context)
    private val input = Input()
    private val renderer = GameRenderer()
    private var frame: Bitmap = Bitmap.createBitmap(G.SCREEN_W, G.SCREEN_H, Bitmap.Config.ARGB_8888)
    private var fCanvas = Canvas(frame)
    private val paint = Paint()

    private var running = false
    private var thread: Thread? = null

    private var scale = 1
    private var offX = 0
    private var offY = 0
    private var screenW = 1
    private var screenH = 1

    private var dpadCX = 100f
    private var dpadCY = 100f
    private var dpadR = 100f
    private var ax = 0f
    private var ay = 0f
    private var bx = 0f
    private var by = 0f
    private var btnR = 50f
    private val startRect = RectF()
    private val selectRect = RectF()

    private enum class Zone { DPAD, A, B, START, SELECT }
    private val pointers = HashMap<Int, Zone>()
    private val pointerDirs = HashMap<Int, IntArray>()

    init {
        holder.addCallback(this)
        isFocusable = true
        isFocusableInTouchMode = true
    }

    // ---------------- lifecycle ----------------

    fun resume() {
        if (running) return
        running = true
        thread = Thread(this, "game-loop")
        thread?.start()
    }

    fun pause() {
        running = false
        val t = thread
        thread = null
        try { t?.join(2000) } catch (_: Exception) {}
        // autosave diam-diam saat keluar
        try { world.save.save() } catch (_: Exception) {}
    }

    override fun surfaceCreated(holder: SurfaceHolder) {
        resume()
    }

    override fun surfaceChanged(holder: SurfaceHolder, format: Int, width: Int, height: Int) {
        screenW = width
        screenH = height
        layout(width, height)
    }

    override fun surfaceDestroyed(holder: SurfaceHolder) {
        pause()
    }

    // ---------------- loop ----------------

    override fun run() {
        val stepNanos = 1_000_000_000L / G.LOGIC_FPS
        var last = System.nanoTime()
        while (running) {
            val now = System.nanoTime()
            val elapsed = now - last
            if (elapsed >= stepNanos) {
                last = if (elapsed > stepNanos * 4) now else last + stepNanos
                input.beginFrame()
                world.update(G.LOGIC_DT, input)
                render()
            } else {
                try { Thread.sleep(2) } catch (_: Exception) {}
            }
        }
    }

    private fun render() {
        if (!holder.surface.isValid) return
        fCanvas.drawColor(G.C0)
        renderer.draw(fCanvas, world)
        val canvas = try { holder.lockCanvas() } catch (_: Exception) { null } ?: return
        try {
            canvas.drawColor(Color.BLACK)
            paint.isFilterBitmap = false
            canvas.save()
            canvas.translate(offX.toFloat(), offY.toFloat())
            canvas.scale(scale.toFloat(), scale.toFloat())
            canvas.drawBitmap(frame, 0f, 0f, paint)
            canvas.restore()
            drawControls(canvas)
        } finally {
            try { holder.unlockCanvasAndPost(canvas) } catch (_: Exception) {}
        }
    }

    // ---------------- layout kontrol ----------------

    private fun layout(w: Int, h: Int) {
        var s = minOf(w / G.SCREEN_W, (h * 2 / 3) / G.SCREEN_H)
        if (s < 1) s = 1
        scale = s
        offX = (w - G.SCREEN_W * s) / 2
        offY = 0

        val ctrlTop = G.SCREEN_H * s
        val ctrlH = h - ctrlTop
        if (ctrlH < 40) {
            // layar sangat pendek: kontrol overlay di bawah
            dpadR = h * 0.10f
            dpadCX = w * 0.11f
            dpadCY = h * 0.88f
            btnR = dpadR * 0.42f
            ax = w * 0.92f; ay = h * 0.85f
            bx = w * 0.80f; by = h * 0.92f
            startRect.set(w * 0.32f, h * 0.86f, w * 0.32f + w * 0.15f, h * 0.86f + dpadR * 0.5f)
            selectRect.set(w * 0.32f, h * 0.93f, w * 0.32f + w * 0.15f, h * 0.93f + dpadR * 0.5f)
            return
        }
        dpadR = minOf(ctrlH * 0.40f, w * 0.16f).coerceAtLeast(50f)
        dpadCX = dpadR + w * 0.05f
        dpadCY = ctrlTop + ctrlH * 0.5f
        btnR = dpadR * 0.42f
        ax = w - btnR - w * 0.05f
        ay = ctrlTop + ctrlH * 0.26f
        bx = ax - btnR * 2.6f
        by = ctrlTop + ctrlH * 0.68f
        val pw = w * 0.17f
        val ph = dpadR * 0.42f
        startRect.set(w * 0.36f, ctrlTop + ctrlH * 0.22f, w * 0.36f + pw, ctrlTop + ctrlH * 0.22f + ph)
        selectRect.set(w * 0.36f, ctrlTop + ctrlH * 0.62f, w * 0.36f + pw, ctrlTop + ctrlH * 0.62f + ph)
    }

    // ---------------- render kontrol ----------------

    private fun drawControls(canvas: Canvas) {
        val p = Paint(Paint.ANTI_ALIAS_FLAG)
        p.style = Paint.Style.FILL
        val ts = (scale * 1.2f).toInt().coerceAtLeast(2)

        // D-Pad
        p.color = 0xFF2C3A1E.toInt()
        canvas.drawCircle(dpadCX, dpadCY, dpadR, p)
        p.color = 0xFF4B6B33.toInt()
        val rr = dpadR * 0.60f
        canvas.drawRect(dpadCX - rr, dpadCY - dpadR * 0.92f, dpadCX + rr, dpadCY + dpadR * 0.92f, p)
        canvas.drawRect(dpadCX - dpadR * 0.92f, dpadCY - rr, dpadCX + dpadR * 0.92f, dpadCY + rr, p)
        p.color = 0xFF8BAC0F.toInt()
        PixelFont.drawText(canvas, "^", (dpadCX - 3 * ts).toInt(), (dpadCY - dpadR * 0.85f).toInt(), p.color, ts)
        PixelFont.drawText(canvas, "V", (dpadCX - 3 * ts).toInt(), (dpadCY + dpadR * 0.85f - 6 * ts).toInt(), p.color, ts)
        PixelFont.drawText(canvas, "<", (dpadCX - dpadR * 0.85f).toInt(), (dpadCY - 3 * ts).toInt(), p.color, ts)
        PixelFont.drawText(canvas, ">", (dpadCX + dpadR * 0.85f - 4 * ts).toInt(), (dpadCY - 3 * ts).toInt(), p.color, ts)

        // tombol A & B
        p.color = 0xFF2C3A1E.toInt()
        canvas.drawCircle(ax, ay, btnR, p)
        canvas.drawCircle(bx, by, btnR, p)
        p.color = 0xFF8BAC0F.toInt()
        PixelFont.drawText(canvas, "A", (ax - 2 * ts).toInt(), (ay - 3 * ts).toInt(), p.color, ts)
        PixelFont.drawText(canvas, "B", (bx - 2 * ts).toInt(), (by - 3 * ts).toInt(), p.color, ts)

        // START & SELECT
        p.color = 0xFF2C3A1E.toInt()
        canvas.drawRoundRect(startRect, 14f, 14f, p)
        canvas.drawRoundRect(selectRect, 14f, 14f, p)
        p.color = 0xFF6B8E23.toInt()
        val sTxt = "START"
        val selTxt = "SELECT"
        PixelFont.drawText(canvas, sTxt,
            (startRect.centerX() - PixelFont.width(sTxt) * ts / 2).toInt(),
            (startRect.centerY() - 3 * ts).toInt(), p.color, ts)
        PixelFont.drawText(canvas, selTxt,
            (selectRect.centerX() - PixelFont.width(selTxt) * ts / 2).toInt(),
            (selectRect.centerY() - 3 * ts).toInt(), p.color, ts)
    }

    // ---------------- input sentuh ----------------

    private fun hitZone(x: Float, y: Float): Zone? {
        if (hypot(x - dpadCX, y - dpadCY) <= dpadR * 1.15f) return Zone.DPAD
        if (hypot(x - ax, y - ay) <= btnR * 1.35f) return Zone.A
        if (hypot(x - bx, y - by) <= btnR * 1.35f) return Zone.B
        val m = btnR
        if (x >= startRect.left - m && x <= startRect.right + m &&
            y >= startRect.top - m && y <= startRect.bottom + m) return Zone.START
        if (x >= selectRect.left - m && x <= selectRect.right + m &&
            y >= selectRect.top - m && y <= selectRect.bottom + m) return Zone.SELECT
        return null
    }

    private fun updateDpad(id: Int, x: Float, y: Float) {
        val dx = x - dpadCX
        val dy = y - dpadCY
        val dirs = IntArray(4) // UP, DOWN, LEFT, RIGHT
        if (hypot(dx, dy) < dpadR) {
            val th = dpadR * 0.25f
            if (dy < -th) dirs[0] = 1
            if (dy > th) dirs[1] = 1
            if (dx < -th) dirs[2] = 1
            if (dx > th) dirs[3] = 1
            if (dirs[0] + dirs[1] + dirs[2] + dirs[3] == 0) {
                if (abs(dx) > abs(dy)) { if (dx < 0) dirs[2] = 1 else dirs[3] = 1 }
                else { if (dy < 0) dirs[0] = 1 else dirs[1] = 1 }
            }
        }
        pointerDirs[id] = dirs
        input.release(Btn.UP)
        input.release(Btn.DOWN)
        input.release(Btn.LEFT)
        input.release(Btn.RIGHT)
        for (d in pointerDirs.values) applyDirs(d)
    }

    private fun applyDirs(d: IntArray) {
        if (d[0] == 1) input.press(Btn.UP)
        if (d[1] == 1) input.press(Btn.DOWN)
        if (d[2] == 1) input.press(Btn.LEFT)
        if (d[3] == 1) input.press(Btn.RIGHT)
    }

    override fun onTouchEvent(event: MotionEvent): Boolean {
        when (event.actionMasked) {
            MotionEvent.ACTION_DOWN, MotionEvent.ACTION_POINTER_DOWN -> {
                val i = event.actionIndex
                val id = event.getPointerId(i)
                val zone = hitZone(event.getX(i), event.getY(i))
                if (zone != null) {
                    pointers[id] = zone
                    when (zone) {
                        Zone.DPAD -> updateDpad(id, event.getX(i), event.getY(i))
                        Zone.A -> input.press(Btn.A)
                        Zone.B -> input.press(Btn.B)
                        Zone.START -> input.press(Btn.START)
                        Zone.SELECT -> input.press(Btn.SELECT)
                    }
                }
            }
            MotionEvent.ACTION_MOVE -> {
                for (i in 0 until event.pointerCount) {
                    val id = event.getPointerId(i)
                    if (pointers[id] == Zone.DPAD) updateDpad(id, event.getX(i), event.getY(i))
                }
            }
            MotionEvent.ACTION_UP, MotionEvent.ACTION_POINTER_UP -> {
                val i = if (event.actionMasked == MotionEvent.ACTION_UP) 0 else event.actionIndex
                val id = event.getPointerId(i)
                val zone = pointers[id]
                if (zone == Zone.DPAD) {
                    pointerDirs.remove(id)
                    input.release(Btn.UP)
                    input.release(Btn.DOWN)
                    input.release(Btn.LEFT)
                    input.release(Btn.RIGHT)
                    for (d in pointerDirs.values) applyDirs(d)
                } else if (zone != null) {
                    when (zone) {
                        Zone.A -> input.release(Btn.A)
                        Zone.B -> input.release(Btn.B)
                        Zone.START -> input.release(Btn.START)
                        Zone.SELECT -> input.release(Btn.SELECT)
                        else -> {}
                    }
                }
                pointers.remove(id)
            }
            MotionEvent.ACTION_CANCEL -> {
                pointers.clear()
                pointerDirs.clear()
                input.releaseAll()
            }
        }
        return true
    }
}
