package dev.chronic.app.replay

import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.ZonedDateTime
import java.util.TreeMap

/**
 * Pure Kotlin event-replay engine that reconstructs foreground sessions, union device screen time,
 * per-day breakdowns, 24-hour activity histograms, unlock counts, and notification counts from raw
 * Android UsageEvents.
 */
object SessionReplayEngine {

    private const val EVENT_ACTIVITY_RESUMED = 1
    private const val EVENT_ACTIVITY_PAUSED = 2
    private const val EVENT_END_OF_DAY = 3
    private const val EVENT_CONTINUE_PREVIOUS_DAY = 4
    private const val EVENT_NOTIFICATION_SEEN = 10
    private const val EVENT_NOTIFICATION_INTERRUPTION = 12
    private const val EVENT_SCREEN_INTERACTIVE = 15
    private const val EVENT_SCREEN_NON_INTERACTIVE = 16
    private const val EVENT_KEYGUARD_SHOWN = 17
    private const val EVENT_KEYGUARD_HIDDEN = 18
    private const val EVENT_ACTIVITY_STOPPED = 23
    private const val EVENT_ACTIVITY_DESTROYED = 24
    private const val EVENT_DEVICE_SHUTDOWN = 26
    private const val EVENT_DEVICE_STARTUP = 27

    private const val QUICK_CHECK_MS = 30_000L

    private const val DEFAULT_CLASS_KEY = "<default>"

    private data class OpenPackageState(
        var startMs: Long,
        var primaryClassName: String?,
        val activeClasses: MutableSet<String> = LinkedHashSet()
    )

    private data class DayMutable(
        var unionDeviceIntervals: MutableList<LongRange> = ArrayList(),
        var unionAllIntervals: MutableList<LongRange> = ArrayList(),
        var perAppDurationMs: MutableMap<String, Long> = LinkedHashMap(),
        var perAppSessions: MutableMap<String, Int> = LinkedHashMap(),
        var perAppLongestMs: MutableMap<String, Long> = LinkedHashMap(),
        var perAppNotifs: MutableMap<String, Int> = LinkedHashMap(),
        var hourlyActiveMaskMs: LongArray = LongArray(24),
        var launcherTimeMs: Long = 0L,
        var unlockCount: Int = 0,
        var keyguardShownCount: Int = 0,
        var screenInteractiveCount: Int = 0,
        var screenInteractiveDurationMs: Long = 0L,
        var notifInterruptionCount: Int = 0,
        var notifSeenCount: Int = 0,
        var firstActivityMs: Long? = null,
        var lastActivityMs: Long? = null
    )

