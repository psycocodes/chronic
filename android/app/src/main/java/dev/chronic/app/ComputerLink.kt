package dev.chronic.app

import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.security.SecureRandom
import java.util.Base64
import javax.crypto.Cipher
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.PBEKeySpec
import javax.crypto.spec.SecretKeySpec

/**
 * Locks a wrap on the phone and leaves it on the site for one computer to collect. The Kotlin half of web/src/lib/pair.js:
 * a full code is "<id>.<key>", and the site only ever sees the id and the locked bytes.
 */
internal object ComputerLink {
    val CODE_RE = Regex("^[A-Za-z0-9_-]{16}\\.[A-Za-z0-9_-]{22}$")
    private const val LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    private val random = SecureRandom()

    fun newTypedCode() = String(CharArray(6) { LETTERS[random.nextInt(LETTERS.length)] })

    /** Stretches six typed characters into a full code. Slow on purpose, so take it off the main thread. */
    fun fullCode(typed: String): String {
        val spec = PBEKeySpec(typed.toCharArray(), "chronic-pair".toByteArray(), 600_000, 28 * 8)
        val bytes = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).encoded
        val text = Base64.getUrlEncoder().withoutPadding()
        return text.encodeToString(bytes.copyOfRange(0, 12)) + "." + text.encodeToString(bytes.copyOfRange(12, 28))
    }

    fun seal(code: String, text: String): ByteArray {
        val iv = ByteArray(12).also(random::nextBytes)
        val key = SecretKeySpec(Base64.getUrlDecoder().decode(code.substringAfter('.')), "AES")
        val cipher = Cipher.getInstance("AES/GCM/NoPadding").apply { init(Cipher.ENCRYPT_MODE, key, GCMParameterSpec(128, iv)) }
        return iv + cipher.doFinal(text.toByteArray())
    }

    @Throws(IOException::class)
    fun send(site: String, code: String, text: String) {
        val sealed = seal(code, text)
        val request = URL("$site/api/pair?id=${code.substringBefore('.')}").openConnection() as HttpURLConnection
        try {
            request.requestMethod = "POST"
            request.connectTimeout = 15_000
            request.readTimeout = 20_000
            request.doOutput = true
            request.setRequestProperty("Content-Type", "application/octet-stream")
            request.setFixedLengthStreamingMode(sealed.size)
            request.outputStream.use { it.write(sealed) }
            if (request.responseCode != 204) throw IOException("The site answered ${request.responseCode}")
        } finally {
            request.disconnect()
        }
    }
}
