package dev.chronic.app

import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.math.PI
import kotlin.math.sin
import kotlin.random.Random

/**
 * Offline synthesized sound effects routed on USAGE_MEDIA so they play reliably even
 * when system Touch Sounds are disabled on OEM skins (Nothing OS, One UI, HyperOS).
 * Each worker thread exclusively owns its AudioTrack to avoid native use-after-release races.
 */
internal class ChronicSounds(private val enabled: () -> Boolean) {
    private val sampleRate = 22_050
    private val printCancel = AtomicBoolean(false)
    @Volatile
    private var printWorker: Thread? = null

    fun playTap() {
        if (!enabled()) return
        val len = (sampleRate * 0.042).toInt()
        val buf = ShortArray(len)
        for (i in 0 until len) {
            val p = i.toDouble() / len
            val env = (1.0 - p) * (1.0 - p)
            val freq = 660.0 - 300.0 * p
            buf[i] = (sin(2.0 * PI * freq * i / sampleRate) * env * 0.38 * Short.MAX_VALUE).toInt().toShort()
        }
        playPcm(buf, 80L, isPrint = false)
    }

    fun playScanStart() {
        if (!enabled()) return
        val len = (sampleRate * 0.13).toInt()
        val buf = ShortArray(len)
        for (i in 0 until len) {
            val p = i.toDouble() / len
            val env = sin(PI * p)
            val freq = if (p < 0.5) 440.0 else 587.33
            buf[i] = (sin(2.0 * PI * freq * i / sampleRate) * env * 0.28 * Short.MAX_VALUE).toInt().toShort()
        }
        playPcm(buf, 160L, isPrint = false)
    }

    fun playReadyChime() {
        if (!enabled()) return
        val note1 = (sampleRate * 0.095).toInt()
        val note2 = (sampleRate * 0.16).toInt()
        val buf = ShortArray(note1 + note2)
        for (i in 0 until note1) {
            val p = i.toDouble() / note1
            val env = sin(PI * p) * (1.0 - 0.25 * p)
            buf[i] = (sin(2.0 * PI * 523.25 * i / sampleRate) * env * 0.32 * Short.MAX_VALUE).toInt().toShort()
        }
        for (i in 0 until note2) {
            val p = i.toDouble() / note2
            val env = (1.0 - p) * (1.0 - p)
            buf[note1 + i] = (sin(2.0 * PI * 659.25 * i / sampleRate) * env * 0.36 * Short.MAX_VALUE).toInt().toShort()
        }
        playPcm(buf, 300L, isPrint = false)
    }

    fun playPrint(durationMs: Long = 1350L) {
        if (!enabled()) return
        val feedMs = (durationMs - 180L).coerceAtLeast(300L)
        val totalSamples = ((durationMs + 60L) * sampleRate / 1000L).toInt()
        val feedSamples = (feedMs * sampleRate / 1000L).toInt()
        val out = ShortArray(totalSamples)
        val rng = Random(42)
        val tickInterval = (sampleRate * 0.048).toInt()
        val tickLen = (sampleRate * 0.017).toInt()
        var lastNoise = 0.0
        for (i in 0 until feedSamples.coerceAtMost(totalSamples)) {
            val phase = i % tickInterval
            val tickEnv = if (phase < tickLen) {
                val p = phase.toDouble() / tickLen
                (1.0 - p) * (1.0 - p)
            } else {
                0.0
            }
            val buzz = sin(2.0 * PI * 1020.0 * i / sampleRate) * 0.50 +
                sin(2.0 * PI * 240.0 * i / sampleRate) * 0.38
            val rawNoise = rng.nextDouble(-1.0, 1.0)
            lastNoise = lastNoise * 0.58 + rawNoise * 0.42
            val sample = (buzz * tickEnv * 0.55 + lastNoise * 0.14).coerceIn(-0.95, 0.95)
            out[i] = (sample * Short.MAX_VALUE).toInt().toShort()
        }
        val tearStart = feedSamples
        val tearLen = (sampleRate * 0.15).toInt()
        var prev = 0.0
        for (j in 0 until tearLen) {
            val idx = tearStart + j
            if (idx >= totalSamples) break
            val p = j.toDouble() / tearLen
            val env = sin(PI * p) * (1.0 - 0.3 * p)
            val n = rng.nextDouble(-1.0, 1.0)
            val hp = n - prev * 0.72
            prev = n
            out[idx] = ((hp * env * 0.45).coerceIn(-0.95, 0.95) * Short.MAX_VALUE).toInt().toShort()
        }
        playPcm(out, durationMs + 220L, isPrint = true)
    }

    private fun playPcm(samples: ShortArray, waitMs: Long, isPrint: Boolean) {
        if (isPrint) stop()
        val localCancel = if (isPrint) {
            AtomicBoolean(false).also { printCancel.set(false) }
        } else {
            AtomicBoolean(false)
        }
        val t = Thread({
            var track: AudioTrack? = null
            try {
                val byteLen = samples.size * 2
                val minBuf = AudioTrack.getMinBufferSize(
                    sampleRate,
                    AudioFormat.CHANNEL_OUT_MONO,
                    AudioFormat.ENCODING_PCM_16BIT,
                )
                if (minBuf <= 0) return@Thread
                track = AudioTrack.Builder()
                    .setAudioAttributes(
                        AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_MEDIA)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                            .build(),
                    )
                    .setAudioFormat(
                        AudioFormat.Builder()
                            .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                            .setSampleRate(sampleRate)
                            .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                            .build(),
                    )
                    .setBufferSizeInBytes(minBuf.coerceAtLeast(byteLen))
                    .setTransferMode(AudioTrack.MODE_STATIC)
                    .build()
                track.write(samples, 0, samples.size)
                val cancelled = { localCancel.get() || (isPrint && printCancel.get()) || Thread.currentThread().isInterrupted }
                if (cancelled()) return@Thread
                track.play()
                var elapsed = 0L
                while (elapsed < waitMs && !cancelled()) {
                    Thread.sleep(25L)
                    elapsed += 25L
                }
            } catch (_: Throwable) {
            } finally {
                try { track?.pause() } catch (_: Throwable) {}
                try { track?.flush() } catch (_: Throwable) {}
                try { track?.stop() } catch (_: Throwable) {}
                try { track?.release() } catch (_: Throwable) {}
            }
        }, if (isPrint) "chronic-print-sfx" else "chronic-ui-sfx").apply { isDaemon = true }
        if (isPrint) printWorker = t
        t.start()
    }

    fun stop() {
        printCancel.set(true)
        printWorker?.interrupt()
        printWorker = null
    }
}
