package dev.chronic.app

import android.animation.ValueAnimator
import android.app.Dialog
import android.content.Context
import android.content.res.ColorStateList
import android.content.res.Configuration
import android.graphics.Color
import android.graphics.Rect
import android.graphics.Typeface
import android.graphics.drawable.ColorDrawable
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.InsetDrawable
import android.graphics.drawable.RippleDrawable
import android.graphics.drawable.StateListDrawable
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.text.Spannable
import android.text.SpannableStringBuilder
import android.text.style.ImageSpan
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.Window
import android.view.WindowInsets
import android.view.animation.OvershootInterpolator
import android.widget.Button
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import kotlin.math.roundToInt

/**
 * Compact, single-page, landscape-ready Chronic Android companion:
 * - Follows system light/dark theme automatically with diffused grid background
 * - Pixelta + DM Sans + Share Tech Mono (zero stamps, zero fake handwritten notes)
 * - Custom Chronic pixel logo + pixel speaker + pixel info button
 * - Pixel-art thermal receipt printer with LCD scan animation & USAGE_MEDIA SFX
 * - Receipt scrolls independently under the pinned printer head in landscape
 * - Spoiler-free manifest (never reveals hours, top apps, or scores in-app)
 */
internal class CompanionScreen(
    private val context: Context,
    private val allowAccess: () -> Unit,
    private val openAppInfo: () -> Unit,
    private val read: () -> Unit,
    private val openHere: () -> Unit,
    private val sendToComputer: () -> Unit,
    private val onPaletteChanged: (ChronicPalette) -> Unit,
) {
    /** What happened to a wrap on its way to a computer. */
    sealed interface Send {
        data object Busy : Send
        /** [typed] is the code to type there, or null when the computer's own QR code was scanned. */
        data class Done(val typed: String?) : Send
        data object Failed : Send
    }

    private val prefs = context.getSharedPreferences(ChronicPalette.PREFS, Context.MODE_PRIVATE)
    private val config = context.resources.configuration
    private val isLandscape = config.orientation == Configuration.ORIENTATION_LANDSCAPE || config.screenWidthDp >= 640

    private val palette = ChronicPalette.load(context)
    private val pixelta = context.resources.getFont(R.font.pixelta)
    private val dmSans = context.resources.getFont(R.font.dm_sans_regular)
    private val dmBold = context.resources.getFont(R.font.dm_sans_bold)
    private val mono = context.resources.getFont(R.font.share_tech_mono)
    private val sounds = ChronicSounds { prefs.getBoolean("receipt_sound", true) }
    private val uiHandler = Handler(Looper.getMainLooper())
    private var scanTicker: Runnable? = null

    private val body = column()
    private val roomPill = TextView(context).apply {
        typeface = mono
        textSize = 11f
        letterSpacing = 0.08f
        setPadding(px(8), px(3), px(8), px(3))
        visibility = View.GONE
    }
    private val infoIcon = pixelIconButton(R.drawable.ic_info_pixel, "Data and privacy info")
    private val speakerIcon = pixelIconButton(R.drawable.ic_speaker_on, "Toggle sound")
    private val headerDivider = View(context)
    private val wordmark = TextView(context).apply {
        text = "Chronic"
        typeface = pixelta
        textSize = 27f
        contentDescription = "Chronic"
    }
    private val error = errorText()
    private val helpError = errorText()
    private val scannedNote = text("Only send it if the code you scanned was on your own screen.", 13f, dmBold).apply { visibility = View.GONE }
    private val sendPanel = panel().apply { visibility = View.GONE }
    private var renderedState: RecapRead.State? = null
    private var renderedHelp = false
    private var animatedPanel: View? = null
    private var activePrinter: PixelPrinterView? = null
    private var infoDialog: Dialog? = null

    private val outerContent = column().apply {
        val hPad = if (isLandscape) px(22) else px(16)
        setPadding(hPad, px(12), hPad, px(16))

        // Compact top bar: Chronic wordmark + room pill | pixel info + pixel speaker
        addView(LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            addView(wordmark, LinearLayout.LayoutParams(-2, -2))
            addView(roomPill, LinearLayout.LayoutParams(-2, -2).apply { marginStart = px(8) })
            addView(View(context), LinearLayout.LayoutParams(0, 1, 1f))
            addView(infoIcon.apply {
                setOnClickListener { sounds.playTap(); showInfoDialog() }
            }, LinearLayout.LayoutParams(px(38), px(38)))
            addView(speakerIcon.apply {
                setOnClickListener {
                    val next = !prefs.getBoolean("receipt_sound", true)
                    prefs.edit().putBoolean("receipt_sound", next).apply()
                    if (next) sounds.playTap() else sounds.stop()
                    syncHeaderStyles()
                }
            }, LinearLayout.LayoutParams(px(38), px(38)).apply { marginStart = px(8) })
        })

        addView(headerDivider, spaced(height = px(1), top = 10))
        addView(body, if (isLandscape) LinearLayout.LayoutParams(-1, 0, 1f).apply { topMargin = px(12) } else spaced(top = 12))
    }

    // In landscape, lock outer shell to viewport height so the right-side receipt scrolls independently.
    val view: View = if (isLandscape) {
        FrameLayout(context).apply {
            setOnApplyWindowInsetsListener { v, insets ->
                applySafeInsets(v, insets)
                insets
            }
            addView(outerContent, FrameLayout.LayoutParams(-1, -1))
        }
    } else {
        ScrollView(context).apply {
            isFillViewport = true
            clipToPadding = true
            setOnApplyWindowInsetsListener { v, insets ->
                applySafeInsets(v, insets)
                insets
            }
            addView(FrameLayout(context).apply {
                addView(outerContent, FrameLayout.LayoutParams(
                    if (config.screenWidthDp >= 560) px(520) else -1,
                    -2, Gravity.TOP or Gravity.CENTER_HORIZONTAL,
                ))
            })
        }
    }

    init {
        view.background = DiffusedGridDrawable(context.resources.displayMetrics.density, palette)
        headerDivider.setBackgroundColor(palette.accent)
        wordmark.setTextColor(palette.accent)
        roomPill.setTextColor(palette.accent)
        roomPill.background = sheet(palette.hero, palette.accent)
        syncHeaderStyles()
    }

    /** A link said which computer to send to. Only the person holding the phone knows whose that is. */
    fun setScanned(scanned: Boolean) {
        scannedNote.visibility = if (scanned) View.VISIBLE else View.GONE
    }

    fun setRoom(room: String?) {
        roomPill.visibility = if (room == null) View.GONE else View.VISIBLE
        roomPill.text = room?.let { "#$it" }
    }

    fun show(state: RecapRead.State, help: Boolean) {
        val showHelp = state == RecapRead.NeedsAccess && help
        if (state === renderedState && showHelp == renderedHelp) return
        val first = renderedState == null
        renderedState = state
        renderedHelp = showHelp
        renderInternal(state, showHelp, animatePrinter = true, animateHero = first)
    }

    private fun renderInternal(
        state: RecapRead.State,
        showHelp: Boolean,
        animatePrinter: Boolean,
        animateHero: Boolean,
    ) {
        cancelAnimation()
        body.removeAllViews()
        showError(null)
        (view as? ScrollView)?.scrollTo(0, 0)
        when (state) {
            RecapRead.NeedsAccess -> permission(showHelp)
            is RecapRead.Reading, RecapRead.Idle -> reading()
            is RecapRead.Ready -> ready(state.result, animatePrinter)
            RecapRead.Empty -> retry(
                "No history yet.",
                "Android returned no app activity yet. Use a few apps and try again.",
            )
            RecapRead.Failed -> retry(
                "Read interrupted.",
                "Unlock your phone and try again. If this repeats, verify Usage Access in Settings.",
            )
        }
        if (animateHero && ValueAnimator.areAnimatorsEnabled()) {
            animatedPanel?.let { panel ->
                panel.alpha = 0.86f
                panel.translationY = px(5).toFloat()
                panel.animate().alpha(1f).translationY(0f).setDuration(170L).start()
            }
        }
    }

    fun showError(message: String?, inHelp: Boolean = false) {
        error.text = if (inHelp) "" else message.orEmpty()
        error.visibility = if (message != null && !inHelp) View.VISIBLE else View.GONE
        helpError.text = if (inHelp) message.orEmpty() else ""
        helpError.visibility = if (message != null && inHelp) View.VISIBLE else View.GONE
    }

    fun showSend(send: Send) {
        sendPanel.removeAllViews()
        sendPanel.visibility = View.VISIBLE
        when (send) {
            Send.Busy -> sendPanel.addView(text("Locking your wrap and sending it…", 14f, dmBold))
            Send.Failed -> {
                sendPanel.addView(text("It didn’t go through.", 14f, dmBold))
                sendPanel.addView(text("Check your internet connection, then tap Send to my computer again.", 13f, dmSans, palette.mutedInk), spaced(top = 3))
            }
            is Send.Done -> if (send.typed == null) {
                sendPanel.addView(text("Sent. Look at your computer.", 14f, dmBold))
                sendPanel.addView(text("Your wrap opens there by itself while the page with the code is open. If it doesn’t, tap Send to my computer again for a code to type.", 13f, dmSans, palette.mutedInk), spaced(top = 3))
            } else {
                sendPanel.addView(text("Type this on your computer", 14f, dmBold))
                sendPanel.addView(text(send.typed, 38f, mono, palette.accent).apply {
                    letterSpacing = 0.14f
                    contentDescription = send.typed.toList().joinToString(" ")
                }, spaced(top = 4))
                sendPanel.addView(text("Open ${ConnectLink.HOSTS.joinToString(" or ") { "$it/pc" }} there. The code works once, for 30 minutes. Anyone with it can open your wrap.", 13f, dmSans, palette.mutedInk), spaced(top = 4))
            }
        }
        sendPanel.announce()
    }

    private fun View.announce() {
        accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_POLITE
        post { requestRectangleOnScreen(Rect(0, 0, width, height)) }
    }

    fun cancelAnimation() {
        scanTicker?.let { uiHandler.removeCallbacks(it) }
        scanTicker = null
        animatedPanel?.let {
            it.animate().cancel()
            it.alpha = 1f
            it.translationY = 0f
        }
        animatedPanel = null
        activePrinter?.cancel()
        activePrinter = null
        sounds.stop()
    }

    fun dismissDialogs() {
        infoDialog?.dismiss()
        infoDialog = null
    }

    private fun syncHeaderStyles() {
        val soundOn = prefs.getBoolean("receipt_sound", true)
        speakerIcon.setImageResource(if (soundOn) R.drawable.ic_speaker_on else R.drawable.ic_speaker_off)
        speakerIcon.contentDescription = if (soundOn) "Mute sound effects" else "Unmute sound effects"
        listOf(infoIcon, speakerIcon).forEach { icon ->
            icon.imageTintList = ColorStateList.valueOf(palette.ink)
            icon.background = GradientDrawable().apply {
                setColor(palette.pillBg)
                setStroke(px(1), palette.rule)
                cornerRadius = pxF(4f)
            }
        }
        error.setTextColor(palette.ink)
        error.background = sheet(palette.card, palette.accent)
        helpError.setTextColor(palette.ink)
        helpError.background = sheet(palette.card, palette.warnBorder)
    }

    private fun permission(autoExpandRestricted: Boolean) {
        val leftCol = column().apply {
            addView(hero(
                "Your phone has receipts.",
                "Connect once to unlock your cards & friend blends. Zero spoilers here — everything opens in the wrap.",
                artRes = R.drawable.chronic_fish,
                showTeasers = true,
            ))
            addView(button("Open Usage Access", iconRes = R.drawable.ic_btn_open, primary = true) {
                sounds.playTap()
                allowAccess()
            }, spaced(top = 12))
            detachFromParent(error)
            addView(error, spaced(top = 8))
        }

        val rightCol = column().apply {
            addView(panel().apply {
                addView(text("3-STEP SETUP · LOCKED BY ANDROID", 10.5f, mono, palette.accent).apply { letterSpacing = 0.08f })
                addView(stepRow("1", "Tap Open Usage Access and pick Chronic."), spaced(top = 8))
                addView(stepRow("2", "Turn the switch on. If it’s greyed out, use the fix below."), spaced(top = 6))
                addView(stepRow("3", "Return here — your manifest prints automatically."), spaced(top = 6))
            })

            if (Build.VERSION.SDK_INT >= 33) {
                val details = column().apply {
                    visibility = if (autoExpandRestricted) View.VISIBLE else View.GONE
                    addView(text(
                        "Android locks the switch for apps from outside Google Play. The ⋮ menu that unlocks it only appears after Android has denied access once, so step 1 matters. It stays hidden during a call.",
                        12.5f, dmSans, palette.warnText,
                    ), spaced(top = 6))
                    addView(stepRow("1", "Tap Open Usage Access, then tap the greyed-out switch. Android says “App was denied access”. Tap Close."), spaced(top = 6))
                    addView(stepRow("2", "Come back here and tap Open App info, then ⋮ at the top right. No ⋮? Do step 1 again."), spaced(top = 5))
                    addView(stepRow("3", "Tap Allow restricted settings, then go back and turn the switch on."), spaced(top = 5))
                    addView(button("Open App info") {
                        sounds.playTap()
                        openAppInfo()
                    }, spaced(top = 8))
                    detachFromParent(helpError)
                    addView(helpError, spaced(top = 6))
                }
                val toggle = button(
                    if (autoExpandRestricted) "Hide Restricted Settings fix" else "Switch greyed out? Restricted Settings fix",
                ) {
                    sounds.playTap()
                    val opening = details.visibility == View.GONE
                    details.visibility = if (opening) View.VISIBLE else View.GONE
                    (details.parent as? LinearLayout)?.getChildAt(1)?.let { v ->
                        (v as? Button)?.text =
                            if (opening) "Hide Restricted Settings fix" else "Switch greyed out? Restricted Settings fix"
                    }
                }
                addView(column().apply {
                    background = sheet(if (autoExpandRestricted) palette.warnBg else palette.card, if (autoExpandRestricted) palette.warnBorder else palette.rule)
                    setPadding(px(12), px(10), px(12), px(12))
                    addView(text("ANDROID 13–17 · RESTRICTED SETTINGS", 10f, mono, if (autoExpandRestricted) palette.warnText else palette.accent).apply { letterSpacing = 0.08f })
                    addView(toggle, spaced(top = 6))
                    addView(details)
                }, spaced(top = 10))
            }
        }

        layoutColumns(leftCol, rightCol, rightScrolls = isLandscape)
    }

    private fun reading() {
        sounds.playScanStart()
        val messages = listOf(
            "SCAN 01/04" to "Scanning recent app events…",
            "SCAN 02/04" to "Checking monthly OS buckets…",
            "SCAN 03/04" to "Reading available yearly span…",
            "SCAN 04/04" to "Sealing spoiler-free receipt…",
        )
        val statusText = text(messages[0].second, 14f, dmSans, palette.mutedInk)
        val printer = PixelPrinterView(context, palette, pixelta, dmSans, dmBold, mono, sounds, scrollableReceipt = false).apply {
            showScanning(messages[0].first)
        }
        activePrinter = printer

        var step = 0
        val ticker = object : Runnable {
            override fun run() {
                step = (step + 1) % messages.size
                statusText.text = messages[step].second
                printer.showScanning(messages[step].first)
                uiHandler.postDelayed(this, 1050L)
            }
        }
        scanTicker = ticker
        uiHandler.postDelayed(ticker, 1050L)

        val leftCol = column().apply {
            addView(hero(
                "Printing your receipt…",
                "Reading history locally on your phone. Nothing is revealed until you open the wrap.",
                artRes = R.drawable.chronic_folder,
                interactiveFolder = true,
                startFolderOpen = false,
            ))
            addView(statusText, spaced(top = 10).apply { marginStart = px(14) })
        }
        val rightCol = column().apply { addView(printer) }
        layoutColumns(leftCol, rightCol, rightScrolls = false)
    }

    private fun ready(result: WrapCollector.Result, animatePrinter: Boolean) {
        val rows = buildManifestRows(result)
        val seed = "${result.recordedDates.size}-${result.payload.optJSONArray("apps")?.length() ?: 0}-${result.payload.optJSONObject("year")?.optLong("days") ?: 0}"
        val printer = PixelPrinterView(
            context, palette, pixelta, dmSans, dmBold, mono, sounds,
            scrollableReceipt = isLandscape,
        )
        activePrinter = printer
        printer.showManifest(rows, seed, animate = animatePrinter)

        val leftCol = column().apply {
            addView(hero(
                "Ready to unwrap.",
                "Your usage is packed with zero spoilers. See your hours, top apps & room blend here or on a bigger screen.",
                artRes = R.drawable.chronic_folder,
                interactiveFolder = true,
                startFolderOpen = true,
            ))
            addView(button("Open on this phone", iconRes = R.drawable.ic_btn_open, primary = true) {
                sounds.playTap()
                openHere()
            }, spaced(top = 12))
            addView(button("Send to my computer", iconRes = R.drawable.ic_btn_computer) {
                sounds.playTap()
                sendToComputer()
            }, spaced(top = 8))
            detachFromParent(scannedNote)
            addView(scannedNote, spaced(top = 6))
            addView(text("Works with ${ConnectLink.HOSTS.joinToString(" and ")}.", 12f, dmSans, palette.mutedInk), spaced(top = 8))
            detachFromParent(sendPanel)
            sendPanel.visibility = View.GONE
            addView(sendPanel, spaced(top = 8))
            detachFromParent(error)
            addView(error, spaced(top = 8))
            addView(LinearLayout(context).apply {
                orientation = LinearLayout.HORIZONTAL
                addView(button("Reprint", iconRes = R.drawable.ic_btn_reprint) {
                    printer.showManifest(rows, seed, animate = true)
                }, LinearLayout.LayoutParams(0, -2, 1f).apply { marginEnd = px(5) })
                addView(button("Rescan", iconRes = R.drawable.ic_btn_rescan) {
                    sounds.playTap()
                    read()
                }, LinearLayout.LayoutParams(0, -2, 1f).apply { marginStart = px(5) })
            }, spaced(top = 8))
        }

        val rightCol: View = if (isLandscape) {
            printer.apply { layoutParams = LinearLayout.LayoutParams(-1, -1) }
        } else {
            column().apply { addView(printer) }
        }
        layoutColumns(leftCol, rightCol, rightScrolls = false, fillRightInLandscape = isLandscape)
    }

    private fun retry(title: String, description: String) {
        body.addView(hero(title, description))
        body.addView(button("Retry") {
            sounds.playTap()
            read()
        }, spaced(top = 12))
    }

    private fun layoutColumns(
        left: View,
        right: View,
        rightScrolls: Boolean,
        fillRightInLandscape: Boolean = false,
    ) {
        if (isLandscape) {
            val rightNode: View = if (rightScrolls) {
                ScrollView(context).apply {
                    isVerticalScrollBarEnabled = true
                    addView(right, FrameLayout.LayoutParams(-1, -2))
                }
            } else {
                right
            }
            val rightParams = LinearLayout.LayoutParams(
                0,
                if (fillRightInLandscape || rightScrolls) -1 else -2,
                1.08f,
            ).apply { marginStart = px(12) }
            body.addView(LinearLayout(context).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.TOP
                addView(ScrollView(context).apply {
                    isVerticalScrollBarEnabled = false
                    addView(left, FrameLayout.LayoutParams(-1, -2))
                }, LinearLayout.LayoutParams(0, -1, 1f).apply { marginEnd = px(12) })
                addView(rightNode, rightParams)
            }, LinearLayout.LayoutParams(-1, -1))
        } else {
            body.addView(left)
            body.addView(right, spaced(top = 12))
        }
    }

    private fun buildManifestRows(result: WrapCollector.Result): List<PixelPrinterView.ManifestRow> {
        val rows = ArrayList<PixelPrinterView.ManifestRow>()
        val payload = result.payload
        val dates = result.recordedDates
        if (dates.isNotEmpty()) rows += PixelPrinterView.ManifestRow("Recent window", "${dates.size}d", barWidthDp = 44)
        val appCount = payload.optJSONArray("apps")?.length() ?: 0
        if (appCount > 0) rows += PixelPrinterView.ManifestRow("Apps scanned", "$appCount", barWidthDp = 36)
        if (payload.optJSONArray("hourly")?.length() == 24) rows += PixelPrinterView.ManifestRow("24h clock", null, barWidthDp = 56)
        payload.optJSONObject("year")?.let { year ->
            val yDays = year.optLong("days", 0L)
            rows += PixelPrinterView.ManifestRow("Yearly buckets", if (yDays > 0) "≈${yDays}d" else null, barWidthDp = 48)
            val mCount = year.optJSONArray("months")?.length() ?: 0
            if (mCount > 0) rows += PixelPrinterView.ManifestRow("Monthly slices", "$mCount", barWidthDp = 34)
            if (year.has("unlocks")) rows += PixelPrinterView.ManifestRow("Yearly unlocks", null, barWidthDp = 40)
        }
        if (payload.has("unlocks")) rows += PixelPrinterView.ManifestRow("Recent unlocks", null, barWidthDp = 38)
        if (payload.has("notifs")) rows += PixelPrinterView.ManifestRow("Notifications", null, barWidthDp = 44)
        if (payload.has("longest")) rows += PixelPrinterView.ManifestRow("Longest binge", null, barWidthDp = 52)
        return rows
    }

    private fun hero(
        title: String,
        description: String,
        artRes: Int? = null,
        showTeasers: Boolean = false,
        interactiveFolder: Boolean = false,
        startFolderOpen: Boolean = false,
    ): View {
        val showArt = artRes != null && config.screenWidthDp >= 340 && config.fontScale < 1.35f
        val front = column().apply {
            setPadding(px(14), px(14), px(14), px(14))
            background = sheet(palette.hero, palette.accent)
            addView(LinearLayout(context).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
                addView(column().apply {
                    addView(heading(title, if (isLandscape) 25f else 28f, pixelta).apply {
                        accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_POLITE
                    })
                    addView(text(description, 13.5f, dmSans, palette.mutedInk), spaced(top = 6))
                }, LinearLayout.LayoutParams(0, -2, 1f))
                if (showArt) {
                    val artView: View = if (interactiveFolder) {
                        InteractiveFolderView(context, palette, sounds, startOpen = startFolderOpen)
                    } else {
                        ImageView(context).apply {
                            setImageResource(artRes!!)
                            scaleType = ImageView.ScaleType.FIT_CENTER
                            importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
                        }
                    }
                    addView(artView, LinearLayout.LayoutParams(px(64), px(62)).apply { marginStart = px(10) })
                }
            })

            if (showTeasers) {
                addView(LinearLayout(context).apply {
                    orientation = LinearLayout.HORIZONTAL
                    listOf("24H CLOCK", "TOP APPS", "FRIEND BLEND").forEachIndexed { idx, tag ->
                        addView(TextView(context).apply {
                            text = tag
                            typeface = mono
                            textSize = 10f
                            letterSpacing = 0.06f
                            setTextColor(palette.accent)
                            setPadding(px(7), px(3), px(7), px(3))
                            background = sheet(palette.card, palette.rule)
                        }, LinearLayout.LayoutParams(-2, -2).apply { if (idx > 0) marginStart = px(6) })
                    }
                }, spaced(top = 10))
            }
        }
        if (Build.VERSION.SDK_INT >= 28) body.accessibilityPaneTitle = title
        val wrap = FrameLayout(context).apply {
            background = InsetDrawable(ColorDrawable(palette.shadow), px(3), px(3), 0, 0)
            addView(front, FrameLayout.LayoutParams(-1, -2).apply {
                marginEnd = px(3)
                bottomMargin = px(3)
            })
        }
        animatedPanel = front
        return wrap
    }

    private fun showInfoDialog() {
        dismissDialogs()
        val dialog = Dialog(context)
        dialog.requestWindowFeature(Window.FEATURE_NO_TITLE)
        val card = column().apply {
            background = sheet(palette.card, palette.accent)
            setPadding(px(18), px(16), px(18), px(16))

            addView(LinearLayout(context).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
                addView(heading("Data & Privacy", 24f, pixelta), LinearLayout.LayoutParams(0, -2, 1f))
                addView(TextView(context).apply {
                    text = "CLOSE"
                    typeface = mono
                    textSize = 11f
                    setTextColor(palette.accent)
                    setPadding(px(8), px(6), px(8), px(6))
                    setOnClickListener { sounds.playTap(); dialog.dismiss() }
                })
            })
            addView(View(context).apply { setBackgroundColor(palette.rule) }, spaced(height = px(1), top = 10))

            addView(ScrollView(context).apply {
                addView(column().apply {
                    infoSection("COLLECTED", "• Last 7 complete days of UsageEvents (sessions, screen on/off, unlocks, quick checks, notification and share counts, longest binge).\n• Rolling yearly & monthly OS buckets (uninstalled apps are wiped by Android).\n• Yearly unlock counts via queryEventStats (API 28+).\n• Mobile and Wi-Fi data totals, and which app used the most mobile data. Amounts only, never what was sent.\n• App names, OS categories & your oldest app’s install date via PackageManager.")
                    infoSection("NEVER READ", "Messages, photos, contacts, URLs, passwords, location, call audio, or keystrokes.")
                    infoSection("WEBSITE", "Chronic opens your wrap on ${ConnectLink.HOSTS.joinToString(" or ")}. They are the same site, and links from both open this app. It goes back to the one you came from, because your browser keeps your name and rooms separately for each.")
                    infoSection("INTERNET", "The app goes online for one thing: Send to my computer. It locks your wrap on this phone first, and only the code you type or scanned can unlock it. That code never reaches us, and the locked copy is deleted on arrival or after 30 minutes. Open on this phone passes data to your browser in a URL #fragment, which never reaches a server. Joining a room uploads a summary. Cloud backup is off.")
                    infoSection("RESTRICTED SETTINGS", "Android 13+ hides App info → ⋮ → Allow restricted settings until you tap the greyed-out Usage Access switch once and Android says “App was denied access”. Android 15+ ECM also skips it for Play Store/ADB installs and can block changes during calls.")
                })
            }, LinearLayout.LayoutParams(-1, 0, 1f).apply { topMargin = px(8) })
        }
        dialog.setContentView(card)
        dialog.window?.apply {
            setBackgroundDrawable(ColorDrawable(Color.TRANSPARENT))
            val dm = context.resources.displayMetrics
            setLayout((dm.widthPixels * if (isLandscape) 0.72 else 0.90).roundToInt(), (dm.heightPixels * 0.78).roundToInt().coerceAtMost(px(560)))
        }
        dialog.show()
        infoDialog = dialog
    }

    private fun LinearLayout.infoSection(heading: String, copy: String) {
        addView(text(heading, 10.5f, mono, palette.accent).apply { letterSpacing = 0.08f }, spaced(top = 10))
        addView(text(copy, 13f, dmSans, palette.ink), spaced(top = 3))
    }

    private fun applySafeInsets(v: View, insets: WindowInsets) {
        if (Build.VERSION.SDK_INT >= 30) {
            val safe = insets.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout())
            v.setPadding(safe.left, safe.top, safe.right, safe.bottom)
        } else {
            @Suppress("DEPRECATION")
            v.setPadding(
                insets.systemWindowInsetLeft, insets.systemWindowInsetTop,
                insets.systemWindowInsetRight, insets.systemWindowInsetBottom,
            )
        }
    }

    private fun pixelIconButton(resId: Int, desc: String) = ImageView(context).apply {
        setImageResource(resId)
        scaleType = ImageView.ScaleType.CENTER_INSIDE
        setPadding(px(8), px(8), px(8), px(8))
        contentDescription = desc
    }

    private fun stepRow(num: String, bodyCopy: String) = LinearLayout(context).apply {
        orientation = LinearLayout.HORIZONTAL
        gravity = Gravity.TOP
        addView(TextView(context).apply {
            text = num
            typeface = mono
            textSize = 11f
            gravity = Gravity.CENTER
            setTextColor(palette.accentText)
            background = GradientDrawable().apply {
                setColor(palette.accent)
                cornerRadius = pxF(3f)
            }
        }, LinearLayout.LayoutParams(px(20), px(20)).apply { topMargin = px(1) })
        addView(text(bodyCopy, 13f, dmSans, palette.ink), LinearLayout.LayoutParams(0, -2, 1f).apply { marginStart = px(8) })
    }

    private fun column() = LinearLayout(context).apply { orientation = LinearLayout.VERTICAL }
    private fun panel() = column().apply {
        background = sheet(palette.card, palette.rule)
        setPadding(px(12), px(10), px(12), px(12))
    }

    private fun errorText() = text("", 13f, dmBold, palette.ink).apply {
        setPadding(px(10), px(8), px(10), px(8))
        accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_POLITE
        visibility = View.GONE
    }

    private fun text(label: String, sp: Float, font: Typeface = dmSans, color: Int = palette.ink) =
        TextView(context).apply {
            text = label
            textSize = sp
            typeface = font
            setTextColor(color)
            setTextIsSelectable(true)
        }

    private fun heading(label: String, sp: Float, font: Typeface) = text(label, sp, font, palette.ink).apply {
        if (Build.VERSION.SDK_INT >= 28) isAccessibilityHeading = true
    }

    private fun detachFromParent(v: View) {
        (v.parent as? ViewGroup)?.removeView(v)
    }

    private fun button(label: String, iconRes: Int? = null, primary: Boolean = false, action: () -> Unit) =
        Button(context).apply {
            isAllCaps = false
            textSize = 14.5f
            typeface = dmBold
            minHeight = px(44)
            gravity = Gravity.CENTER
            val fill = if (primary) palette.accent else palette.card
            val fg = if (primary) palette.accentText else palette.accent
            setTextColor(fg)
            if (iconRes != null) {
                val icon = context.getDrawable(iconRes)?.mutate()
                if (icon != null) {
                    val size = px(16)
                    icon.setBounds(0, 0, size, size)
                    icon.setTint(fg)
                    val spanFlag = if (Build.VERSION.SDK_INT >= 29) ImageSpan.ALIGN_CENTER else ImageSpan.ALIGN_BOTTOM
                    val ssb = SpannableStringBuilder("  $label")
                    ssb.setSpan(ImageSpan(icon, spanFlag), 0, 1, Spannable.SPAN_EXCLUSIVE_EXCLUSIVE)
                    text = ssb
                } else {
                    text = label
                }
            } else {
                text = label
            }
            background = StateListDrawable().apply {
                val focusFill = if (primary) palette.ink else palette.hero
                addState(intArrayOf(android.R.attr.state_focused), sheet(focusFill, palette.ink))
                addState(intArrayOf(), RippleDrawable(ColorStateList.valueOf(0x336B82FF), sheet(fill, palette.accent), null))
            }
            setPadding(px(12), px(8), px(12), px(8))
            stateListAnimator = null
            setOnClickListener { action() }
        }

    /** Interactive folder: cleanly swaps between closed and open folder sprites on tap. */
    private class InteractiveFolderView(
        context: Context,
        @Suppress("UNUSED_PARAMETER") palette: ChronicPalette,
        private val sounds: ChronicSounds,
        startOpen: Boolean,
    ) : FrameLayout(context) {
        private var isOpen = startOpen
        private val folderImg = ImageView(context).apply {
            scaleType = ImageView.ScaleType.FIT_CENTER
            importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
        }

        init {
            contentDescription = "Interactive folder, tap to open or close"
            addView(folderImg, LayoutParams(-1, -1))
            applyState(animate = false)

            if (startOpen && ValueAnimator.areAnimatorsEnabled()) {
                isOpen = false
                applyState(animate = false)
                postDelayed({
                    isOpen = true
                    applyState(animate = true)
                }, 220L)
            }

            setOnClickListener {
                sounds.playTap()
                isOpen = !isOpen
                applyState(animate = true)
            }
        }

        private fun applyState(animate: Boolean) {
            folderImg.setImageResource(if (isOpen) R.drawable.chronic_folder else R.drawable.chronic_folder_closed)
            if (!animate || !ValueAnimator.areAnimatorsEnabled()) return
            folderImg.scaleX = 0.90f
            folderImg.scaleY = 0.90f
            folderImg.rotation = if (isOpen) -4f else 3f
            folderImg.animate()
                .scaleX(1f)
                .scaleY(1f)
                .rotation(0f)
                .setDuration(220L)
                .setInterpolator(OvershootInterpolator(1.6f))
                .start()
        }
    }

    private fun sheet(fill: Int, border: Int) = GradientDrawable().apply {
        setColor(fill)
        setStroke(px(1), border)
    }

    private fun spaced(height: Int = -2, top: Int) =
        LinearLayout.LayoutParams(-1, height).apply { topMargin = px(top) }

    private fun px(dp: Int) = (dp * context.resources.displayMetrics.density).roundToInt()
    private fun pxF(dp: Float) = dp * context.resources.displayMetrics.density
}
