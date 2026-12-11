package dev.chronic.app

import android.app.Activity
import android.app.AppOpsManager
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Process
import android.provider.Settings
import android.view.View
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import java.util.concurrent.Executors

/**
 * Bridge app: reads Usage Access on-device, then hands a compact summary to the web app via an
 * https link (#fragment, never sent to a server). No INTERNET permission — opening the browser is IPC.
 */
class MainActivity : Activity() {
    private lateinit var title: TextView
    private lateinit var status: TextView
    private lateinit var steps: LinearLayout
    private lateinit var restrictedCard: LinearLayout
    private lateinit var preview: TextView
    private lateinit var send: Button
    private var room: String? = null
    private var result: WrapCollector.Result? = null
    private var triedSettings = false
    private val io = Executors.newSingleThreadExecutor()
    private val dp by lazy { resources.displayMetrics.density }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        readRoom(intent)
        setContentView(buildUi())
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        readRoom(intent)
    }

    override fun onResume() {
        super.onResume()
        refresh()
    }

    // chronic://connect?room=ABC234 — only the room code is trusted; the destination site is fixed below.
    private fun readRoom(intent: Intent?) {
        val r = intent?.data?.getQueryParameter("room")?.uppercase()
        if (r != null && ROOM_RE.matches(r)) room = r
    }

    private fun refresh() {
        val granted = hasUsageAccess()
        steps.visibility = if (granted) View.GONE else View.VISIBLE
        // Sideloaded apps on Android 13+ get "Restricted setting" when toggling usage access. Show the fix
        // as soon as the user has come back from settings once without access.
        restrictedCard.visibility = if (!granted && triedSettings && Build.VERSION.SDK_INT >= 33) View.VISIBLE else View.GONE
        send.visibility = if (granted) View.VISIBLE else View.GONE
        send.isEnabled = false
        if (!granted) {
            title.text = "first, let chronic\nsee your screen time."
            status.text = if (triedSettings) "still no access — if the switch was greyed out or said \"restricted setting\", do the fix below 👇" else "takes ~20 seconds. nothing leaves your phone until you say so."
            preview.text = ""
            return
        }
        title.text = "reading your\nphone's diary…"
        status.text = "crunching the last year + last 7 days"
        io.execute {
            val r = runCatching { WrapCollector(this).collect() }
            runOnUiThread {
                r.onSuccess { res ->
                    result = res
                    title.text = "ok. it's\nnot great. 💀"
                    status.text = (room?.let { "joining room $it after this · " } ?: "") + "nothing has been sent anywhere yet."
                    val year = res.payload.optJSONObject("year")
                    val yearLine = year?.let { y ->
                        val perDay = y.optLong("s") * 1000 / y.optLong("days", 1).coerceAtLeast(1)
                        "≈ ${fmt(perDay)}/day across ${y.optLong("days")} days\n\n"
                    } ?: ""
                    preview.text = "YOUR YEAR\n$yearLine" + "LAST ${res.days} DAYS (exact)\n${fmt(res.dailyAvgMs)}/day\n\n" +
                        res.top.mapIndexed { i, (n, ms) -> "${i + 1}. $n — ${fmt(ms)}" }.joinToString("\n")
                    send.isEnabled = true
                }.onFailure { status.text = "couldn't read usage: ${it.message}" }
            }
        }
    }

    private fun openUsageAccess() {
        triedSettings = true
        // Android 10+ can deep-link to our own row; some OEMs ignore the data URI, so fall back to the list.
        val direct = Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS, Uri.parse("package:$packageName"))
        runCatching { startActivity(direct) }.onFailure { startActivity(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS)) }
    }

    private fun openAppInfo() {
        startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName")))
    }

    private fun openWrap() {
        val res = result ?: return
        val url = "$SITE/import#d=${WrapCollector.encode(res.payload)}" + (room?.let { "&room=$it" } ?: "")
        startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
    }

    private fun hasUsageAccess(): Boolean {
        val ops = getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
        val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) ops.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), packageName)
        else @Suppress("DEPRECATION") ops.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), packageName)
        return mode == AppOpsManager.MODE_ALLOWED
    }

    // ---------- programmatic UI ----------
    private fun px(v: Int) = (v * dp).toInt()
    private fun rounded(color: String, r: Int = 18) = GradientDrawable().apply { cornerRadius = r * dp; setColor(Color.parseColor(color)) }

    private fun pill(bg: String, fg: String, label: String, onClick: () -> Unit) = Button(this).apply {
        text = label; isAllCaps = false; textSize = 17f; setTypeface(typeface, Typeface.BOLD); setTextColor(Color.parseColor(fg))
        background = rounded(bg); setPadding(px(18), px(16), px(18), px(16)); stateListAnimator = null
        layoutParams = LinearLayout.LayoutParams(-1, -2).apply { topMargin = px(12) }
        setOnClickListener { onClick() }
    }

    private fun text(s: String, size: Float, color: String, bold: Boolean = false, mono: Boolean = false) = TextView(this).apply {
        text = s; textSize = size; setTextColor(Color.parseColor(color)); setLineSpacing(0f, 1.15f)
        typeface = if (mono) Typeface.MONOSPACE else Typeface.DEFAULT
        if (bold) setTypeface(typeface, Typeface.BOLD)
    }

    private fun step(n: Int, color: String, heading: String, body: String, action: Pair<String, () -> Unit>? = null) =
        LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = rounded("#1B1424", 22); setPadding(px(18), px(16), px(18), px(18))
            layoutParams = LinearLayout.LayoutParams(-1, -2).apply { topMargin = px(12) }
            addView(LinearLayout(this@MainActivity).apply {
                orientation = LinearLayout.HORIZONTAL
                addView(text("$n", 18f, "#0D0A14", bold = true).apply {
                    background = rounded(color, 10); setPadding(px(12), px(4), px(12), px(4))
                })
                addView(text(heading, 18f, "#FFF3E2", bold = true).apply { setPadding(px(12), px(2), 0, 0) })
            })
            addView(text(body, 15f, "#BDB4CF").apply { setPadding(0, px(10), 0, 0) })
            action?.let { (label, fn) -> addView(pill(color, "#0D0A14", label, fn)) }
        }

    private fun buildUi(): ScrollView {
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.parseColor("#0D0A14"))
            setPadding(px(20), px(52), px(20), px(32))
        }
        root.addView(text("chronic", 18f, "#0D0A14", bold = true, mono = true).apply {
            background = rounded("#D4FF3A", 8); setPadding(px(10), px(4), px(10), px(4)); rotation = -3f
            layoutParams = LinearLayout.LayoutParams(-2, -2)
        })
        title = text("", 34f, "#FFF3E2", bold = true).apply { setLineSpacing(0f, 0.95f); setPadding(0, px(18), 0, px(8)) }
        status = text("", 15f, "#BDB4CF")
        root.addView(title); root.addView(status)

        steps = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        steps.addView(step(1, "#D4FF3A", "open usage access",
            "we'll jump to the right settings page. find \"Chronic\" in the list (if it isn't already open).",
            "open usage access →" to ::openUsageAccess))
        steps.addView(step(2, "#FF3D8B", "flip the switch on",
            "turn on \"Permit usage access\" / \"Allow usage tracking\". android will warn you — that's normal, it's how screen-time apps work."))
        steps.addView(step(3, "#3DDCFF", "come back here",
            "press back. this screen updates by itself."))
        restrictedCard = step(0, "#FF6B1A", "switch greyed out? 🔒",
            "android 13+ blocks this for apps installed from a browser. fix: tap below → tap ⋮ (top-right) → \"Allow restricted settings\" → confirm with your PIN. then do step 1 again.",
            "open app info →" to ::openAppInfo).apply { (getChildAt(0) as LinearLayout).getChildAt(0).visibility = View.GONE }
        steps.addView(restrictedCard)
        root.addView(steps)

        preview = text("", 15f, "#D4FF3A", mono = true).apply { setPadding(0, px(20), 0, 0) }
        root.addView(preview)
        send = pill("#FF3D8B", "#0D0A14", "see my wrap →") { openWrap() }
        root.addView(send)
        root.addView(text("no internet permission. your stats ride inside the link's #fragment, which browsers never send to servers. you pick what friends see on the site.",
            12f, "#8A849C", mono = true).apply { setPadding(0, px(24), 0, 0) })
        return ScrollView(this).apply { setBackgroundColor(Color.parseColor("#0D0A14")); addView(root) }
    }

    private fun fmt(ms: Long): String {
        val m = ms / 60_000
        return if (m < 60) "${m}m" else "${m / 60}h ${m % 60}m"
    }

    companion object {
        const val SITE = "https://chronically-online-ochre.vercel.app"
        private val ROOM_RE = Regex("^[A-Z2-9]{6}$")
    }
}
