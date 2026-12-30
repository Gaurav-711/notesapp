package com.quicknotes.app

import android.webkit.JavascriptInterface
import com.quicknotes.app.notes.PageStore
import com.quicknotes.app.speech.Listener

/**
 * What the pages can ask of the phone. `phone.js` is the other half. The browser calls these on a thread of its own,
 * so reading and writing can happen here, and anything that touches the screen goes through [Screen].
 */
class PhoneBridge(private val pages: PageStore, private val listener: Listener, private val screen: Screen) {

    interface Screen {
        val textSize: Float
        fun startListening(language: String)
        fun stopListening()
        fun darkTop(dark: Boolean)
        fun buzz()
        fun openSettings()
        fun reminders(): String
        fun fixReminders()
        fun tryReminder()
        fun savePdf(name: String)
        fun openPdf(share: Boolean)
        fun takeRequest(): String
    }

    @JavascriptInterface fun load(): String = pages.load()

    @JavascriptInterface fun save(changes: String): Boolean = pages.save(changes)

    @JavascriptInterface fun keepFile(id: String, data: String): String? = pages.keepFile(id, data)
    @JavascriptInterface fun dropFile(name: String) = pages.dropFile(name)

    @JavascriptInterface fun canListen(): Boolean = listener.available
    @JavascriptInterface fun listen(language: String) = screen.startListening(language)
    @JavascriptInterface fun stopListening() = screen.stopListening()

    @JavascriptInterface fun textSize(): Float = screen.textSize
    @JavascriptInterface fun darkTop(dark: Boolean) = screen.darkTop(dark)

    /** A small tap in the hand, when something on the page is picked up. */
    @JavascriptInterface fun buzz() = screen.buzz()

    @JavascriptInterface fun openSettings() = screen.openSettings()

    /** What keeps reminders from showing on time: "off", "asleep", "late", or nothing. */
    @JavascriptInterface fun reminders(): String = screen.reminders()
    @JavascriptInterface fun fixReminders() = screen.fixReminders()

    /** Sends a reminder in ten seconds, so the person can close the app and see that it comes. */
    @JavascriptInterface fun tryReminder() = screen.tryReminder()

    /** Makes a PDF of the sheets the page has laid out for printing. The page hears back through `fromPhone.pdf`. */
    @JavascriptInterface fun savePdf(name: String) = screen.savePdf(name)
    @JavascriptInterface fun openPdf(share: Boolean) = screen.openPdf(share)

    /** What the app was opened for: "speak", "remind", "open:<note>", "book:<notebook>", "class:<notebook>", or nothing. */
    @JavascriptInterface fun wanted(): String = screen.takeRequest()
}
