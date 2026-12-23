package dev.chronic.app

import android.content.Context
import android.content.res.Configuration
import android.graphics.Color

/** Dual light/dark visual palette mirroring the Chronic website paper & midnight themes. */
internal data class ChronicPalette(
    val isDark: Boolean,
    val bg: Int,
    val gridLine: Int,
    val card: Int,
    val hero: Int,
    val ink: Int,
    val mutedInk: Int,
    val accent: Int,
    val accentText: Int,
    val rule: Int,
    val shadow: Int,
    val warnBg: Int,
    val warnBorder: Int,
    val warnText: Int,
    val pillBg: Int,
    val printerBody: Int,
    val printerBodyLight: Int,
    val printerBodyDark: Int,
    val printerOutline: Int,
    val lcdBg: Int,
    val lcdGlow: Int,
    val lcdDim: Int,
    val ledIdle: Int,
    val ledBusy: Int,
) {
    companion object {
        const val PREFS = "chronic_prefs"
        const val KEY_DARK = "theme_dark"

        val Light = ChronicPalette(
            isDark = false,
            bg = Color.rgb(246, 244, 232),
            gridLine = Color.argb(40, 36, 38, 71),
            card = Color.rgb(255, 253, 243),
            hero = Color.rgb(233, 234, 255),
            ink = Color.rgb(37, 27, 75),
            mutedInk = Color.argb(196, 37, 27, 75),
            accent = Color.rgb(48, 65, 182),
            accentText = Color.WHITE,
            rule = Color.rgb(175, 178, 216),
            shadow = Color.rgb(48, 65, 182),
            warnBg = Color.rgb(255, 244, 219),
            warnBorder = Color.rgb(188, 122, 24),
            warnText = Color.rgb(112, 68, 8),
            pillBg = Color.rgb(255, 253, 243),
            printerBody = Color.rgb(225, 224, 242),
            printerBodyLight = Color.rgb(244, 243, 255),
            printerBodyDark = Color.rgb(174, 176, 208),
            printerOutline = Color.rgb(37, 27, 75),
            lcdBg = Color.rgb(22, 34, 42),
            lcdGlow = Color.rgb(104, 245, 198),
            lcdDim = Color.argb(90, 104, 245, 198),
            ledIdle = Color.rgb(46, 186, 138),
            ledBusy = Color.rgb(255, 186, 66),
        )

        val Dark = ChronicPalette(
            isDark = true,
            bg = Color.rgb(13, 10, 26),
            gridLine = Color.argb(58, 123, 146, 255),
            card = Color.rgb(24, 19, 46),
            hero = Color.rgb(31, 24, 62),
            ink = Color.rgb(244, 240, 228),
            mutedInk = Color.argb(190, 224, 220, 244),
            accent = Color.rgb(107, 130, 255),
            accentText = Color.rgb(13, 10, 26),
            rule = Color.rgb(66, 58, 112),
            shadow = Color.rgb(107, 130, 255),
            warnBg = Color.rgb(48, 34, 18),
            warnBorder = Color.rgb(242, 178, 72),
            warnText = Color.rgb(255, 218, 140),
            pillBg = Color.rgb(34, 28, 66),
            printerBody = Color.rgb(58, 51, 96),
            printerBodyLight = Color.rgb(88, 79, 138),
            printerBodyDark = Color.rgb(34, 28, 62),
            printerOutline = Color.rgb(12, 9, 24),
            lcdBg = Color.rgb(12, 22, 28),
            lcdGlow = Color.rgb(92, 240, 200),
            lcdDim = Color.argb(85, 92, 240, 200),
            ledIdle = Color.rgb(92, 240, 200),
            ledBusy = Color.rgb(255, 196, 84),
        )

        fun load(context: Context): ChronicPalette {
            val isDark = (context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) ==
                Configuration.UI_MODE_NIGHT_YES
            return if (isDark) Dark else Light
        }
    }
}
