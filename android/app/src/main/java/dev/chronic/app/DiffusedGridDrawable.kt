package dev.chronic.app

import android.graphics.Canvas
import android.graphics.Color
import android.graphics.ColorFilter
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.PixelFormat
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.RadialGradient
import android.graphics.Shader
import android.graphics.drawable.Drawable

/** Graph-paper background (light or dark) whose grid lines diffuse smoothly toward the edges. */
internal class DiffusedGridDrawable(
    private val density: Float,
    private val palette: ChronicPalette,
    private val cellDp: Float = 22f,
) : Drawable() {

    private val bgPaint = Paint().apply { color = palette.bg }
    private val linePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = palette.gridLine
        strokeWidth = (1f * density).coerceAtLeast(1f)
    }
    private val radialMask = Paint().apply {
        xfermode = PorterDuffXfermode(PorterDuff.Mode.DST_IN)
    }
    private val verticalMask = Paint().apply {
        xfermode = PorterDuffXfermode(PorterDuff.Mode.DST_IN)
    }

    override fun draw(canvas: Canvas) {
        val b = bounds
        val w = b.width().toFloat()
        val h = b.height().toFloat()
        if (w <= 0f || h <= 0f) return

        canvas.drawRect(b, bgPaint)

        val step = (cellDp * density).coerceAtLeast(12f)
        val layer = canvas.saveLayer(b.left.toFloat(), b.top.toFloat(), b.right.toFloat(), b.bottom.toFloat(), null)

        var x = b.left.toFloat()
        while (x <= b.right) {
            canvas.drawLine(x, b.top.toFloat(), x, b.bottom.toFloat(), linePaint)
            x += step
        }
        var y = b.top.toFloat()
        while (y <= b.bottom) {
            canvas.drawLine(b.left.toFloat(), y, b.right.toFloat(), y, linePaint)
            y += step
        }

        radialMask.shader = RadialGradient(
            b.left + w * 0.5f,
            b.top + h * 0.34f,
            maxOf(w, h) * 0.78f,
            intArrayOf(
                Color.argb(255, 0, 0, 0),
                Color.argb(195, 0, 0, 0),
                Color.argb(58, 0, 0, 0),
                Color.argb(0, 0, 0, 0),
            ),
            floatArrayOf(0f, 0.42f, 0.78f, 1f),
            Shader.TileMode.CLAMP,
        )
        canvas.drawRect(b, radialMask)

        verticalMask.shader = LinearGradient(
            0f, b.top.toFloat(),
            0f, b.bottom.toFloat(),
            intArrayOf(
                Color.argb(205, 0, 0, 0),
                Color.argb(255, 0, 0, 0),
                Color.argb(215, 0, 0, 0),
                Color.argb(28, 0, 0, 0),
            ),
            floatArrayOf(0f, 0.14f, 0.68f, 1f),
            Shader.TileMode.CLAMP,
        )
        canvas.drawRect(b, verticalMask)
        canvas.restoreToCount(layer)
    }

    override fun setAlpha(alpha: Int) {
        bgPaint.alpha = alpha
        linePaint.alpha = alpha
        invalidateSelf()
    }

    override fun setColorFilter(colorFilter: ColorFilter?) {
        bgPaint.colorFilter = colorFilter
        linePaint.colorFilter = colorFilter
        invalidateSelf()
    }

    @Deprecated("Deprecated in Java")
    override fun getOpacity(): Int = PixelFormat.TRANSLUCENT
}
