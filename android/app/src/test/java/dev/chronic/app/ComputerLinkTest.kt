package dev.chronic.app

import java.io.File
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class ComputerLinkTest {
    private val code = "aj9WVmJRAcoDgL3S.HYnQDmMHau44Si0gLdFuiw" // fromTyped('K7M2QX') in web/src/lib/pair.js

    @Test fun `the phone and the site stretch a typed code into the same full code`() {
        assertEquals(code, ComputerLink.fullCode("K7M2QX"))
        assertTrue(ComputerLink.CODE_RE.matches(code))
        assertTrue(Regex("^[A-Z2-9]{6}$").matches(ComputerLink.newTypedCode()))
    }

    @Test fun `a sealed wrap hides its text and is never the same twice`() {
        val text = """{"apps":[{"n":"Pokémon","s":60}]}"""
        val sealed = ComputerLink.seal(code, text)
        assertEquals(12 + text.toByteArray().size + 16, sealed.size)
        assertFalse(String(sealed, Charsets.ISO_8859_1).contains("apps"))
        assertFalse(sealed.contentEquals(ComputerLink.seal(code, text)))
        // Set SEALED_OUT to open this one with the site's own code.
        System.getenv("SEALED_OUT")?.let { File(it).writeBytes(sealed) }
    }

    @Test fun `the site accepts this phone's id`() {
        assertTrue(Regex("^[a-z0-9]{10}$").matches(WrapCollector.newWho()))
    }

    @Test fun `only a real computer code is accepted from a link`() {
        assertFalse(ComputerLink.CODE_RE.matches("$code&room=ABC234"))
        assertFalse(ComputerLink.CODE_RE.matches("short.code"))
        assertEquals("${MainActivity.SITE}/import#d=QUJD&room=ABC234&pc=$code", MainActivity.importUrl("QUJD", "ABC234", code))
    }
}
