package dev.chronic.app

import android.Manifest
import android.app.Activity
import android.app.AppOpsManager
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Process
import android.provider.Settings
import android.view.ViewGroup
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import dev.chronic.app.domain.ArchiveStatsCalculator
import dev.chronic.app.domain.Derivation
import dev.chronic.app.domain.Granularity
import dev.chronic.app.domain.UsageFact
import dev.chronic.app.domain.WrapPreview
import java.time.ZoneId
import java.util.Locale
import java.util.concurrent.TimeUnit

/**
 * Baremetal initial Activity for Chronically Online Wrapped.
 * Uses pure Android SDK views with zero network permissions to verify usage access
 * and display a lightweight 24-hour UsageStats preview alongside honest coverage status.
 */
class MainActivity : Activity() {

    private lateinit var statusText: TextView
    private lateinit var summaryText: TextView
    private lateinit var appsContainer: LinearLayout
    private lateinit var settingsButton: Button

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(buildContentView())
        renderCurrentState()
    }

    override fun onResume() {
        super.onResume()
        renderCurrentState()
    }

    private fun buildContentView(): ScrollView {
        val density = resources.displayMetrics.density
        val pad = (16 * density).toInt()
        val gap = (12 * density).toInt()

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.parseColor("#0B1120"))
            setPadding(pad, (40 * density).toInt(), pad, pad)
        }

        val title = TextView(this).apply {
            text = getString(R.string.app_name)
            textSize = 24f
            setTypeface(typeface, Typeface.BOLD)
            setTextColor(Color.parseColor("#F8FAFC"))
        }
        val subtitle = TextView(this).apply {
            text = "Archive-first, offline screen-time prototype (no INTERNET permission)"
            textSize = 13f
            setTextColor(Color.parseColor("#94A3B8"))
            setPadding(0, (4 * density).toInt(), 0, gap)
        }

        statusText = TextView(this).apply {
            textSize = 14f
            setTextColor(Color.parseColor("#E2E8F0"))
            background = roundedBox("#1E293B", density)
            setPadding(pad, pad, pad, pad)
        }

        val actionsRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(0, gap, 0, gap)
        }

        settingsButton = Button(this).apply {
            text = getString(R.string.grant_usage_access)
            setOnClickListener { openUsageAccessSettings() }
        }
        val refreshButton = Button(this).apply {
            text = getString(R.string.refresh_stats)
            setOnClickListener { renderCurrentState() }
        }

        val btnParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply {
            marginEnd = (6 * density).toInt()
        }
        val refreshParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply {
            marginStart = (6 * density).toInt()
        }
        actionsRow.addView(settingsButton, btnParams)
        actionsRow.addView(refreshButton, refreshParams)

        summaryText = TextView(this).apply {
            textSize = 15f
            setTextColor(Color.parseColor("#38BDF8"))
            setTypeface(typeface, Typeface.BOLD)
            setPadding(0, (4 * density).toInt(), 0, (8 * density).toInt())
        }

        appsContainer = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = roundedBox("#111827", density)
            setPadding(pad, pad, pad, pad)
        }

        root.addView(title)
        root.addView(subtitle)
        root.addView(statusText)
        root.addView(actionsRow)
        root.addView(summaryText)
        root.addView(appsContainer)

        return ScrollView(this).apply {
            setBackgroundColor(Color.parseColor("#0B1120"))
            addView(root)
        }
    }

    private fun roundedBox(hexColor: String, density: Float): GradientDrawable =
        GradientDrawable().apply {
            setColor(Color.parseColor(hexColor))
            cornerRadius = 12 * density
        }

    private fun renderCurrentState() {
        val granted = hasUsageAccess()
        val hasInternetPerm = checkCallingOrSelfPermission(Manifest.permission.INTERNET) ==
            PackageManager.PERMISSION_GRANTED

        settingsButton.isEnabled = !granted
        statusText.text = buildString {
            appendLine("Usage Access: ${if (granted) "GRANTED" else "NOT GRANTED"}")
            appendLine("INTERNET permission: ${if (hasInternetPerm) "PRESENT" else "ABSENT (offline)"}")
            append("Timezone: ${ZoneId.systemDefault().id}")
        }

        val preview = if (granted) {
            query24hPreview()
        } else {
            ArchiveStatsCalculator.samplePreview()
        }
        renderPreview(preview, granted)
    }

    private fun renderPreview(preview: WrapPreview, granted: Boolean) {
        val prefix = if (preview.isSampleData) "[Sample Data] " else ""
        summaryText.text = "$prefix${preview.windowLabel} • ${ArchiveStatsCalculator.formatDuration(preview.totalDurationMs)} • Coverage: ${preview.coverageStatus} (${preview.measuredDays}/${preview.expectedDays}d)"

        appsContainer.removeAllViews()
        if (preview.topApps.isEmpty()) {
            appsContainer.addView(makeRowText(if (granted) "No usage recorded in the last 24h window." else "Grant Usage Access to read device stats.", "#94A3B8"))
            return
        }

        for ((index, entry) in preview.topApps.take(12).withIndex()) {
            val line = String.format(
                Locale.US,
                "%d. %s — %s (%.1f%%) [%s]",
                index + 1,
                entry.label,
                ArchiveStatsCalculator.formatDuration(entry.durationMs),
                entry.sharePct,
                entry.derivation
            )
            appsContainer.addView(makeRowText(line, "#F1F5F9"))
        }
    }

    private fun makeRowText(content: String, hexColor: String): TextView {
        val padV = (6 * resources.displayMetrics.density).toInt()
        return TextView(this).apply {
            text = content
            textSize = 14f
            setTextColor(Color.parseColor(hexColor))
            setPadding(0, padV, 0, padV)
        }
    }

    private fun hasUsageAccess(): Boolean {
        val appOps = getSystemService(Context.APP_OPS_SERVICE) as? AppOpsManager ?: return false
        @Suppress("DEPRECATION")
        val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            appOps.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), packageName)
        } else {
            appOps.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), packageName)
        }
        return when (mode) {
            AppOpsManager.MODE_ALLOWED -> true
            AppOpsManager.MODE_DEFAULT ->
                checkCallingOrSelfPermission(Manifest.permission.PACKAGE_USAGE_STATS) == PackageManager.PERMISSION_GRANTED
            else -> false
        }
    }

    private fun query24hPreview(): WrapPreview {
        val mgr = getSystemService(Context.USAGE_STATS_SERVICE) as? UsageStatsManager
            ?: return ArchiveStatsCalculator.summarizeWrap(emptyList(), "Last 24h (OS Daily Bucket)", 1)
        val nowMs = System.currentTimeMillis()
        val beginMs = nowMs - TimeUnit.HOURS.toMillis(24)
        val zoneId = ZoneId.systemDefault()
        val stats = runCatching {
            mgr.queryUsageStats(UsageStatsManager.INTERVAL_DAILY, beginMs, nowMs).orEmpty()
        }.getOrElse { emptyList() }

        val facts = stats.filter { it.totalTimeInForeground > 0L }.map { stat ->
            val label = resolveAppLabel(stat.packageName)
            UsageFact(
                source = "android_usagestats_daily",
                subjectId = stat.packageName,
                label = label,
                periodStartMs = stat.firstTimeStamp,
                periodEndMs = stat.lastTimeStamp,
                tzId = zoneId.id,
                granularity = Granularity.DAILY_BUCKET,
                derivation = Derivation.OS_AGGREGATE,
                durationMs = stat.totalTimeInForeground
            )
        }

        return ArchiveStatsCalculator.summarizeWrap(
            facts = facts,
            windowLabel = "Last 24h (OS Daily Bucket)",
            expectedDays = 1,
            zoneId = zoneId,
            isSampleData = false
        )
    }

    private fun resolveAppLabel(pkg: String): String =
        runCatching {
            @Suppress("DEPRECATION")
            val info = packageManager.getApplicationInfo(pkg, 0)
            packageManager.getApplicationLabel(info).toString()
        }.getOrElse { pkg }

    private fun openUsageAccessSettings() {
        val targeted = Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS, Uri.parse("package:$packageName"))
        val fallback = Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS)
        try {
            startActivity(targeted)
        } catch (_: Throwable) {
            runCatching { startActivity(fallback) }
        }
    }
}