    /**
     * Replays [events] in chronological order to reconstruct sessions and per-day stats.
     *
     * @param events Raw usage events returned by UsageStatsManager.
     * @param excludedPackages Launchers, System UI, or other non-app packages excluded from device totals.
     * @param zoneId Time zone used to clip sessions at local midnight.
     * @param queryEndMs Upper bound used when closing a session still open at capture time.
     * @param usedFilteredQueryApi35 Records whether the API 35 UsageEventsQuery path was used.
     */
    fun replay(
        events: List<RawUsageEventItem>,
        excludedPackages: Set<String>,
        zoneId: ZoneId,
        queryEndMs: Long,
        usedFilteredQueryApi35: Boolean = false
    ): SessionReplaySummary {
        if (events.isEmpty()) {
            return SessionReplaySummary(
                sessions = emptyList(),
                dailySummaries = emptyList(),
                totalUnionScreenTimeMs = 0L,
                totalUnionAllScreenTimeMs = 0L,
                totalPerAppSumMs = 0L,
                totalUnlocks = 0,
                totalKeyguardShown = 0,
                totalScreenInteractiveCount = 0,
                totalScreenInteractiveDurationMs = 0L,
                totalNotificationInterruptions = 0,
                totalNotificationSeen = 0,
                eventTypeCounts = emptyMap(),
                earliestEventMs = null,
                latestEventMs = null,
                usedFilteredQueryApi35 = usedFilteredQueryApi35
            )
        }

        val sorted = events.sortedBy { it.timeStamp }
        val eventTypeCounts = TreeMap<Int, Int>()
        val openPackages = LinkedHashMap<String, OpenPackageState>()
        val rawSessions = ArrayList<ReconstructedSession>()
        val days = TreeMap<LocalDate, DayMutable>()

        var screenInteractiveStartMs: Long? = null
        var totalUnlocks = 0
        var totalKeyguardShown = 0
        var totalScreenInteractiveCount = 0
        var totalScreenInteractiveDurationMs = 0L
        var totalNotifInterruptions = 0
        var totalNotifSeen = 0

        fun dayFor(date: LocalDate): DayMutable = days.getOrPut(date) { DayMutable() }

        fun closePackage(pkg: String, endMs: Long, reason: String) {
            val open = openPackages.remove(pkg) ?: return
            if (endMs <= open.startMs) return
            val excluded = pkg in excludedPackages
            clipAndRecordSession(
                pkg = pkg,
                className = open.primaryClassName,
                startMs = open.startMs,
                endMs = endMs,
                closedBy = reason,
                excluded = excluded,
                zoneId = zoneId,
                sessionsOut = rawSessions,
                dayProvider = ::dayFor
            )
        }

        fun closeAllOpen(endMs: Long, reason: String) {
            val keys = openPackages.keys.toList()
            for (pkg in keys) {
                closePackage(pkg, endMs, reason)
            }
        }

        for (event in sorted) {
            eventTypeCounts[event.eventType] = (eventTypeCounts[event.eventType] ?: 0) + 1
            val ts = event.timeStamp
            val localDate = Instant.ofEpochMilli(ts).atZone(zoneId).toLocalDate()
            val pkg = event.packageName
            val clsKey = event.className?.takeIf { it.isNotBlank() } ?: DEFAULT_CLASS_KEY

            when (event.eventType) {
                EVENT_ACTIVITY_RESUMED, EVENT_CONTINUE_PREVIOUS_DAY -> {
                    val state = openPackages[pkg]
                    if (state == null) {
                        openPackages[pkg] = OpenPackageState(
                            startMs = ts,
                            primaryClassName = event.className,
                            activeClasses = linkedSetOf(clsKey)
                        )
                    } else {
                        state.activeClasses.add(clsKey)
                    }
                }

                EVENT_ACTIVITY_PAUSED, EVENT_ACTIVITY_STOPPED, EVENT_ACTIVITY_DESTROYED -> {
                    val state = openPackages[pkg]
                    if (state != null) {
                        state.activeClasses.remove(clsKey)
                        if (state.activeClasses.isEmpty()) {
                            closePackage(pkg, ts, event.eventTypeName)
                        }
                    }
                }

                EVENT_END_OF_DAY -> {
                    closePackage(pkg, ts, "END_OF_DAY")
                }

                EVENT_SCREEN_NON_INTERACTIVE -> {
                    closeAllOpen(ts, "SCREEN_NON_INTERACTIVE")
                    val start = screenInteractiveStartMs
                    if (start != null && ts > start) {
                        val dur = ts - start
                        totalScreenInteractiveDurationMs += dur
                        distributeSpanToDays(start, ts, zoneId) { d, spanMs ->
                            dayFor(d).screenInteractiveDurationMs += spanMs
                        }
                    }
                    screenInteractiveStartMs = null
                }

                EVENT_DEVICE_SHUTDOWN -> {
                    closeAllOpen(ts, "DEVICE_SHUTDOWN")
                    val start = screenInteractiveStartMs
                    if (start != null && ts > start) {
                        val dur = ts - start
                        totalScreenInteractiveDurationMs += dur
                        distributeSpanToDays(start, ts, zoneId) { d, spanMs ->
                            dayFor(d).screenInteractiveDurationMs += spanMs
                        }
                    }
                    screenInteractiveStartMs = null
                }

                EVENT_DEVICE_STARTUP -> {
                    // Per AOSP UsageEvents docs, unclosed intervals across shutdown->startup have unknown close time.
                    openPackages.clear()
                    screenInteractiveStartMs = null
                }

                EVENT_SCREEN_INTERACTIVE -> {
                    totalScreenInteractiveCount++
                    dayFor(localDate).screenInteractiveCount++
                    if (screenInteractiveStartMs == null) {
                        screenInteractiveStartMs = ts
                    }
                }

                EVENT_KEYGUARD_HIDDEN -> {
                    totalUnlocks++
                    dayFor(localDate).unlockCount++
                }

                EVENT_KEYGUARD_SHOWN -> {
                    totalKeyguardShown++
                    dayFor(localDate).keyguardShownCount++
                }

                EVENT_NOTIFICATION_INTERRUPTION -> {
                    totalNotifInterruptions++
                    val d = dayFor(localDate)
                    d.notifInterruptionCount++
                    if (pkg.isNotBlank()) {
                        d.perAppNotifs[pkg] = (d.perAppNotifs[pkg] ?: 0) + 1
                    }
                }

                EVENT_NOTIFICATION_SEEN -> {
                    totalNotifSeen++
                    dayFor(localDate).notifSeenCount++
                }
            }
        }

        // Close any still-active foreground app up to queryEndMs (or latest event if clock lagged)
        val effectiveEnd = maxOf(queryEndMs, sorted.last().timeStamp)
        closeAllOpen(effectiveEnd, "STILL_ACTIVE")
        val openInteractive = screenInteractiveStartMs
        if (openInteractive != null && effectiveEnd > openInteractive) {
            val dur = effectiveEnd - openInteractive
            totalScreenInteractiveDurationMs += dur
            distributeSpanToDays(openInteractive, effectiveEnd, zoneId) { d, spanMs ->
                dayFor(d).screenInteractiveDurationMs += spanMs
            }
        }

        var totalUnionDeviceMs = 0L
        var totalUnionAllMs = 0L
        var totalPerAppSumMs = 0L

        val dailySummaries = days.entries.reversed().map { (date, mutable) ->
            val unionDeviceMs = mergeIntervalsTotalMs(mutable.unionDeviceIntervals)
            val unionAllMs = mergeIntervalsTotalMs(mutable.unionAllIntervals)
            val perAppSumMs = mutable.perAppDurationMs.entries
                .filter { it.key !in excludedPackages }
                .sumOf { it.value }

            totalUnionDeviceMs += unionDeviceMs
            totalUnionAllMs += unionAllMs
            totalPerAppSumMs += perAppSumMs

            val allPkgs = (mutable.perAppDurationMs.keys + mutable.perAppNotifs.keys).distinct()
            val appTotals = allPkgs.map { pkg ->
                AppDailyTotal(
                    packageName = pkg,
                    durationMs = mutable.perAppDurationMs[pkg] ?: 0L,
                    sessionCount = mutable.perAppSessions[pkg] ?: 0,
                    longestSessionMs = mutable.perAppLongestMs[pkg] ?: 0L,
                    notificationCount = mutable.perAppNotifs[pkg] ?: 0,
                    isLauncherOrSystemUi = pkg in excludedPackages
                )
            }.sortedWith(
                compareByDescending<AppDailyTotal> { it.durationMs }
                    .thenByDescending { it.notificationCount }
            )

            val hourlyMins = mutable.hourlyActiveMaskMs.map { ms ->
                (ms / 60_000L).toInt().coerceIn(0, 60)
            }

            DailyReplaySummary(
                localDate = date.toString(),
                unionDeviceScreenTimeMs = unionDeviceMs,
                unionAllScreenTimeMs = unionAllMs,
                perAppSumMs = perAppSumMs,
                launcherTimeMs = mutable.launcherTimeMs,
                appTotals = appTotals,
                hourlyMinutes = hourlyMins,
                unlockCount = mutable.unlockCount,
                keyguardShownCount = mutable.keyguardShownCount,
                screenInteractiveCount = mutable.screenInteractiveCount,
                screenInteractiveDurationMs = mutable.screenInteractiveDurationMs,
                notificationInterruptionCount = mutable.notifInterruptionCount,
                notificationSeenCount = mutable.notifSeenCount,
                firstActivityMs = mutable.firstActivityMs,
                lastActivityMs = mutable.lastActivityMs
            )
        }

        return SessionReplaySummary(
            sessions = rawSessions.sortedByDescending { it.startMs },
            dailySummaries = dailySummaries,
            totalUnionScreenTimeMs = totalUnionDeviceMs,
            totalUnionAllScreenTimeMs = totalUnionAllMs,
            totalPerAppSumMs = totalPerAppSumMs,
            totalUnlocks = totalUnlocks,
            totalKeyguardShown = totalKeyguardShown,
            totalScreenInteractiveCount = totalScreenInteractiveCount,
            totalScreenInteractiveDurationMs = totalScreenInteractiveDurationMs,
            totalNotificationInterruptions = totalNotifInterruptions,
            totalNotificationSeen = totalNotifSeen,
            eventTypeCounts = eventTypeCounts,
            earliestEventMs = sorted.first().timeStamp,
            latestEventMs = sorted.last().timeStamp,
            usedFilteredQueryApi35 = usedFilteredQueryApi35
        )
    }

