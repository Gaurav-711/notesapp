package com.quicknotes.app

import android.Manifest
import android.annotation.SuppressLint
import android.app.ActivityManager
import android.app.AlertDialog
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.print.PdfWriter
import android.print.PrintAttributes
import android.print.PrintManager
import android.provider.MediaStore
import android.provider.Settings
import android.view.HapticFeedbackConstants
import android.view.View
import android.webkit.PermissionRequest
import android.webkit.RenderProcessGoneDetail
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts.RequestMultiplePermissions
import androidx.activity.result.contract.ActivityResultContracts.StartActivityForResult
import androidx.annotation.RequiresApi
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.FileProvider
import androidx.core.content.edit
import androidx.core.graphics.Insets
import androidx.core.net.toUri
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.WebViewAssetLoader
import com.quicknotes.app.notes.Downloads
import com.quicknotes.app.reminders.ClassTime
import com.quicknotes.app.reminders.ReminderReceiver
import com.quicknotes.app.speech.PhoneListener
import com.quicknotes.app.speech.SpeechEvents
import com.quicknotes.app.speech.SpeechStop
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.io.File

/** Shows the pages, which live in `assets/web`, and lends them the phone. */
class MainActivity : ComponentActivity(), PhoneBridge.Screen {
    private val app get() = application as QuickNotesApp
    private val listener by lazy { PhoneListener(app) }
    private lateinit var web: WebView
    private var request = ""
    private var insets = Insets.NONE
    private var keyboard = false

    private var afterPermission: ((Boolean) -> Unit)? = null
    private val askPermission = registerForActivityResult(RequestMultiplePermissions()) { given ->
        afterPermission?.invoke(given.isNotEmpty() && given.values.all { it })
        afterPermission = null
    }

