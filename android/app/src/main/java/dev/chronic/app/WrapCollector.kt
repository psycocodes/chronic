package dev.chronic.app

import android.app.usage.NetworkStats
import android.app.usage.NetworkStatsManager
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.net.ConnectivityManager
import android.os.Build
import dev.chronic.app.replay.RawUsageEventItem
import dev.chronic.app.replay.SessionReplayEngine
import org.json.JSONArray
import org.json.JSONObject
import java.security.SecureRandom
import java.time.LocalDate
import java.time.ZoneId
import java.util.Base64
import java.util.TreeMap
import java.util.concurrent.CancellationException

/** One-shot collector: recent activity reconstructed from events and longer-term Android totals. */
class WrapCollector(private val context: Context) {
    private val usm = context.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
    private val pm = context.packageManager

    data class Result(
        val payload: JSONObject,
        val recordedDates: List<String>,
        val dailyAvgMs: Long,
        val top: List<Pair<String, Long>>,
    ) {
        val isEmpty get() = recordedDates.isEmpty() && !payload.has("year")
    }

    fun collect(windowDays: Int = 7): Result {
        checkInterrupted()
        val zone = ZoneId.systemDefault()
        val today = LocalDate.now(zone)
        val start = today.minusDays(windowDays.toLong()).atStartOfDay(zone).toInstant().toEpochMilli()
        val end = today.atStartOfDay(zone).toInstant().toEpochMilli()
        val excluded = excludedPackages()

        val events = ArrayList<RawUsageEventItem>()
        val iter = usm.queryEvents(start, end)
        val e = UsageEvents.Event()
        var i = 0
        while (iter != null && iter.hasNextEvent()) {
            checkInterrupted()
            iter.getNextEvent(e)
            events += RawUsageEventItem(i++, e.timeStamp, e.eventType, e.eventType.toString(), e.packageName ?: "", e.className, null, null, null, emptyMap())
        }
        val replay = SessionReplayEngine.replay(events, excluded, zone, end)
        val measuredDays = replay.dailySummaries.filter { it.unionDeviceScreenTimeMs > 0 }.sortedBy { it.localDate }
        val days = measuredDays.size.coerceAtLeast(1)

        val perApp = HashMap<String, Long>()
        val hourly = LongArray(24)
        for (d in measuredDays) {
            d.appTotals.filter { !it.isLauncherOrSystemUi }.forEach { perApp.merge(it.packageName, it.durationMs, Long::plus) }
            d.hourlyMinutes.forEachIndexed { h, m -> hourly[h] += m * 60L }
        }
        val top = perApp.entries.sortedByDescending { it.value }.take(40)
        val apps = JSONArray()
        for ((pkg, ms) in top) {
            if (ms < 60_000) continue
            apps.put(JSONObject().put("n", label(pkg)).put("p", pkg).put("s", ms / 1000).apply { category(pkg)?.let { put("c", it) } })
        }
        val longest = replay.sessions.filter { !it.isExcludedFromDeviceTotal }.maxByOrNull { it.durationMs }

        val payload = JSONObject()
            .put("v", 1).put("src", "android").put("days", days).put("who", who())
            .put("device", "${Build.MANUFACTURER} ${Build.MODEL}")
            .put("apps", apps)
            .put("daily", JSONArray(measuredDays.map { it.unionDeviceScreenTimeMs / 1000 }))
            .put("hourly", JSONArray(hourly.toList()))
            .put("unlocks", measuredDays.sumOf { it.unlockCount })
            .put("notifs", measuredDays.sumOf { it.notificationInterruptionCount })
            .put("shares", replay.eventTypeCounts[CHOOSER_ACTION] ?: 0)
        // Without a lock screen there are no unlocks to measure, so the slide is left out.
        if (replay.totalUnlocks > 0) payload.put("checks", SessionReplayEngine.quickChecks(events))
        measuredDays.maxByOrNull { it.unionDeviceScreenTimeMs }?.let { payload.put("peakDate", it.localDate) }
        if (longest != null) payload.put("longest", JSONObject().put("n", label(longest.packageName)).put("s", longest.durationMs / 1000))
        checkInterrupted()
        yearly(excluded)?.let { payload.put("year", it) }
        checkInterrupted()
        // Extras: a phone that refuses one of these still gets the rest of its wrap.
        runCatching { network(payload) }
        checkInterrupted()
        runCatching { oldestApp()?.let { payload.put("oldestApp", it) } }

        val avg = measuredDays.sumOf { it.unionDeviceScreenTimeMs } / days
        return Result(payload, measuredDays.map { it.localDate }, avg, top.take(5).map { label(it.key) to it.value / days })
    }

