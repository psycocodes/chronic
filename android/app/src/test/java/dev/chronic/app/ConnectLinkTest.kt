package dev.chronic.app

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class ConnectLinkTest {
    private val pc = "aj9WVmJRAcoDgL3S.HYnQDmMHau44Si0gLdFuiw"

    @Test fun `both addresses open the app and are remembered`() {
        for (host in ConnectLink.HOSTS) {
            assertEquals(ConnectLink(host, "ABC234", pc, "WyJBbmEiXQ"), ConnectLink.parse("https://$host/connect/android?room=abc234#me=WyJBbmEiXQ&pc=$pc"))
            assertEquals(ConnectLink(host, "ABC234", pc, null), ConnectLink.parse("chronic://connect?site=$host&room=ABC234&pc=$pc"))
            assertEquals("https://$host/import#d=QUJD&room=ABC234&pc=$pc&me=WyJBbmEiXQ", MainActivity.importUrl(host, "QUJD", "ABC234", pc, "WyJBbmEiXQ"))
        }
        assertEquals("https://chronicallyonline.site/import#d=QUJD", MainActivity.importUrl(ConnectLink.HOSTS.first(), "QUJD", null, null, null))
    }

    @Test fun `a link cannot send a wrap anywhere else`() {
        assertNull(ConnectLink.parse("chronic://connect?site=evil.example&room=ABC234")!!.site)
        assertNull(ConnectLink.parse("chronic://connect?site=chronicallyonline.site@evil.example")!!.site)
        assertNull(ConnectLink.parse("chronic://connect?site=chronicallyonline.site&site=evil.example")!!.site)
        for (link in listOf("https://evil.example/connect/android", "http://chronicallyonline.site/connect/android", "https://chronicallyonline.site/me", "chronic://other?room=ABC234", "not a link")) {
            assertNull(link, ConnectLink.parse(link))
        }
    }

    @Test fun `parts that are wrong are left out`() {
        assertEquals(ConnectLink(null, null, null, null), ConnectLink.parse("chronic://connect?room=ABC&pc=short.code"))
        assertEquals(ConnectLink("chronicallyonline.site", null, null, null), ConnectLink.parse("https://chronicallyonline.site/connect/android#me=a%26room"))
        assertEquals(ConnectLink(null, null, null, null), ConnectLink.parse("chronic://connect"))
    }
}
