package dev.chronic.app

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class ImportUrlTest {
    private val code = "abcdEFGH1234_-xy.abcdefghijklmnopqrstuv"

    @Test fun `each button tells the site where the wrap should open`() {
        assertEquals("${MainActivity.SITE}/import#d=QUJD", MainActivity.importUrl("QUJD", null, null, false))
        assertEquals(
            "${MainActivity.SITE}/import#d=QUJD&room=ABC234&pc=$code&to=pc",
            MainActivity.importUrl("QUJD", "ABC234", code, true),
        )
    }

    @Test fun `only a real computer code is accepted from a link`() {
        assertTrue(MainActivity.COMPUTER_RE.matches(code))
        assertFalse(MainActivity.COMPUTER_RE.matches("$code&room=ABC234"))
        assertFalse(MainActivity.COMPUTER_RE.matches("short.code"))
    }
}