    /**
     * The "whole year" view. Raw events only survive ~10 days, but Android keeps per-app totals in
     * rolling YEARLY buckets (~2y) and MONTHLY buckets (~6 months), plus yearly unlock counts
     * (queryEventStats, API 28+). Buckets are unclipped and drop uninstalled apps, so the web
     * labels everything here "≈" and reports the real window ([from, to]) it covers.
     */
    private fun yearly(excluded: Set<String>): JSONObject? {
        val now = System.currentTimeMillis()
        val start = now - 365L * DAY_MS
        val zone = ZoneId.systemDefault()
        fun date(ms: Long) = java.time.Instant.ofEpochMilli(ms).atZone(zone).toLocalDate().toString()

        val stats = usm.queryUsageStats(UsageStatsManager.INTERVAL_YEARLY, start, now)
            ?.filter { it.packageName !in excluded && it.totalTimeInForeground > 0 }
        if (stats.isNullOrEmpty()) return null
        val per = HashMap<String, Long>()
        stats.forEach { per.merge(it.packageName, it.totalTimeInForeground, Long::plus) }
        val total = per.values.sum()
        if (total <= 0) return null
        val from = stats.minOf { it.firstTimeStamp }
        val to = stats.maxOf { it.lastTimeStamp }.coerceAtMost(now)
        val days = ((to - from) / DAY_MS).coerceAtLeast(1)

        val top = JSONArray()
        per.entries.sortedByDescending { it.value }.take(20).forEach { (pkg, ms) ->
            top.put(JSONObject().put("n", label(pkg)).put("p", pkg).put("s", ms / 1000).apply { category(pkg)?.let { put("c", it) } })
        }
        val year = JSONObject().put("from", date(from)).put("to", date(to)).put("days", days).put("s", total / 1000).put("top", top)

        // One entry per rolling ~30-day bucket, oldest first.
        checkInterrupted()
        val months = TreeMap<Long, LongArray>() // start -> [end, totalMs]
        usm.queryUsageStats(UsageStatsManager.INTERVAL_MONTHLY, start, now)
            ?.filter { it.packageName !in excluded }
            ?.forEach { b ->
                val clampedEnd = b.lastTimeStamp.coerceAtMost(now)
                if (clampedEnd <= b.firstTimeStamp) return@forEach
                val slot = months.getOrPut(b.firstTimeStamp) { longArrayOf(clampedEnd, 0) }
                slot[0] = maxOf(slot[0], clampedEnd); slot[1] += b.totalTimeInForeground
            }
        if (months.isNotEmpty()) {
            year.put("months", JSONArray(months.map { (st, v) ->
                JSONObject().put("from", date(st)).put("to", date(v[0])).put("s", v[1] / 1000)
            }))
        }

        checkInterrupted()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) runCatching {
            val ev = usm.queryEventStats(UsageStatsManager.INTERVAL_YEARLY, start, now).orEmpty()
            val unlocks = ev.filter { it.eventType == UsageEvents.Event.KEYGUARD_HIDDEN }
            if (unlocks.isNotEmpty()) {
                val uEnd = unlocks.maxOf { it.lastTimeStamp }.coerceAtMost(now)
                val uStart = unlocks.minOf { it.firstTimeStamp }
                val uDays = ((uEnd - uStart) / DAY_MS).coerceAtLeast(1)
                year.put("unlocks", JSONObject().put("n", unlocks.sumOf { it.count }).put("days", uDays))
            }
        }
        return year
    }

    /** Data totals for as far back as Android kept them (up to a year), and the app that used the most mobile data. */
    private fun network(payload: JSONObject) {
        val nsm = context.getSystemService(Context.NETWORK_STATS_SERVICE) as NetworkStatsManager
        val now = System.currentTimeMillis()
        val start = now - 365 * DAY_MS
        fun total(type: Int, end: Long = now) = nsm.querySummaryForDevice(type, null, start, end)
        val mobile = total(ConnectivityManager.TYPE_MOBILE) ?: return
        val wifi = total(ConnectivityManager.TYPE_WIFI) ?: return
        val rx = mobile.rxBytes + wifi.rxBytes
        val tx = mobile.txBytes + wifi.txBytes
        if (rx + tx <= 0) return

        // Android doesn't say when its records begin, so find the first day that has any traffic.
        var low = 0L
        var high = 365L
        while (low < high) {
            checkInterrupted()
            val mid = (low + high) / 2
            val seen = listOf(ConnectivityManager.TYPE_MOBILE, ConnectivityManager.TYPE_WIFI)
                .sumOf { type -> total(type, start + (mid + 1) * DAY_MS)?.let { it.rxBytes + it.txBytes } ?: 0L }
            if (seen > 0) high = mid else low = mid + 1
        }
        val zone = ZoneId.systemDefault()
        fun date(ms: Long) = java.time.Instant.ofEpochMilli(ms).atZone(zone).toLocalDate().toString()
        payload.put("networkFrom", date(start + low * DAY_MS)).put("networkTo", date(now))
            .put("mobileMB", megabytes(mobile.rxBytes + mobile.txBytes)).put("wifiMB", megabytes(wifi.rxBytes + wifi.txBytes))
            .put("downloadMB", megabytes(rx)).put("uploadMB", megabytes(tx))

        val perUid = HashMap<Int, Long>()
        nsm.querySummary(ConnectivityManager.TYPE_MOBILE, null, start, now)?.use { stats ->
            val bucket = NetworkStats.Bucket()
            while (stats.hasNextBucket()) {
                stats.getNextBucket(bucket)
                perUid.merge(bucket.uid, bucket.rxBytes + bucket.txBytes, Long::plus)
            }
        }
        val launchable = launchableApps().groupBy { it.uid }
        val top = perUid.filter { (uid, bytes) -> uid in launchable && bytes > 0 }.maxByOrNull { it.value } ?: return
        payload.put("topDataApp", JSONObject().put("name", label(launchable.getValue(top.key).first().packageName)).put("mb", megabytes(top.value)))
    }

    /** Preinstalled apps carry the factory's date, not the owner's, so they don't count. */
    private fun oldestApp(): JSONObject? {
        val (pkg, installed) = launchableApps()
            .filter { it.flags and ApplicationInfo.FLAG_SYSTEM == 0 && it.packageName != context.packageName }
            .map { it.packageName to pm.getPackageInfo(it.packageName, 0).firstInstallTime }
            .minByOrNull { it.second } ?: return null
        val date = java.time.Instant.ofEpochMilli(installed).atZone(ZoneId.systemDefault()).toLocalDate()
        return JSONObject().put("name", label(pkg)).put("date", date.toString())
    }

    private fun launchableApps(): List<ApplicationInfo> =
        pm.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0)
            .map { it.activityInfo.applicationInfo }.distinctBy { it.packageName }

    private fun megabytes(bytes: Long) = bytes / 1e6

    private fun checkInterrupted() {
        if (Thread.currentThread().isInterrupted) throw CancellationException()
    }

    private fun excludedPackages(): Set<String> {
        val home = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
        val launchers = pm.queryIntentActivities(home, 0).map { it.activityInfo.packageName }
        return (launchers + listOf("com.android.systemui", context.packageName, "android")).toSet()
    }

    private fun label(pkg: String): String = try {
        pm.getApplicationLabel(pm.getApplicationInfo(pkg, 0)).toString()
    } catch (_: PackageManager.NameNotFoundException) {
        pkg.substringAfterLast('.').replaceFirstChar { it.uppercase() }
    }

    /** A random id for this phone's wraps, so a friend room counts its browser and a computer as one person. */
    private fun who(): String {
        val prefs = context.getSharedPreferences(ChronicPalette.PREFS, Context.MODE_PRIVATE)
        return prefs.getString("who", null) ?: newWho().also { prefs.edit().putString("who", it).apply() }
    }

    private fun category(pkg: String): Int? = try {
        pm.getApplicationInfo(pkg, 0).category.takeIf { it >= 0 }
    } catch (_: PackageManager.NameNotFoundException) { null }

    companion object {
        private const val LETTERS = "abcdefghijklmnopqrstuvwxyz0123456789"

        /** Must match MEMBER_RE in web/src/lib/sanitize.js. */
        internal fun newWho(): String = SecureRandom().let { random -> String(CharArray(10) { LETTERS[random.nextInt(LETTERS.length)] }) }

        private const val DAY_MS = 86_400_000L
        private const val CHOOSER_ACTION = 9 // UsageEvents.Event.CHOOSER_ACTION is hidden from the SDK.

        fun encode(payload: JSONObject): String =
            Base64.getUrlEncoder().withoutPadding().encodeToString(payload.toString().toByteArray(Charsets.UTF_8))
    }
}
