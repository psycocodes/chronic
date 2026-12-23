package dev.chronic.app

import android.animation.ValueAnimator
import android.content.Context
import android.content.res.Configuration
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.DashPathEffect
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.RadialGradient
import android.graphics.Rect
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.Typeface
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.ViewOutlineProvider
import android.view.animation.LinearInterpolator
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import kotlin.math.floor
import kotlin.math.roundToInt

/**
 * Pixel-art thermal receipt printer powered by dedicated light/dark chassis sprites,
 * a grounded contact shadow, redacted black-bar manifest rows, and a 9-patch-split
 * serrated thermal paper strip so zigzag teeth stay sharp at any height.
 *
 * Uses direct ViewGroup positioning (zero setPadding/layoutParams mutation inside onMeasure).
 */
internal class PixelPrinterView(
    private val context: Context,
    private val palette: ChronicPalette,
    private val displayFont: Typeface,
    private val bodyFont: Typeface,
    private val bodyBold: Typeface,
    private val monoFont: Typeface,
    private val sounds: ChronicSounds,
    private val scrollableReceipt: Boolean = false,
) : ViewGroup(context) {

    data class ManifestRow(val label: String, val scope: String? = null, val barWidthDp: Int = 52)

    private val isLandscape =
        context.resources.configuration.orientation == Configuration.ORIENTATION_LANDSCAPE ||
            context.resources.configuration.screenWidthDp >= 640
    private val maxMachineHeightPx = px(if (isLandscape) 138 else 178)

    private val machineView = PixelPrinterMachineView(context, palette, monoFont)
    private val paperClipper: FrameLayout
    private val paperSheet: ThermalPaperLayout
    private val rowsContainer: LinearLayout
    private val barcodeView: BarcodeStripView
    private var printAnimator: ValueAnimator? = null
    private var lcdAnimator: ValueAnimator? = null
    private var pendingStart: Runnable? = null

    init {
        clipChildren = false
        clipToPadding = false

        addView(machineView)

        paperClipper = object : FrameLayout(context) {
            override fun dispatchDraw(canvas: Canvas) {
                val save = canvas.save()
                canvas.clipRect(0, 0, width, height)
                super.dispatchDraw(canvas)
                canvas.restoreToCount(save)
            }
        }.apply {
            clipChildren = true
            clipToPadding = true
            outlineProvider = ViewOutlineProvider.BOUNDS
            clipToOutline = true
        }

        paperSheet = ThermalPaperLayout(context, palette.isDark).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(px(14), px(12), px(14), px(20))
        }

        paperSheet.addView(TextView(context).apply {
            text = "Chronic"
            typeface = displayFont
            textSize = 21f
            setTextColor(PAPER_INK)
            gravity = Gravity.CENTER_HORIZONTAL
            contentDescription = "Chronic receipt manifest"
        })
        paperSheet.addView(TextView(context).apply {
            text = "DATA MANIFEST · REDACTED"
            typeface = monoFont
            textSize = 9.5f
            letterSpacing = 0.08f
            setTextColor(PAPER_ACCENT)
            gravity = Gravity.CENTER_HORIZONTAL
            maxLines = 1
        }, LinearLayout.LayoutParams(-1, -2).apply { topMargin = px(1) })
        paperSheet.addView(
            DashedRuleView(context, Color.argb(120, 37, 27, 75), pxF(1f)),
            LinearLayout.LayoutParams(-1, px(2)).apply { topMargin = px(6) },
        )

        rowsContainer = LinearLayout(context).apply { orientation = LinearLayout.VERTICAL }
        paperSheet.addView(rowsContainer, LinearLayout.LayoutParams(-1, -2).apply { topMargin = px(4) })

        paperSheet.addView(
            DashedRuleView(context, Color.argb(120, 37, 27, 75), pxF(1f)),
            LinearLayout.LayoutParams(-1, px(2)).apply { topMargin = px(6) },
        )

        barcodeView = BarcodeStripView(context, PAPER_INK)
        paperSheet.addView(barcodeView, LinearLayout.LayoutParams(-1, px(22)).apply { topMargin = px(6) })

        paperSheet.addView(TextView(context).apply {
            text = "OPEN WRAP TO UNSEAL"
            typeface = monoFont
            textSize = 9.2f
            letterSpacing = 0.07f
            gravity = Gravity.CENTER_HORIZONTAL
            maxLines = 1
            setTextColor(Color.argb(178, 37, 27, 75))
        }, LinearLayout.LayoutParams(-1, -2).apply { topMargin = px(5) })

        val slotShadow = SlotMouthShadowView(context)
        if (scrollableReceipt) {
            paperClipper.addView(ScrollView(context).apply {
                isVerticalScrollBarEnabled = false
                clipToPadding = false
                addView(paperSheet, FrameLayout.LayoutParams(-1, -2))
            }, FrameLayout.LayoutParams(-1, -1))
        } else {
            paperClipper.addView(paperSheet, FrameLayout.LayoutParams(-1, -2))
        }
        paperClipper.addView(slotShadow, FrameLayout.LayoutParams(-1, px(8), Gravity.TOP))
        addView(paperClipper)
    }

    override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
        val availW = MeasureSpec.getSize(widthMeasureSpec).coerceAtLeast(1)
        val innerW = (availW - paddingLeft - paddingRight).coerceAtLeast(1)
        val m = computeSpriteRect(innerW, maxMachineHeightPx)
        // Reserve a slim shadow tail below the feet when no receipt is visible.
        val machineViewH = m.viewHeight + px(SHADOW_EXTRA_DP)

        machineView.measure(
            MeasureSpec.makeMeasureSpec(innerW, MeasureSpec.EXACTLY),
            MeasureSpec.makeMeasureSpec(machineViewH, MeasureSpec.EXACTLY),
        )

        val slotW = (m.drawW * (SLOT_RIGHT - SLOT_LEFT)).roundToInt().coerceAtLeast(1)
        val slotTop = (m.top + m.drawH * SLOT_TOP).roundToInt()

        val hMode = MeasureSpec.getMode(heightMeasureSpec)
        val hSize = MeasureSpec.getSize(heightMeasureSpec)
        val paperVisible = paperClipper.visibility != View.GONE

        val totalH = if (!paperVisible) {
            paddingTop + machineViewH + paddingBottom
        } else if (scrollableReceipt && hMode != MeasureSpec.UNSPECIFIED) {
            val availForPaper = (hSize - paddingTop - paddingBottom - slotTop).coerceAtLeast(1)
            paperClipper.measure(
                MeasureSpec.makeMeasureSpec(slotW, MeasureSpec.EXACTLY),
                MeasureSpec.makeMeasureSpec(availForPaper, MeasureSpec.EXACTLY),
            )
            hSize
        } else {
            paperClipper.measure(
                MeasureSpec.makeMeasureSpec(slotW, MeasureSpec.EXACTLY),
                MeasureSpec.makeMeasureSpec(0, MeasureSpec.UNSPECIFIED),
            )
            paddingTop + maxOf(machineViewH, slotTop + paperClipper.measuredHeight + px(4)) + paddingBottom
        }

        setMeasuredDimension(availW, totalH)
    }

    override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {
        val innerW = (r - l - paddingLeft - paddingRight).coerceAtLeast(1)
        val m = computeSpriteRect(innerW, maxMachineHeightPx)
        val machineViewH = m.viewHeight + px(SHADOW_EXTRA_DP)

        machineView.layout(paddingLeft, paddingTop, paddingLeft + innerW, paddingTop + machineViewH)

        if (paperClipper.visibility != View.GONE) {
            val slotLeft = paddingLeft + (m.left + m.drawW * SLOT_LEFT).roundToInt()
            val slotTop = paddingTop + (m.top + m.drawH * SLOT_TOP).roundToInt()
            val slotRight = slotLeft + paperClipper.measuredWidth
            val slotBottom = slotTop + paperClipper.measuredHeight
            paperClipper.layout(slotLeft, slotTop, slotRight, slotBottom)
        }
    }

    fun showScanning(statusText: String) {
        cancel()
        paperClipper.visibility = View.GONE
        machineView.setMode(PixelPrinterMachineView.Mode.SCAN, statusText, 0f)
        requestLayout()
        if (!ValueAnimator.areAnimatorsEnabled()) return
        lcdAnimator = ValueAnimator.ofFloat(0f, 1f).apply {
            duration = 1600L
            repeatCount = ValueAnimator.INFINITE
            interpolator = LinearInterpolator()
            addUpdateListener { anim ->
                machineView.setProgress(anim.animatedValue as Float)
            }
            start()
        }
    }

    fun showManifest(rows: List<ManifestRow>, seed: String, animate: Boolean) {
        cancel()
        paperClipper.visibility = View.VISIBLE
        rowsContainer.removeAllViews()
        for (row in rows) {
            val line = LinearLayout(context).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
                setPadding(0, px(2), 0, px(2))
            }
            val labelCol = LinearLayout(context).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
            }
            labelCol.addView(TextView(context).apply {
                text = row.label
                typeface = bodyBold
                textSize = 11.8f
                setTextColor(PAPER_INK)
                maxLines = 1
            })
            row.scope?.let { sc ->
                labelCol.addView(TextView(context).apply {
                    text = "· $sc"
                    typeface = monoFont
                    textSize = 9.5f
                    setTextColor(Color.argb(170, 37, 27, 75))
                    maxLines = 1
                }, LinearLayout.LayoutParams(-2, -2).apply { marginStart = px(5) })
            }
            line.addView(labelCol, LinearLayout.LayoutParams(0, -2, 1f))
            line.addView(
                RedactionBarView(context, PAPER_INK),
                LinearLayout.LayoutParams(px(row.barWidthDp), px(10)).apply { marginStart = px(8) },
            )
            rowsContainer.addView(line)
        }
        barcodeView.setSeed(seed)
        requestLayout()

        if (!animate || !ValueAnimator.areAnimatorsEnabled()) {
            paperSheet.visibility = View.VISIBLE
            paperSheet.translationY = 0f
            machineView.setMode(PixelPrinterMachineView.Mode.READY, "RDY ${rows.size} OK", 1f)
            return
        }

        paperSheet.visibility = View.INVISIBLE
        machineView.setMode(PixelPrinterMachineView.Mode.PRINT, "PRINTING", 0f)
        val startRun = Runnable {
            if (!isAttachedToWindow) return@Runnable
            val fullHeight = paperSheet.height.takeIf { it > 0 } ?: run {
                val availW = paperClipper.width.coerceAtLeast(1)
                paperSheet.measure(
                    MeasureSpec.makeMeasureSpec(availW, MeasureSpec.EXACTLY),
                    MeasureSpec.makeMeasureSpec(0, MeasureSpec.UNSPECIFIED),
                )
                paperSheet.measuredHeight
            }
            val startOffset = -fullHeight.toFloat()
            paperSheet.translationY = startOffset
            paperSheet.visibility = View.VISIBLE
            val durationMs = 1350L
            val steps = 20f
            sounds.playPrint(durationMs)
            printAnimator = ValueAnimator.ofFloat(0f, 1f).apply {
                duration = durationMs
                interpolator = LinearInterpolator()
                addUpdateListener { anim ->
                    val raw = anim.animatedValue as Float
                    val stepped = if (raw >= 0.99f) 1f else floor(raw * steps) / steps
                    paperSheet.translationY = startOffset * (1f - stepped)
                    machineView.setProgress(raw)
                    if (raw >= 1f) {
                        machineView.setMode(PixelPrinterMachineView.Mode.READY, "RDY ${rows.size} OK", 1f)
                        sounds.playReadyChime()
                    }
                }
                start()
            }
        }
        pendingStart = startRun
        paperSheet.post(startRun)
    }

    fun cancel() {
        pendingStart?.let { paperSheet.removeCallbacks(it) }
        pendingStart = null
        printAnimator?.cancel()
        printAnimator = null
        lcdAnimator?.cancel()
        lcdAnimator = null
        sounds.stop()
        paperSheet.visibility = View.VISIBLE
        paperSheet.translationY = 0f
    }

    override fun onDetachedFromWindow() {
        cancel()
        super.onDetachedFromWindow()
    }

    private fun px(dp: Int) = (dp * context.resources.displayMetrics.density).roundToInt()
    private fun pxF(dp: Float) = dp * context.resources.displayMetrics.density

    private data class SpriteMetrics(
        val viewHeight: Int,
        val left: Float,
        val top: Float,
        val drawW: Float,
        val drawH: Float,
    )

    /** Draws grounded ambient shadow, light/dark printer PNG, live LCD, LED halo, and button flash. */
    private class PixelPrinterMachineView(
        context: Context,
        private val palette: ChronicPalette,
        private val monoFont: Typeface,
    ) : View(context) {
        enum class Mode { READY, SCAN, PRINT }

        private var mode = Mode.READY
        private var label = "READY"
        private var progress = 1f
        private val sprite: Bitmap? = try {
            BitmapFactory.decodeResource(
                resources,
                if (palette.isDark) R.drawable.pixel_printer_dark else R.drawable.pixel_printer_light,
            )
        } catch (_: Throwable) {
            null
        }
        private val spritePaint = Paint(Paint.FILTER_BITMAP_FLAG)
        private val shadowPaint = Paint(Paint.ANTI_ALIAS_FLAG)
        private val p = Paint()
        private val glowPaint = Paint(Paint.ANTI_ALIAS_FLAG)
        private val flashPaint = Paint().apply {
            style = Paint.Style.STROKE
            color = Color.argb(210, 255, 255, 255)
        }
        private val textPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = monoFont
            textAlign = Paint.Align.LEFT
        }
        private val rect = RectF()
        private val dst = RectF()
        private val shadowRect = RectF()
        private var lastShadowKey = ""

        fun setMode(next: Mode, status: String, prog: Float) {
            mode = next
            label = status
            progress = prog
            invalidate()
        }

        fun setProgress(prog: Float) {
            progress = prog
            invalidate()
        }

        override fun onDraw(canvas: Canvas) {
            val w = width.coerceAtLeast(1)
            val shadowExtra = (SHADOW_EXTRA_DP * resources.displayMetrics.density).roundToInt()
            val spriteH = (height - shadowExtra).coerceAtLeast(1)
            val m = computeSpriteRect(w, spriteH)
            val jitterY = if (mode == Mode.PRINT && ((progress * 20f).toInt() % 2 == 1)) {
                resources.displayMetrics.density * 0.8f
            } else {
                0f
            }

            // Grounded contact shadow resting beneath the printer chassis & feet.
            val shCx = m.left + m.drawW * 0.5f
            val shCy = m.top + m.drawH * 0.99f
            val shRx = m.drawW * 0.52f
            val shRy = m.drawH * 0.085f
            val shadowKey = "$shCx:$shCy:$shRx:$shRy"
            if (shadowKey != lastShadowKey) {
                lastShadowKey = shadowKey
                val alpha = if (palette.isDark) 165 else 68
                val baseColor = if (palette.isDark) Color.rgb(0, 0, 0) else Color.rgb(37, 27, 75)
                shadowPaint.shader = RadialGradient(
                    shCx, shCy, shRx,
                    intArrayOf(
                        Color.argb(alpha, Color.red(baseColor), Color.green(baseColor), Color.blue(baseColor)),
                        Color.argb(alpha / 3, Color.red(baseColor), Color.green(baseColor), Color.blue(baseColor)),
                        Color.argb(0, Color.red(baseColor), Color.green(baseColor), Color.blue(baseColor)),
                    ),
                    floatArrayOf(0f, 0.62f, 1f),
                    Shader.TileMode.CLAMP,
                )
            }
            shadowRect.set(shCx - shRx, shCy - shRy, shCx + shRx, shCy + shRy)
            canvas.save()
            canvas.scale(1f, shRy / shRx, shCx, shCy)
            canvas.drawCircle(shCx, shCy, shRx, shadowPaint)
            canvas.restore()

            dst.set(m.left, m.top + jitterY, m.left + m.drawW, m.top + m.drawH + jitterY)
            val bmp = sprite
            if (bmp != null) {
                canvas.drawBitmap(bmp, null, dst, spritePaint)
            } else {
                p.color = palette.printerBody
                canvas.drawRect(dst, p)
            }

            // LCD interior overlay aligned to the 1034x583 sprite.
            val lcdL = m.left + m.drawW * LCD_LEFT
            val lcdT = m.top + jitterY + m.drawH * LCD_TOP
            val lcdR = m.left + m.drawW * LCD_RIGHT
            val lcdB = m.top + jitterY + m.drawH * LCD_BOTTOM
            val lcdW = lcdR - lcdL
            val lcdH = lcdB - lcdT

            val padX = lcdW * 0.068f
            textPaint.color = palette.lcdGlow
            textPaint.textSize = lcdH * 0.36f
            canvas.drawText(label, lcdL + padX, lcdT + lcdH * 0.45f, textPaint)

            val totalSegs = 10
            val segAreaW = lcdW - padX * 2f
            val step = segAreaW / totalSegs
            val litSegs = when (mode) {
                Mode.READY -> totalSegs
                Mode.PRINT -> (progress * totalSegs).toInt().coerceIn(0, totalSegs)
                Mode.SCAN -> -1
            }
            val sweepPos = (progress * totalSegs).toInt() % totalSegs
            val segTop = lcdB - lcdH * 0.31f
            val segBottom = lcdB - lcdH * 0.14f
            for (s in 0 until totalSegs) {
                val isLit = if (mode == Mode.SCAN) {
                    s == sweepPos || s == (sweepPos + 1) % totalSegs
                } else {
                    s < litSegs
                }
                p.color = if (isLit) palette.lcdGlow else palette.lcdDim
                val sx = lcdL + padX + s * step
                rect.set(sx, segTop, sx + step * 0.72f, segBottom)
                canvas.drawRect(rect, p)
            }

            // Status LED socket: steady mint when ready, blinking amber when busy.
            val ledL = m.left + m.drawW * LED_LEFT
            val ledT = m.top + jitterY + m.drawH * LED_TOP
            val ledR = m.left + m.drawW * LED_RIGHT
            val ledB = m.top + jitterY + m.drawH * LED_BOTTOM
            val blinkOn = mode == Mode.READY || (progress * 8f).toInt() % 2 == 0
            if (blinkOn) {
                val ledColor = if (mode == Mode.READY) palette.ledIdle else palette.ledBusy
                glowPaint.color = Color.argb(
                    if (palette.isDark) 90 else 65,
                    Color.red(ledColor), Color.green(ledColor), Color.blue(ledColor),
                )
                val halo = (ledR - ledL) * 0.45f
                rect.set(ledL - halo, ledT - halo, ledR + halo, ledB + halo)
                canvas.drawRoundRect(rect, halo, halo, glowPaint)
                p.color = ledColor
                rect.set(ledL, ledT, ledR, ledB)
                canvas.drawRect(rect, p)
            }

            if (mode == Mode.PRINT && progress < 0.14f) {
                flashPaint.strokeWidth = (m.drawW * 0.004f).coerceAtLeast(1.5f)
                rect.set(
                    m.left + m.drawW * BTN_BLUE_LEFT,
                    m.top + jitterY + m.drawH * BTN_BLUE_TOP,
                    m.left + m.drawW * BTN_BLUE_RIGHT,
                    m.top + jitterY + m.drawH * BTN_BLUE_B,
                )
                canvas.drawRect(rect, flashPaint)
            }
        }
    }

    /** Crisp classified-style ink redaction bar hiding the real usage number until wrap opens. */
    private class RedactionBarView(context: Context, inkColor: Int) : View(context) {
        private val barPaint = Paint().apply { color = inkColor }
        private val capPaint = Paint().apply { color = Color.argb(120, Color.red(inkColor), Color.green(inkColor), Color.blue(inkColor)) }
        override fun onDraw(canvas: Canvas) {
            val w = width.toFloat()
            val h = height.toFloat()
            if (w <= 0f || h <= 0f) return
            val inset = h * 0.08f
            canvas.drawRect(0f, inset, w, h - inset, barPaint)
            // Subtle pixel notch at the right tip for an authentic ink-stamp redaction look.
            canvas.drawRect(w - 2f, 0f, w, inset, capPaint)
        }
    }

    /** Soft vertical shadow directly beneath the metallic serrated tear teeth. */
    private class SlotMouthShadowView(context: Context) : View(context) {
        private val paint = Paint()
        override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
            if (h > 0) {
                paint.shader = LinearGradient(
                    0f, 0f, 0f, h.toFloat(),
                    intArrayOf(Color.argb(145, 10, 8, 22), Color.argb(0, 10, 8, 22)),
                    null,
                    Shader.TileMode.CLAMP,
                )
            }
        }
        override fun onDraw(canvas: Canvas) {
            if (width > 0 && height > 0) {
                canvas.drawRect(0f, 0f, width.toFloat(), height.toFloat(), paint)
            }
        }
    }

    /** Textured thermal receipt paper split vertically so the 8px bottom zigzag teeth stay sharp at any height. */
    private class ThermalPaperLayout(
        context: Context,
        private val isDarkTheme: Boolean,
    ) : LinearLayout(context) {
        private val paperBitmap: Bitmap? = try {
            BitmapFactory.decodeResource(resources, R.drawable.receipt_paper)
        } catch (_: Throwable) {
            null
        }
        private val bitmapPaint = Paint(Paint.FILTER_BITMAP_FLAG)
        private val fallbackPaint = Paint().apply { color = Color.rgb(252, 249, 240) }
        private val edgePaint = Paint().apply {
            style = Paint.Style.STROKE
            color = Color.argb(if (isDarkTheme) 24 else 52, 37, 27, 75)
            strokeWidth = resources.displayMetrics.density * 0.8f
        }
        private val bodySrc = paperBitmap?.let { Rect(0, 0, it.width, (it.height - TEETH_SRC_PX).coerceAtLeast(1)) }
        private val teethSrc = paperBitmap?.let { Rect(0, (it.height - TEETH_SRC_PX).coerceAtLeast(0), it.width, it.height) }
        private val bodyDst = RectF()
        private val teethDst = RectF()

        init {
            setWillNotDraw(false)
        }

        override fun onDraw(canvas: Canvas) {
            val w = width.toFloat()
            val h = height.toFloat()
            if (w <= 0f || h <= 0f) return
            val bmp = paperBitmap
            if (bmp != null && bmp.width > 0 && bmp.height > TEETH_SRC_PX && bodySrc != null && teethSrc != null) {
                val teethH = (w * TEETH_SRC_PX / bmp.width.toFloat()).coerceAtMost(h * 0.35f)
                val bodyH = (h - teethH).coerceAtLeast(0f)
                bodyDst.set(0f, 0f, w, bodyH)
                teethDst.set(0f, bodyH, w, h)
                canvas.drawBitmap(bmp, bodySrc, bodyDst, bitmapPaint)
                canvas.drawBitmap(bmp, teethSrc, teethDst, bitmapPaint)
                canvas.drawLine(0.5f, 0f, 0.5f, bodyH, edgePaint)
                canvas.drawLine(w - 0.5f, 0f, w - 0.5f, bodyH, edgePaint)
            } else {
                canvas.drawRect(0f, 0f, w, h, fallbackPaint)
            }
            super.onDraw(canvas)
        }
    }

    private class DashedRuleView(context: Context, color: Int, strokePx: Float) : View(context) {
        private val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            this.color = color
            strokeWidth = strokePx
            style = Paint.Style.STROKE
            pathEffect = DashPathEffect(floatArrayOf(strokePx * 4f, strokePx * 3f), 0f)
        }
        private val path = android.graphics.Path()
        override fun onDraw(canvas: Canvas) {
            val y = height * 0.5f
            path.reset()
            path.moveTo(0f, y)
            path.lineTo(width.toFloat(), y)
            canvas.drawPath(path, paint)
        }
    }

    private class BarcodeStripView(context: Context, color: Int) : View(context) {
        private val paint = Paint().apply { this.color = color }
        private var hash = 0x3A5C91
        fun setSeed(seed: String) {
            hash = seed.hashCode().takeIf { it != 0 } ?: 0x3A5C91
            invalidate()
        }
        override fun onDraw(canvas: Canvas) {
            val w = width.toFloat()
            val h = height.toFloat()
            if (w <= 0f || h <= 0f) return
            val modules = 54
            val unit = (w * 0.82f) / modules
            var x = (w - unit * modules) * 0.5f
            var state = hash
            for (i in 0 until modules) {
                state = state * 1664525 + 1013904223
                val draw = i < 3 || i >= modules - 3 || (i in 25..28) || ((state ushr 28) and 1) == 1
                if (draw) {
                    val barH = if (i < 3 || i >= modules - 3 || i in 25..28) h else h * 0.82f
                    canvas.drawRect(x, 0f, x + unit * 0.72f, barH, paint)
                }
                x += unit
            }
        }
    }

    companion object {
        private const val SPRITE_ASPECT = 1034f / 583f
        private const val SHADOW_EXTRA_DP = 10
        private const val LCD_LEFT = 0.1112f
        private const val LCD_TOP = 0.4820f
        private const val LCD_RIGHT = 0.4033f
        private const val LCD_BOTTOM = 0.6467f
        private const val LED_LEFT = 0.6850f
        private const val LED_TOP = 0.5550f
        private const val LED_RIGHT = 0.7020f
        private const val LED_BOTTOM = 0.5840f
        private const val BTN_BLUE_LEFT = 0.7495f
        private const val BTN_BLUE_TOP = 0.5180f
        private const val BTN_BLUE_RIGHT = 0.8075f
        private const val BTN_BLUE_B = 0.6209f
        private const val SLOT_LEFT = 0.148f
        private const val SLOT_RIGHT = 0.852f
        private const val SLOT_TOP = 0.770f
        private const val TEETH_SRC_PX = 10

        private val PAPER_INK = Color.rgb(37, 27, 75)
        private val PAPER_ACCENT = Color.rgb(48, 65, 182)

        private fun computeSpriteRect(availW: Int, maxH: Int): SpriteMetrics {
            val naturalH = (availW / SPRITE_ASPECT).roundToInt()
            val viewH = minOf(naturalH, maxH).coerceAtLeast(1)
            var drawH = viewH.toFloat()
            var drawW = drawH * SPRITE_ASPECT
            if (drawW > availW) {
                drawW = availW.toFloat()
                drawH = drawW / SPRITE_ASPECT
            }
            val left = (availW - drawW) * 0.5f
            val top = viewH - drawH
            return SpriteMetrics(viewH, left, top, drawW, drawH)
        }
    }
}