    private fun clipAndRecordSession(
        pkg: String,
        className: String?,
        startMs: Long,
        endMs: Long,
        closedBy: String,
        excluded: Boolean,
        zoneId: ZoneId,
        sessionsOut: MutableList<ReconstructedSession>,
        dayProvider: (LocalDate) -> DayMutable
    ) {
        var cursor = startMs
        while (cursor < endMs) {
            val zdt = Instant.ofEpochMilli(cursor).atZone(zoneId)
            val date = zdt.toLocalDate()
            val nextMidnightMs = date.plusDays(1).atStartOfDay(zoneId).toInstant().toEpochMilli()
            val sliceEnd = minOf(endMs, nextMidnightMs)
            val sliceDur = sliceEnd - cursor
            if (sliceDur > 0L) {
                sessionsOut.add(
                    ReconstructedSession(
                        packageName = pkg,
                        className = className,
                        startMs = cursor,
                        endMs = sliceEnd,
                        durationMs = sliceDur,
                        closedBy = closedBy,
                        localDate = date.toString(),
                        isExcludedFromDeviceTotal = excluded
                    )
                )

                val day = dayProvider(date)
                val range = cursor until sliceEnd
                day.unionAllIntervals.add(range)
                if (excluded) {
                    day.launcherTimeMs += sliceDur
                } else {
                    day.unionDeviceIntervals.add(range)
                    if (day.firstActivityMs == null || cursor < day.firstActivityMs!!) {
                        day.firstActivityMs = cursor
                    }
                    if (day.lastActivityMs == null || sliceEnd > day.lastActivityMs!!) {
                        day.lastActivityMs = sliceEnd
                    }
                    recordHoursForSlice(cursor, sliceEnd, zoneId, day.hourlyActiveMaskMs)
                }

                day.perAppDurationMs[pkg] = (day.perAppDurationMs[pkg] ?: 0L) + sliceDur
                day.perAppSessions[pkg] = (day.perAppSessions[pkg] ?: 0) + 1
                day.perAppLongestMs[pkg] = maxOf(day.perAppLongestMs[pkg] ?: 0L, sliceDur)
            }
            cursor = sliceEnd
        }
    }

