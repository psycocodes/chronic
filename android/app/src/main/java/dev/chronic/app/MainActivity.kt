package dev.chronic.app

import android.app.Activity
import android.app.AlertDialog
import android.app.AppOpsManager
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.Process
import android.provider.Settings
import android.view.View
import java.io.File
import java.io.PrintWriter
import java.io.StringWriter
import java.util.Locale
import java.util.concurrent.CancellationException
import java.util.concurrent.Executors
import java.util.concurrent.Future

/** Reads usage on-device and passes the summary to the browser, or to a computer, only on request. */
class MainActivity : Activity() {
    private lateinit var screen: CompanionScreen
    private val ops by lazy { getSystemService(AppOpsManager::class.java) }
    private val recap = RecapRead()
    private val io = Executors.newSingleThreadExecutor()
    private val main = Handler(Looper.getMainLooper())
    private val accessListener = AppOpsManager.OnOpChangedListener { _, _ -> postToScreen { syncAccess() } }
    private var readTask: Future<*>? = null
    private var started = false
    private var destroyed = false
    private var room: String? = null
    private var computer: String? = null
    private var triedSettings = false
    private var sending = false

    override fun onCreate(savedInstanceState: Bundle?) {
        installCrashRecorder()
        super.onCreate(savedInstanceState)
        triedSettings = savedInstanceState?.getBoolean("triedSettings") ?: false
        room = savedInstanceState?.getString("room")
        computer = savedInstanceState?.getString("computer")
        readLink(intent)
        screen = CompanionScreen(
            this,
            ::openUsageAccess,
            ::openAppInfo,
            { syncAccess(refresh = true) },
            ::openWrap,
            ::sendToComputer,
            ::applySystemBars,
        )
        screen.setRoom(room)
        setContentView(screen.view)
        applySystemBars(ChronicPalette.load(this))
        ops.startWatchingMode(AppOpsManager.OPSTR_GET_USAGE_STATS, packageName, accessListener)
        showLastCrashIfPresent()
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        readLink(intent)
        screen.setRoom(room)
    }

    override fun onStart() {
        super.onStart()
        started = true
    }

    override fun onResume() {
        super.onResume()
        syncAccess()
    }

    override fun onStop() {
        started = false
        cancelRead()
        super.onStop()
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        outState.putString("room", room)
        outState.putString("computer", computer)
        outState.putBoolean("triedSettings", triedSettings)
    }

    override fun onDestroy() {
        ops.stopWatchingMode(accessListener)
        synchronized(main) {
            destroyed = true
            main.removeCallbacksAndMessages(null)
        }
        screen.cancelAnimation()
        screen.dismissDialogs()
        cancelRead()
        io.shutdownNow()
        super.onDestroy()
    }

    private fun postToScreen(action: () -> Unit) {
        synchronized(main) {
            if (!destroyed) main.post { action() }
        }
    }

    private fun readLink(intent: Intent?) {
        val uri = intent?.data ?: return
        if (intent.action != Intent.ACTION_VIEW || !uri.isHierarchical ||
            uri.scheme != "chronic" || uri.host != "connect"
        ) return
        val code = uri.getQueryParameters("room").singleOrNull()?.uppercase(Locale.ROOT)
        if (code != null && ROOM_RE.matches(code)) room = code
        // The computer whose QR code started this. A wrap locked with its code opens there by itself.
        val pc = uri.getQueryParameters("pc").singleOrNull()
        if (pc != null && ComputerLink.CODE_RE.matches(pc)) computer = pc
    }

    private fun syncAccess(refresh: Boolean = false) {
        val granted = hasUsageAccess()
        recap.updateAccess(granted)
        if (!granted) cancelRead()
        if (!started) return
        if (granted && (refresh || recap.state == RecapRead.Idle)) startRead() else render()
    }

    private fun startRead() {
        val attempt = recap.start() ?: return
        render()
        val context = applicationContext
        readTask = io.submit {
            val outcome = try {
                Result.success(WrapCollector(context).collect())
            } catch (_: CancellationException) {
                return@submit
            } catch (error: Throwable) {
                recordCrash(error)
                Result.failure(error)
            }
            if (!Thread.currentThread().isInterrupted) postToScreen {
                if (recap.state !== attempt) return@postToScreen
                readTask = null
                recap.finish(attempt, outcome, hasUsageAccess())
                render()
            }
        }
    }

    private fun cancelRead() {
        recap.stopReading()
        readTask?.cancel(true)
        readTask = null
    }

    private fun render() {
        screen.show(recap.state, triedSettings && Build.VERSION.SDK_INT >= 33)
    }

