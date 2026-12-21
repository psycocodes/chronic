package dev.chronic.app.replay

// Ported from usage-inspector collector/UsageModels.kt (only what SessionReplayEngine needs).
data class RawUsageEventItem(
    val index: Int,
    val timeStamp: Long,
    val eventType: Int,
    val eventTypeName: String,
    val packageName: String,
    val className: String?,
    val shortcutId: String?,
    val appStandbyBucket: Int?,
    val configurationSummary: String?,
    val extras: Map<String, String>
)

data class ReconstructedSession(
    val packageName: String,
    val className: String?,
    val startMs: Long,
    val endMs: Long,
    val durationMs: Long,
    val closedBy: String,
    val localDate: String,
    val isExcludedFromDeviceTotal: Boolean
)

data class AppDailyTotal(
    val packageName: String,
    val durationMs: Long,
    val sessionCount: Int,
    val longestSessionMs: Long,
    val notificationCount: Int,
    val isLauncherOrSystemUi: Boolean
)

data class DailyReplaySummary(
    val localDate: String,
    val unionDeviceScreenTimeMs: Long,
    val unionAllScreenTimeMs: Long,
    val perAppSumMs: Long,
    val launcherTimeMs: Long,
    val appTotals: List<AppDailyTotal>,
    val hourlyMinutes: List<Int>,
    val unlockCount: Int,
    val keyguardShownCount: Int,
    val screenInteractiveCount: Int,
    val screenInteractiveDurationMs: Long,
    val notificationInterruptionCount: Int,
    val notificationSeenCount: Int,
    val firstActivityMs: Long?,
    val lastActivityMs: Long?
)

data class SessionReplaySummary(
    val sessions: List<ReconstructedSession>,
    val dailySummaries: List<DailyReplaySummary>,
    val totalUnionScreenTimeMs: Long,
    val totalUnionAllScreenTimeMs: Long,
    val totalPerAppSumMs: Long,
    val totalUnlocks: Int,
    val totalKeyguardShown: Int,
    val totalScreenInteractiveCount: Int,
    val totalScreenInteractiveDurationMs: Long,
    val totalNotificationInterruptions: Int,
    val totalNotificationSeen: Int,
    val eventTypeCounts: Map<Int, Int>,
    val earliestEventMs: Long?,
    val latestEventMs: Long?,
    val usedFilteredQueryApi35: Boolean
)
