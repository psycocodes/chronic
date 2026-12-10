package dev.chronic.app.domain

import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.util.concurrent.TimeUnit

/**
 * Pure Kotlin coverage and summary calculator for archived [UsageFact] records.
 * Keeps finest granularity precedence and surfaces honest coverage labels.
 */
object ArchiveStatsCalculator {

    /**
     * Aggregates [facts] into a [WrapPreview] for [windowLabel].
     * Duplicate entries for the same subject and period keep the finest [Granularity].
     */
    fun summarizeWrap(
        facts: List<UsageFact>,
        windowLabel: String,
        expectedDays: Int,
        zoneId: ZoneId = ZoneId.systemDefault(),
        isSampleData: Boolean = false
    ): WrapPreview {
        val positiveFacts = facts.filter { it.durationMs > 0L && it.periodEndMs >= it.periodStartMs }
        if (positiveFacts.isEmpty()) {
            return WrapPreview(
                windowLabel = windowLabel,
                totalDurationMs = 0L,
                coverageStatus = CoverageStatus.MISSING,
                measuredDays = 0,
                expectedDays = expectedDays.coerceAtLeast(1),
                topApps = emptyList(),
                isSampleData = isSampleData
            )
        }

        // Finest granularity wins for any identical (subjectId, periodStartMs, periodEndMs) key.
        val resolvedFacts = positiveFacts
            .groupBy { Triple(it.subjectId, it.periodStartMs, it.periodEndMs) }
            .values
            .map { candidates -> candidates.minBy { it.granularity.priority } }

        val measuredDaySet = HashSet<LocalDate>()
        val durationByApp = LinkedHashMap<String, Long>()
        val labelByApp = HashMap<String, String>()
        val derivationByApp = HashMap<String, Derivation>()

        for (fact in resolvedFacts) {
            durationByApp[fact.subjectId] = (durationByApp[fact.subjectId] ?: 0L) + fact.durationMs
            labelByApp.putIfAbsent(fact.subjectId, fact.label.ifBlank { fact.subjectId })
            val prevDerivation = derivationByApp[fact.subjectId]
            if (prevDerivation == null || fact.derivation.ordinal < prevDerivation.ordinal) {
                derivationByApp[fact.subjectId] = fact.derivation
            }
            if (fact.derivation == Derivation.MEASURED) {
                val date = Instant.ofEpochMilli(fact.periodStartMs).atZone(zoneId).toLocalDate()
                measuredDaySet.add(date)
            }
        }

        val totalDurationMs = durationByApp.values.sum()
        val safeExpected = expectedDays.coerceAtLeast(1)
        val measuredDays = measuredDaySet.size
        val hasMeasured = resolvedFacts.any { it.derivation == Derivation.MEASURED }
        val hasCoarse = resolvedFacts.any { it.derivation != Derivation.MEASURED }

        val coverage = when {
            totalDurationMs <= 0L -> CoverageStatus.MISSING
            hasMeasured && !hasCoarse && measuredDays >= safeExpected -> CoverageStatus.FULL
            hasMeasured -> CoverageStatus.PARTIAL
            else -> CoverageStatus.APPROXIMATE
        }

        val topApps = durationByApp.entries
            .sortedByDescending { it.value }
            .map { (pkg, dur) ->
                val share = if (totalDurationMs > 0L) (dur * 100.0) / totalDurationMs else 0.0
                AppWrapEntry(
                    packageName = pkg,
                    label = labelByApp[pkg] ?: pkg,
                    durationMs = dur,
                    sharePct = share.coerceIn(0.0, 100.0),
                    derivation = derivationByApp[pkg] ?: Derivation.OS_AGGREGATE
                )
            }

        return WrapPreview(
            windowLabel = windowLabel,
            totalDurationMs = totalDurationMs,
            coverageStatus = coverage,
            measuredDays = measuredDays,
            expectedDays = safeExpected,
            topApps = topApps,
            isSampleData = isSampleData
        )
    }

    /** Generates a deterministic sample wrap preview before Usage Access is granted. */
    fun samplePreview(nowMs: Long = System.currentTimeMillis(), zoneId: ZoneId = ZoneId.systemDefault()): WrapPreview {
        val dayMs = TimeUnit.DAYS.toMillis(1)
        val tz = zoneId.id
        val sampleFacts = listOf(
            UsageFact("sample", "com.instagram.android", "Instagram", nowMs - dayMs, nowMs, tz, Granularity.EVENT_SESSION, Derivation.MEASURED, TimeUnit.MINUTES.toMillis(114)),
            UsageFact("sample", "com.google.android.youtube", "YouTube", nowMs - dayMs, nowMs, tz, Granularity.EVENT_SESSION, Derivation.MEASURED, TimeUnit.MINUTES.toMillis(82)),
            UsageFact("sample", "com.whatsapp", "WhatsApp", nowMs - dayMs, nowMs, tz, Granularity.EVENT_SESSION, Derivation.MEASURED, TimeUnit.MINUTES.toMillis(46)),
            UsageFact("sample", "com.android.chrome", "Chrome", nowMs - dayMs, nowMs, tz, Granularity.EVENT_SESSION, Derivation.MEASURED, TimeUnit.MINUTES.toMillis(28))
        )
        return summarizeWrap(
            facts = sampleFacts,
            windowLabel = "Sample 24h Preview",
            expectedDays = 1,
            zoneId = zoneId,
            isSampleData = true
        )
    }

    /** Formats a millisecond duration into human-readable hours and minutes. */
    fun formatDuration(ms: Long): String {
        if (ms <= 0L) return "0m"
        val totalMinutes = ms / 60_000L
        if (totalMinutes == 0L) return "${ms / 1000L}s"
        val hours = totalMinutes / 60L
        val minutes = totalMinutes % 60L
        return if (hours > 0L) "${hours}h ${minutes}m" else "${minutes}m"
    }
}