    private fun recordHoursForSlice(
        startMs: Long,
        endMs: Long,
        zoneId: ZoneId,
        hourlyMs: LongArray
    ) {
        var cursor = startMs
        while (cursor < endMs) {
            val zdt: ZonedDateTime = Instant.ofEpochMilli(cursor).atZone(zoneId)
            val hour = zdt.hour.coerceIn(0, 23)
            val nextHourMs = zdt.withMinute(0).withSecond(0).withNano(0)
                .plusHours(1).toInstant().toEpochMilli()
            val sliceEnd = minOf(endMs, nextHourMs)
            val delta = sliceEnd - cursor
            if (delta > 0L) {
                hourlyMs[hour] += delta
            }
            cursor = maxOf(sliceEnd, cursor + 1L)
        }
    }

    private fun distributeSpanToDays(
        startMs: Long,
        endMs: Long,
        zoneId: ZoneId,
        onSlice: (LocalDate, Long) -> Unit
    ) {
        var cursor = startMs
        while (cursor < endMs) {
            val date = Instant.ofEpochMilli(cursor).atZone(zoneId).toLocalDate()
            val nextMidnightMs = date.plusDays(1).atStartOfDay(zoneId).toInstant().toEpochMilli()
            val sliceEnd = minOf(endMs, nextMidnightMs)
            if (sliceEnd > cursor) {
                onSlice(date, sliceEnd - cursor)
            }
            cursor = sliceEnd
        }
    }

    /** Unlocks where the screen went off again within 30 seconds. */
    fun quickChecks(events: List<RawUsageEventItem>): Int {
        var unlockedAt: Long? = null
        var count = 0
        for (event in events.sortedBy { it.timeStamp }) when (event.eventType) {
            EVENT_KEYGUARD_HIDDEN -> unlockedAt = event.timeStamp
            EVENT_SCREEN_NON_INTERACTIVE, EVENT_DEVICE_SHUTDOWN, EVENT_DEVICE_STARTUP -> {
                val start = unlockedAt
                if (event.eventType == EVENT_SCREEN_NON_INTERACTIVE && start != null && event.timeStamp - start <= QUICK_CHECK_MS) count++
                unlockedAt = null
            }
        }
        return count
    }

    /** Computes the total milliseconds covered by the union of half-open [start, endExclusive) ranges. */
    fun mergeIntervalsTotalMs(intervals: List<LongRange>): Long {
        if (intervals.isEmpty()) return 0L
        val sorted = intervals.sortedBy { it.first }
        var total = 0L
        var curStart = sorted[0].first
        var curEnd = sorted[0].last + 1L
        for (i in 1 until sorted.size) {
            val nextStart = sorted[i].first
            val nextEnd = sorted[i].last + 1L
            if (nextStart <= curEnd) {
                if (nextEnd > curEnd) curEnd = nextEnd
            } else {
                total += (curEnd - curStart)
                curStart = nextStart
                curEnd = nextEnd
            }
        }
        total += (curEnd - curStart)
        return total
    }
}
