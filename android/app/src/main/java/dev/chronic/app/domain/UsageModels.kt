package dev.chronic.app.domain

/** Temporal precision tier of an archived or OS-queried usage fact, finest first. */
enum class Granularity(val priority: Int) {
    EVENT_SESSION(0),
    DAILY_BUCKET(1),
    WEEKLY_BUCKET(2),
    MONTHLY_BUCKET(3),
    YEARLY_BUCKET(4)
}

/** Provenance describing how a usage fact was produced. */
enum class Derivation {
    MEASURED,
    OS_AGGREGATE,
    RESIDUAL
}

/** Coverage classification displayed honestly on every recap card. */
enum class CoverageStatus {
    FULL,
    PARTIAL,
    APPROXIMATE,
    MISSING
}

/** Normalized interval usage record matching the archive-first fact schema. */
data class UsageFact(
    val source: String,
    val subjectId: String,
    val label: String,
    val periodStartMs: Long,
    val periodEndMs: Long,
    val tzId: String,
    val granularity: Granularity,
    val derivation: Derivation,
    val durationMs: Long
)

/** Per-app entry inside a computed wrap summary. */
data class AppWrapEntry(
    val packageName: String,
    val label: String,
    val durationMs: Long,
    val sharePct: Double,
    val derivation: Derivation
)

/** Summary output consumed by the UI for a time window. */
data class WrapPreview(
    val windowLabel: String,
    val totalDurationMs: Long,
    val coverageStatus: CoverageStatus,
    val measuredDays: Int,
    val expectedDays: Int,
    val topApps: List<AppWrapEntry>,
    val isSampleData: Boolean
)
