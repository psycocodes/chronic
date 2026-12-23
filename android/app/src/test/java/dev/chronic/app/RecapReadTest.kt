package dev.chronic.app

import org.junit.Assert.assertNotSame
import org.junit.Assert.assertNull
import org.junit.Assert.assertSame
import org.junit.Test

class RecapReadTest {
    private val failed = Result.failure<WrapCollector.Result>(IllegalStateException())

    @Test
    fun `resume keeps an active read and failure waits for retry`() {
        val recap = RecapRead()
        assertNull(recap.start())
        recap.updateAccess(true)
        val attempt = recap.start()!!

        recap.updateAccess(true)
        assertSame(attempt, recap.state)
        assertNull(recap.start())
        recap.finish(attempt, failed, granted = true)
        recap.updateAccess(true)
        assertSame(RecapRead.Failed, recap.state)
        assertNotSame(attempt, recap.start())
    }

    @Test
    fun `revocation before completion discards the read and requires a new attempt`() {
        val recap = RecapRead()
        recap.updateAccess(true)
        val attempt = recap.start()!!

        recap.finish(attempt, failed, granted = false)
        assertSame(RecapRead.NeedsAccess, recap.state)
        assertNull(recap.start())
        recap.updateAccess(true)
        assertNotSame(attempt, recap.start())
    }

    @Test
    fun `a stopped attempt cannot overwrite the next foreground attempt`() {
        val recap = RecapRead()
        recap.updateAccess(true)
        val stopped = recap.start()!!
        recap.stopReading()
        val next = recap.start()!!

        recap.finish(stopped, failed, granted = true)
        assertSame(next, recap.state)
        recap.finish(next, failed, granted = true)
        assertSame(RecapRead.Failed, recap.state)
    }
}