    private var pictureFor: ValueCallback<Array<Uri>>? = null
    private val pickPicture = registerForActivityResult(StartActivityForResult()) { result ->
        pictureFor?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result.resultCode, result.data))
        pictureFor = null
    }

    private var photo: File? = null
    private val takePicture = registerForActivityResult(StartActivityForResult()) { result ->
        val taken = photo?.takeIf { result.resultCode == RESULT_OK && it.length() > 0 }
        pictureFor?.onReceiveValue(taken?.let { arrayOf(shared(it)) })
        pictureFor = null
    }

    private fun shared(file: File): Uri = FileProvider.getUriForFile(this, "$packageName.photos", file)

    /** Opens the phone's own camera app, which hands back a full-size photo. */
    private fun openCamera() = withPermissions(Manifest.permission.CAMERA) { allowed ->
        val file = File(cacheDir, "photos").apply { mkdirs() }.let { folder ->
            folder.listFiles()?.forEach(File::delete)
            File(folder, "photo-${System.currentTimeMillis()}.jpg")
        }
        photo = file
        val camera = Intent(MediaStore.ACTION_IMAGE_CAPTURE)
            .putExtra(MediaStore.EXTRA_OUTPUT, shared(file))
            .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_READ_URI_PERMISSION)
        try {
            if (allowed) return@withPermissions takePicture.launch(camera)
        } catch (_: ActivityNotFoundException) {
            // No camera app on this device.
        }
        pictureFor?.onReceiveValue(null)
        pictureFor = null
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) window.isNavigationBarContrastEnforced = false
        if (savedInstanceState == null) note(intent)
        show()
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() = web.evaluateJavascript("window.fromPhone?.back()") { handled ->
                if (handled != "true") moveTaskToBack(true)
            }
        })
        app.pages.onDueChanged = { id, at -> runOnUiThread { tell("due", id, at) } }
        app.pages.onReminderSet = { runOnUiThread(::prepareReminders) }
        // Class times from an earlier version had no reminders, so nobody has been asked yet.
        if (savedInstanceState == null) app.scope.launch { if (app.pages.expectsReminders()) runOnUiThread(::prepareReminders) }
    }

    @SuppressLint("SetJavaScriptEnabled") // Only the app's own files are ever loaded.
    private fun show() {
        web = WebView(this)
        val version = Regex("Chrome/(\\d+)").find(web.settings.userAgentString)?.groupValues?.get(1)?.toInt() ?: 0
        if (version < OLDEST_BROWSER) offerNewerBrowser()

        if (applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0) WebView.setWebContentsDebuggingEnabled(true)
        web.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = false
            mediaPlaybackRequiresUserGesture = false
            textZoom = 100 // The page has its own text size, which starts from the phone's.
            setSupportZoom(false)
        }
        web.overScrollMode = View.OVER_SCROLL_NEVER
        web.setBackgroundColor(getColor(R.color.paper))
        web.webViewClient = Pages()
        web.webChromeClient = Chrome()
        web.addJavascriptInterface(PhoneBridge(app.pages, listener, this), "Phone")

        ViewCompat.setOnApplyWindowInsetsListener(web) { view, all ->
            insets = all.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            val keys = all.getInsets(WindowInsetsCompat.Type.ime()).bottom
            keyboard = keys > 0
            (view.parent as View).setPadding(insets.left, 0, insets.right, keys)
            giveRoom()
            WindowInsetsCompat.CONSUMED
        }
        setContentView(web)
        web.loadUrl("$HOME/assets/web/index.html")
    }

    private fun giveRoom() {
        val dp = resources.displayMetrics.density
        tell("room", insets.top / dp, if (keyboard) 0f else insets.bottom / dp, keyboard)
    }

    /** Calls one of the functions in `fromPhone`. */
    private fun tell(name: String, vararg values: Any) {
        val list = values.joinToString(",") { if (it is String) JSONObject.quote(it) else it.toString() }
        web.evaluateJavascript("window.fromPhone?.$name($list)", null)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        note(intent)
        tell("go")
    }

    private fun note(intent: Intent) {
        when (intent.action) {
            OPEN -> request = "open:" + intent.data?.schemeSpecificPart.orEmpty()
            BOOK -> request = "book:" + intent.data?.schemeSpecificPart.orEmpty()
            CLASS -> {
                val book = intent.data?.schemeSpecificPart.orEmpty()
                request = "class:$book"
                app.alarms.dismiss(ClassTime.alarmFor(book)) // A button on a notification leaves it showing.
            }
            SPEAK -> request = "speak"
            REMIND -> request = "remind"
        }
    }

    override fun onPause() {
        tell("flush")
        super.onPause()
    }

    override fun onStop() {
        super.onStop()
        if (!isChangingConfigurations) stopListening()
    }

    override fun onDestroy() {
        app.pages.onDueChanged = null
        app.pages.onReminderSet = null
        listener.stop()
        web.destroy()
        super.onDestroy()
    }

    // What the pages ask for

    override val textSize: Float get() = resources.configuration.fontScale

    @Synchronized override fun takeRequest(): String = request.also { request = "" }

    override fun startListening(language: String) = runOnUiThread {
        withPermissions(Manifest.permission.RECORD_AUDIO) { allowed ->
            if (allowed) listener.start(language, Hearing()) else tell("heard", "stop", "denied")
        }
    }

    override fun buzz() = runOnUiThread { web.performHapticFeedback(HapticFeedbackConstants.LONG_PRESS) }

    private var pdf: Uri? = null

    override fun savePdf(name: String) = runOnUiThread {
        val paper = PrintAttributes.Builder()
            .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
            .setResolution(PrintAttributes.Resolution("pdf", "pdf", 300, 300))
            .setMinMargins(PrintAttributes.Margins.NO_MARGINS)
            .build()
        val pages = web.createPrintDocumentAdapter(name)
        // Before Android 10 an app needs an extra permission for Downloads, so the phone's own print window saves it.
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return@runOnUiThread printPdf(name, paper)
        val file = File(cacheDir, "note.pdf")
        try {
            PdfWriter.write(pages, paper, file) { made ->
                if (!made) return@write printPdf(name, paper)
                Thread {
                    val saved = Downloads.savePdf(this, file, name)
                    file.delete()
                    runOnUiThread {
                        pdf = saved
                        tell("pdf", if (saved != null) "saved" else "failed")
                    }
                }.start()
            }
        } catch (_: LinkageError) {
            printPdf(name, paper) // This phone does not let an app make the file itself.
        }
    }

    /** The phone's print window, where "Save as PDF" is one of the printers. */
    private fun printPdf(name: String, paper: PrintAttributes) {
        val job = getSystemService(PrintManager::class.java).print(name, web.createPrintDocumentAdapter(name), paper)
        // The page keeps the sheets ready until this window is finished with them.
        val check = object : Runnable {
            override fun run() {
                if (job.isCompleted || job.isCancelled || job.isFailed) tell("pdf", "printed") else web.postDelayed(this, 1000)
            }
        }
        web.postDelayed(check, 1000)
    }

    override fun openPdf(share: Boolean) = runOnUiThread {
        val file = pdf ?: return@runOnUiThread
        val intent = if (share) {
            Intent.createChooser(Intent(Intent.ACTION_SEND).setType("application/pdf").putExtra(Intent.EXTRA_STREAM, file)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION).also { it.clipData = ClipData.newRawUri(null, file) }, null)
        } else {
            Intent(Intent.ACTION_VIEW).setDataAndType(file, "application/pdf").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        try {
            startActivity(intent)
        } catch (_: ActivityNotFoundException) {
            Toast.makeText(this, R.string.no_pdf_app, Toast.LENGTH_LONG).show()
        }
    }

    override fun openSettings() = runOnUiThread {
        startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, "package:$packageName".toUri()))
    }

    override fun reminders(): String {
        val shown = NotificationManagerCompat.from(this)
        ReminderReceiver.makeChannels(this)
        val silenced = shown.notificationChannelsCompat.any { it.importance == NotificationManagerCompat.IMPORTANCE_NONE }
        val asleep = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P &&
            getSystemService(ActivityManager::class.java).isBackgroundRestricted
        return when {
            !shown.areNotificationsEnabled() || silenced -> "off"
            asleep -> "asleep"
            !app.alarms.canBeExact -> "late"
            else -> ""
        }
    }

    override fun fixReminders() = runOnUiThread {
        when (reminders()) {
            "off" -> {
                val ask = Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && !allowed(Manifest.permission.POST_NOTIFICATIONS)
                val settings = Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName)
                // After two refusals Android no longer asks, so the settings are the only way.
                if (ask && shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS)) {
                    withPermissions(Manifest.permission.POST_NOTIFICATIONS) { tell("reminders") }
                } else {
                    startActivity(settings)
                }
            }
            "asleep" -> openSettings()
            "late" -> if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) openAlarmSettings()
        }
    }

    override fun tryReminder() = app.alarms.set(ReminderReceiver.TRY, System.currentTimeMillis() + 10_000)

    @RequiresApi(Build.VERSION_CODES.S)
    private fun openAlarmSettings() =
        startActivity(Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, "package:$packageName".toUri()))

    override fun stopListening() = runOnUiThread { listener.stop() }

    private inner class Hearing : SpeechEvents {
        override fun onReady() = tell("heard", "start", "")
        override fun onHearing(words: String) = tell("heard", "partial", words)
        override fun onHeard(words: String) = tell("heard", "final", words)
        override fun onLevel(level: Float) = Unit
        override fun onStopped(why: SpeechStop) = tell(
            "heard", "stop",
            when (why) {
                SpeechStop.SILENCE -> ""
                SpeechStop.OFFLINE -> "offline"
                SpeechStop.NOT_ALLOWED -> "denied"
                SpeechStop.LANGUAGE -> "language"
                SpeechStop.FAILED -> "failed"
            },
        )
    }

    override fun darkTop(dark: Boolean) = runOnUiThread {
        WindowCompat.getInsetsController(window, web).apply {
            isAppearanceLightStatusBars = !dark
            isAppearanceLightNavigationBars = !dark
        }
    }

    /** The first time something is due to come back, asks for what reminders need. */
    private fun prepareReminders() {
        val settings = getSharedPreferences("settings", MODE_PRIVATE)
        val mayAsk = Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            !allowed(Manifest.permission.POST_NOTIFICATIONS) && !settings.getBoolean(ASKED_NOTIFICATIONS, false)
        if (mayAsk) {
            if (afterPermission != null) return
            settings.edit { putBoolean(ASKED_NOTIFICATIONS, true) }
            withPermissions(Manifest.permission.POST_NOTIFICATIONS) { if (it) offerExactTimes() }
        } else {
            offerExactTimes()
        }
    }

    private fun offerExactTimes() {
        val settings = getSharedPreferences("settings", MODE_PRIVATE)
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || app.alarms.canBeExact || settings.getBoolean(OFFERED_EXACT, false)) return
        settings.edit { putBoolean(OFFERED_EXACT, true) }
        AlertDialog.Builder(this)
            .setMessage(R.string.late_reminders)
            .setPositiveButton(R.string.make_exact) { _, _ -> openAlarmSettings() }
            .setNegativeButton(R.string.not_now, null)
            .show()
    }

    private fun offerNewerBrowser() {
        AlertDialog.Builder(this)
            .setMessage(R.string.old_browser)
            .setPositiveButton(R.string.update) { _, _ ->
                try {
                    startActivity(Intent(Intent.ACTION_VIEW, "market://details?id=com.google.android.webview".toUri()))
                } catch (_: ActivityNotFoundException) {
                    // No Play Store on this phone. The message already says what to update.
                }
            }
            .setNegativeButton(R.string.not_now, null)
            .show()
    }

    private fun allowed(permission: String) = checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED

    private fun withPermissions(vararg needed: String, then: (Boolean) -> Unit) {
        if (needed.all(::allowed)) return then(true)
        afterPermission?.invoke(false)
        afterPermission = then
        askPermission.launch(arrayOf(*needed))
    }

    /** Serves the app's own files and the person's pictures and recordings, and nothing from outside. */
    private inner class Pages : WebViewClient() {
        private val files = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this@MainActivity))
            .addPathHandler("/media/", WebViewAssetLoader.InternalStoragePathHandler(this@MainActivity, app.pages.media))
            .build()

        override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
            files.shouldInterceptRequest(request.url)

        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest) =
            !request.url.toString().startsWith(HOME)

        override fun onPageFinished(view: WebView, url: String) = giveRoom()

        // Android can close the page to free memory. Everything is saved, so start it again.
        override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
            listener.stop()
            view.destroy()
            show()
            return true
        }
    }

    private inner class Chrome : WebChromeClient() {
        override fun onPermissionRequest(ask: PermissionRequest) {
            val needed = ask.resources.mapNotNull {
                when (it) {
                    PermissionRequest.RESOURCE_AUDIO_CAPTURE -> Manifest.permission.RECORD_AUDIO
                    PermissionRequest.RESOURCE_VIDEO_CAPTURE -> Manifest.permission.CAMERA
                    else -> null
                }
            }
            if (needed.size != ask.resources.size || !ask.origin.toString().startsWith(HOME)) return ask.deny()
            withPermissions(*needed.toTypedArray()) { if (it) ask.grant(ask.resources) else ask.deny() }
        }

        override fun onShowFileChooser(view: WebView, then: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean {
            pictureFor?.onReceiveValue(null)
            pictureFor = then
            if (params.isCaptureEnabled) {
                openCamera()
                return true
            }
            return try {
                pickPicture.launch(params.createIntent())
                true
            } catch (_: ActivityNotFoundException) {
                pictureFor = null
                false
            }
        }
    }

    companion object {
        const val OPEN = "com.quicknotes.app.OPEN"
        const val BOOK = "com.quicknotes.app.BOOK"
        const val CLASS = "com.quicknotes.app.CLASS"
        const val SPEAK = "com.quicknotes.app.SPEAK"
        const val REMIND = "com.quicknotes.app.REMIND"
        private const val HOME = "https://${WebViewAssetLoader.DEFAULT_DOMAIN}"
        private const val OLDEST_BROWSER = 123
        private const val ASKED_NOTIFICATIONS = "asked_notifications"
        private const val OFFERED_EXACT = "offered_exact"
    }
}
