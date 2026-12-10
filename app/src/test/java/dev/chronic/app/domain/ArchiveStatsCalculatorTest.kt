package dev.chronic.app.domain

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.ZoneId
import java.time.ZonedDateTime
import java.util.concurrent.TimeUnit

class ArchiveStatsCalculatorTest {

    private val utc: ZoneId = ZoneId.of("UTC")

    @Test
    fun `empty facts yield missing coverage and zero total`() {
        val preview = ArchiveStatsCalculator.summarizeWrap(
            facts = emptyList(),
            windowLabel = "Empty",
            expectedDays = 7,
            zoneId = utc
        )
        assertEquals(CoverageStatus.MISSING, preview.coverageStatus)
        assertEquals(0L, preview.totalDurationMs)
        assertEquals(0, preview.measuredDays)
        assertTrue(preview.topApps.isEmpty())
    }

    @Test
    fun `finer granularity wins when identical period and package appear twice`() {
        val start = ZonedDateTime.of(2026, 12, 10, 0, 0, 0, 0, utc).toInstant().toEpochMilli()
        val end = start + TimeUnit.HOURS.toMillis(24)

        val coarse = UsageFact(
            source = "bucket",
            subjectId = "com.example.video",
            label = "Video",
            periodStartMs = start,
            periodEndMs = end,
            tzId = "UTC",
            granularity = Granularity.DAILY_BUCKET,
            derivation = Derivation.OS_AGGREGATE,
            durationMs = TimeUnit.MINUTES.toMillis(90)
        )
        val fine = coarse.copy(
            source = "events",
            granularity = Granularity.EVENT_SESSION,
            derivation = Derivation.MEASURED,
            durationMs = TimeUnit.MINUTES.toMillis(60)
        )

        val preview = ArchiveStatsCalculator.summarizeWrap(
            facts = listOf(coarse, fine),
            windowLabel = "Today",
            expectedDays = 1,
            zoneId = utc
        )
        assertEquals(CoverageStatus.FULL, preview.coverageStatus)
        assertEquals(TimeUnit.MINUTES.toMillis(60), preview.totalDurationMs)
        assertEquals(1, preview.measuredDays)
        assertEquals(Derivation.MEASURED, preview.topApps.single().derivation)
    }

    @Test
    fun `mixed measured and os aggregate facts mark coverage partial`() {
        val day1 = ZonedDateTime.of(2026, 12, 9, 0, 0, 0, 0, utc).toInstant().toEpochMilli()
        val day2 = ZonedDateTime.of(2026, 12, 10, 0, 0, 0, 0, utc).toInstant().toEpochMilli()

        val facts = listOf(
            UsageFact("events", "pkg.a", "App A", day2, day2 + 3_600_000L, "UTC", Granularity.EVENT_SESSION, Derivation.MEASURED, 3_600_000L),
            UsageFact("bucket", "pkg.b", "App B", day1, day1 + 7_200_000L, "UTC", Granularity.MONTHLY_BUCKET, Derivation.OS_AGGREGATE, 7_200_000L)
        )

        val preview = ArchiveStatsCalculator.summarizeWrap(facts, "2d", expectedDays = 2, zoneId = utc)
        assertEquals(CoverageStatus.PARTIAL, preview.coverageStatus)
        assertEquals(1, preview.measuredDays)
        assertEquals(10_800_000L, preview.totalDurationMs)
        assertEquals("pkg.b", preview.topApps.first().packageName)
        assertEquals(100.0, preview.topApps.sumOf { it.sharePct }, 0.01)
    }

    @Test
    fun `samplePreview produces non-empty measured preview`() {
        val sample = ArchiveStatsCalculator.samplePreview(zoneId = utc)
        assertTrue(sample.isSampleData)
        assertEquals(CoverageStatus.FULL, sample.coverageStatus)
        assertEquals(4, sample.topApps.size)
        assertEquals("4h 30m", ArchiveStatsCalculator.formatDuration(sample.totalDurationMs))
    }
}
