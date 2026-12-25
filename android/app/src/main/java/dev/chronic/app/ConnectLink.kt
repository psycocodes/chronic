package dev.chronic.app

import java.net.URI
import java.net.URISyntaxException
import java.util.Locale

/** What a link into the app carries. A part that is missing or malformed is null. */
internal data class ConnectLink(
    /** The address it came from, always one of [HOSTS]. */
    val site: String?,
    val room: String?,
    /** The computer whose QR code started this. A wrap locked with its code opens there by itself. */
    val computer: String?,
    /** The name and face typed on that computer. Only the site reads it. */
    val me: String?,
) {
    companion object {
        /** Both addresses are the same site, but a browser keeps names and rooms apart for each. The first is the default. */
        val HOSTS = listOf("chronicallyonline.site", "chronicallyonline.vercel.app")
        private val ROOM_RE = Regex("^[A-Z2-9]{6}$")
        private val ME_RE = Regex("^[A-Za-z0-9_-]{1,600}$")

        /** Reads chronic://connect?site=…&room=…&pc=… and https://<either address>/connect/android?room=…#me=…&pc=… */
        fun parse(link: String): ConnectLink? {
            val uri = try { URI(link) } catch (_: URISyntaxException) { return null }
            val query = parts(uri.rawQuery)
            val hash = parts(uri.rawFragment)
            val fromApp = uri.scheme == "chronic" && uri.host == "connect"
            val fromSite = uri.scheme == "https" && uri.host in HOSTS && uri.path == "/connect/android"
            if (!fromApp && !fromSite) return null
            return ConnectLink(
                site = if (fromSite) uri.host else query["site"]?.takeIf { it in HOSTS },
                room = query["room"]?.uppercase(Locale.ROOT)?.takeIf(ROOM_RE::matches),
                computer = (if (fromSite) hash else query)["pc"]?.takeIf(ComputerLink.CODE_RE::matches),
                me = hash["me"]?.takeIf(ME_RE::matches),
            )
        }

        /** A part that is given twice is not trusted. */
        private fun parts(text: String?) = text.orEmpty().split('&')
            .groupBy({ it.substringBefore('=') }, { it.substringAfter('=', "") })
            .mapNotNull { (key, values) -> values.singleOrNull()?.let { key to it } }.toMap()
    }
}
