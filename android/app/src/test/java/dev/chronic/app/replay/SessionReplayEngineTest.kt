package dev.chronic.app.replay

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.ZoneId
import java.time.ZonedDateTime

class SessionReplayEngineTest {

    private val zone: ZoneId = ZoneId.of("UTC")

    private fun evt(
        idx: Int,
        ts: Long,
        type: Int,
        pkg: String,
        cls: String? = "MainActivity"
    ) = RawUsageEventItem(
        index = idx,
        timeStamp = ts,
        eventType = type,
        eventTypeName = "TYPE_$type",
        packageName = pkg,
        className = cls,
        shortcutId = null,
        appStandbyBucket = null,
        configurationSummary = null,
        extras = emptyMap()
    )

    @Test
    fun `multi-activity same package does not double count and ignores redundant STOPPED`() {
        val base = ZonedDateTime.of(2026, 12, 10, 10, 0, 0, 0, zone).toInstant().toEpochMilli()
        val events = listOf(
            evt(0, base, 1, "com.instagram.android", "MainActivity"),
            evt(1, base + 60_000, 1, "com.instagram.android", "ReelActivity"),
            evt(2, base + 120_000, 2, "com.instagram.android", "MainActivity"),
            evt(3, base + 125_000, 23, "com.instagram.android", "MainActivity"), // STOPPED after PAUSED
            evt(4, base + 180_000, 2, "com.instagram.android", "ReelActivity")
        )

        val res = SessionReplayEngine.replay(events, setOf("com.android.launcher"), zone, base + 200_000)
        assertEquals(180_000L, res.totalUnionScreenTimeMs)
        assertEquals(180_000L, res.totalPerAppSumMs)
        assertEquals(1, res.sessions.size)
        assertEquals(180_000L, res.sessions[0].durationMs)
    }

    @Test
    fun `split screen counts union once while preserving per-app sum`() {
        val base = ZonedDateTime.of(2026, 12, 10, 12, 0, 0, 0, zone).toInstant().toEpochMilli()
        val events = listOf(
            evt(0, base, 1, "com.youtube", "WatchActivity"),
            evt(1, base + 60_000, 1, "com.whatsapp", "ChatActivity"),
            evt(2, base + 180_000, 2, "com.whatsapp", "ChatActivity"),
            evt(3, base + 240_000, 2, "com.youtube", "WatchActivity")
        )

        val res = SessionReplayEngine.replay(events, emptySet(), zone, base + 300_000)
        assertEquals(240_000L, res.totalUnionScreenTimeMs)
        assertEquals(360_000L, res.totalPerAppSumMs)
    }

    @Test
    fun `screen off closes open session and startup discards orphaned pre-boot session`() {
        val base = ZonedDateTime.of(2026, 12, 10, 22, 0, 0, 0, zone).toInstant().toEpochMilli()
        val events = listOf(
            evt(0, base, 1, "com.reddit", "FeedActivity"),
            evt(1, base + 300_000, 16, "android", null), // SCREEN_NON_INTERACTIVE
            evt(2, base + 600_000, 1, "com.twitter", "HomeActivity"),
            evt(3, base + 900_000, 27, "android", null) // DEVICE_STARTUP without shutdown/pause
        )

        val res = SessionReplayEngine.replay(events, emptySet(), zone, base + 1_000_000)
        assertEquals(1, res.sessions.size)
        assertEquals("com.reddit", res.sessions[0].packageName)
        assertEquals(300_000L, res.totalUnionScreenTimeMs)
        assertEquals("SCREEN_NON_INTERACTIVE", res.sessions[0].closedBy)
    }

    @Test
    fun `session crossing local midnight splits across days and excludes launcher`() {
        val start = ZonedDateTime.of(2026, 12, 9, 23, 50, 0, 0, zone).toInstant().toEpochMilli()
        val end = ZonedDateTime.of(2026, 12, 10, 0, 15, 0, 0, zone).toInstant().toEpochMilli()
        val events = listOf(
            evt(0, start - 60_000, 18, "android", null), // KEYGUARD_HIDDEN
            evt(1, start - 30_000, 1, "com.google.android.apps.nexuslauncher", "Launcher"),
            evt(2, start - 10_000, 2, "com.google.android.apps.nexuslauncher", "Launcher"),
            evt(3, start, 1, "com.spotify.music", "PlayerActivity"),
            evt(4, start + 5_000, 12, "com.whatsapp", null), // NOTIFICATION_INTERRUPTION
            evt(5, end, 2, "com.spotify.music", "PlayerActivity")
        )

        val res = SessionReplayEngine.replay(
            events = events,
            excludedPackages = setOf("com.google.android.apps.nexuslauncher"),
            zoneId = zone,
            queryEndMs = end + 10_000
        )

        assertEquals(2, res.dailySummaries.size)
        val dec10 = res.dailySummaries.first { it.localDate == "2026-12-10" }
        val dec9 = res.dailySummaries.first { it.localDate == "2026-12-09" }
        assertEquals(600_000L, dec9.unionDeviceScreenTimeMs)
        assertEquals(900_000L, dec10.unionDeviceScreenTimeMs)
        assertEquals(20_000L, dec9.launcherTimeMs)
        assertEquals(1, dec9.unlockCount)
        assertEquals(1, dec9.notificationInterruptionCount)
        assertEquals(10, dec9.hourlyMinutes[23])
        assertEquals(15, dec10.hourlyMinutes[0])
        assertTrue(res.totalUnionAllScreenTimeMs > res.totalUnionScreenTimeMs)
    }

    @Test
    fun `quick checks are unlocks that go dark within 30 seconds`() {
        val events = listOf(
            evt(0, 0, 18, "android"), evt(1, 30_000, 16, "android"), // counts
            evt(2, 100_000, 18, "android"), evt(3, 130_001, 16, "android"), // a millisecond too long
            evt(4, 200_000, 15, "android"), evt(5, 205_000, 16, "android"), // never unlocked
            evt(6, 300_000, 18, "android"), evt(7, 305_000, 27, "android"), evt(8, 310_000, 16, "android") // restarted in between
        )
        assertEquals(1, SessionReplayEngine.quickChecks(events))
    }
}