    private fun openUsageAccess() {
        val direct = Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS, Uri.parse("package:$packageName"))
        if (launch(direct) || launch(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS))) {
            triedSettings = true
        } else {
            screen.showError("Usage Access settings didn’t open. In Android Settings, search for Usage access and choose Chronic.")
        }
    }

    private fun openAppInfo() {
        if (!launch(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName")))) {
            screen.showError("App info didn’t open. In Android Settings, open Apps and choose Chronic.", inHelp = true)
        }
    }

    private fun openWrap() {
        if (!hasUsageAccess()) {
            syncAccess()
            return
        }
        val ready = recap.state as? RecapRead.Ready ?: return
        val payload = WrapCollector.encode(ready.result.payload)
        val intent = Intent(Intent.ACTION_VIEW, Uri.parse(importUrl(payload, room, computer)))
            .addCategory(Intent.CATEGORY_BROWSABLE)
        if (!launch(intent)) {
            screen.showError("Your browser didn’t open. Enable a browser in Android Settings, then try again.")
        }
    }

    private fun sendToComputer() {
        if (sending) return
        if (!hasUsageAccess()) {
            syncAccess()
            return
        }
        val ready = recap.state as? RecapRead.Ready ?: return
        val text = ready.result.payload.toString()
        val scanned = computer
        sending = true
        screen.showSend(CompanionScreen.Send.Busy)
        io.submit {
            val typed = if (scanned == null) ComputerLink.newTypedCode() else null
            val outcome = runCatching {
                ComputerLink.send(SITE, scanned ?: ComputerLink.fullCode(typed!!), text)
            }
            postToScreen {
                sending = false
                // One scan is good for one wrap; after that a typed code always works.
                if (outcome.isSuccess && computer == scanned) computer = null
                screen.showSend(if (outcome.isSuccess) CompanionScreen.Send.Done(typed) else CompanionScreen.Send.Failed)
            }
        }
    }

    private fun launch(intent: Intent): Boolean {
        screen.showError(null)
        return try {
            startActivity(intent)
            true
        } catch (_: ActivityNotFoundException) {
            false
        } catch (_: SecurityException) {
            false
        }
    }

    private fun hasUsageAccess(): Boolean {
        val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            ops.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), packageName)
        } else {
            @Suppress("DEPRECATION")
            ops.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), packageName)
        }
        return mode == AppOpsManager.MODE_ALLOWED
    }

    @Suppress("DEPRECATION")
    private fun applySystemBars(palette: ChronicPalette) {
        window.statusBarColor = Color.TRANSPARENT
        window.navigationBarColor = Color.TRANSPARENT
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            window.isNavigationBarContrastEnforced = false
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            window.setDecorFitsSystemWindows(false)
            val ctrl = window.peekDecorView()?.windowInsetsController ?: return
            val lightFlag = android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or
                android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
            ctrl.setSystemBarsAppearance(if (palette.isDark) 0 else lightFlag, lightFlag)
        } else {
            var flags = View.SYSTEM_UI_FLAG_LAYOUT_STABLE or
                View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            if (!palette.isDark) {
                flags = flags or View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR or View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
            }
            window.decorView.systemUiVisibility = flags
        }
    }

    private fun installCrashRecorder() {
        val prev = Thread.getDefaultUncaughtExceptionHandler()
        Thread.setDefaultUncaughtExceptionHandler { thread, throwable ->
            recordCrash(throwable)
            prev?.uncaughtException(thread, throwable)
        }
    }

    private fun recordCrash(error: Throwable) {
        try {
            val sw = StringWriter()
            error.printStackTrace(PrintWriter(sw))
            val text = "Android ${Build.VERSION.RELEASE} (SDK ${Build.VERSION.SDK_INT}) · ${Build.MANUFACTURER} ${Build.MODEL}\n${sw}"
            File(filesDir, CRASH_FILE).writeText(text.take(8000))
        } catch (_: Throwable) {
        }
    }

    private fun showLastCrashIfPresent() {
        val f = File(filesDir, CRASH_FILE)
        if (!f.exists()) return
        val log = try { f.readText().take(2400) } catch (_: Throwable) { return }
        if (log.isBlank()) return
        AlertDialog.Builder(this)
            .setTitle("Last crash report")
            .setMessage(log)
            .setPositiveButton("Copy & clear") { _, _ ->
                val cm = getSystemService(ClipboardManager::class.java)
                cm?.setPrimaryClip(ClipData.newPlainText("chronic-crash", log))
                f.delete()
            }
            .setNegativeButton("Clear") { _, _ -> f.delete() }
            .show()
    }

    companion object {
        const val SITE = "https://chronicallyonline.vercel.app"

        internal fun importUrl(payload: String, room: String?, computer: String?) =
            "$SITE/import#d=$payload" + (room?.let { "&room=$it" } ?: "") +
                (computer?.let { "&pc=$it" } ?: "")

        private val ROOM_RE = Regex("^[A-Z2-9]{6}$")
        private const val CRASH_FILE = "last_crash.txt"
    }
}
