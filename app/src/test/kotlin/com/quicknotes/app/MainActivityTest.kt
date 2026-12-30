package com.quicknotes.app

import android.content.Intent
import android.os.Looper
import android.view.ViewGroup
import android.webkit.WebView
import androidx.core.net.toUri
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.Shadows.shadowOf

@RunWith(AndroidJUnit4::class)
class MainActivityTest {
    private val app = ApplicationProvider.getApplicationContext<QuickNotesApp>()
    private fun MainActivity.web() = findViewById<ViewGroup>(android.R.id.content).getChildAt(0) as WebView

    @Test fun `opens the pages and lends them the phone`() {
        val activity = Robolectric.buildActivity(MainActivity::class.java).setup().get()
        val web = shadowOf(activity.web())
        assertEquals("https://appassets.androidplatform.net/assets/web/index.html", web.lastLoadedUrl)
        assertNotNull(web.getJavascriptInterface("Phone"))
        assertTrue(activity.web().settings.domStorageEnabled)
    }

    @Test fun `a notification says which page to open, once`() {
        val intent = Intent(app, MainActivity::class.java).setAction(MainActivity.OPEN).setData("quicknotes:a1".toUri())
        val activity = Robolectric.buildActivity(MainActivity::class.java, intent).setup().get()
        assertEquals("open:a1", activity.takeRequest())
        assertEquals("", activity.takeRequest())
    }

    @Test fun `the button on a class opens new notes for it`() {
        val intent = Intent(app, MainActivity::class.java).setAction(MainActivity.CLASS).setData("quicknotes:p".toUri())
        assertEquals("class:p", Robolectric.buildActivity(MainActivity::class.java, intent).setup().get().takeRequest())
    }

    @Test fun `survives being paused, stopped and closed`() {
        Robolectric.buildActivity(MainActivity::class.java).setup().pause().stop().restart().start().resume().pause().stop().destroy()
        shadowOf(Looper.getMainLooper()).idle()
    }

    @Test fun `every file the first page asks for is in the app`() {
        val page = app.assets.open("web/index.html").bufferedReader().readText()
        val asked = Regex("(?:src|href)=\"([^\"]+)\"").findAll(page).map { it.groupValues[1] }.toList()
        assertTrue(asked.contains("phone.js"))
        asked.forEach { app.assets.open("web/$it").close() }
        val letters = app.assets.open("web/fonts.css").bufferedReader().readText()
        Regex("url\\(([^)]+)\\)").findAll(letters).forEach { app.assets.open("web/" + it.groupValues[1]).close() }
    }
}
