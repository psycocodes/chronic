package dev.chronic.app

/** Main-thread state for the foreground read. Each Reading instance identifies one attempt. */
internal class RecapRead {
    sealed interface State
    data object NeedsAccess : State
    data object Idle : State
    class Reading : State
    data class Ready(val result: WrapCollector.Result) : State
    data object Empty : State
    data object Failed : State

    var state: State = NeedsAccess
        private set

    fun updateAccess(granted: Boolean) {
        if (!granted) state = NeedsAccess
        else if (state == NeedsAccess) state = Idle
    }

    fun start(): Reading? {
        if (state == NeedsAccess || state is Reading) return null
        return Reading().also { state = it }
    }

    fun finish(attempt: Reading, outcome: Result<WrapCollector.Result>, granted: Boolean) {
        if (state !== attempt) return
        updateAccess(granted)
        if (state !== attempt) return
        val result = outcome.getOrNull()
        state = when {
            result == null -> Failed
            result.isEmpty -> Empty
            else -> Ready(result)
        }
    }

    fun stopReading() {
        if (state is Reading) state = Idle
    }
}
