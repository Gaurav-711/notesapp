package com.quicknotes.app

import android.Manifest
import android.app.AlarmManager
import android.app.NotificationManager
import android.content.Intent
import android.os.Looper
import androidx.core.net.toUri
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.quicknotes.app.reminders.ReminderReceiver
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Shadows.shadowOf
import java.time.LocalDateTime

@RunWith(AndroidJUnit4::class)
class ReminderReceiverTest {
    private val app = ApplicationProvider.getApplicationContext<QuickNotesApp>()
    private val shown get() = shadowOf(app.getSystemService(NotificationManager::class.java)).allNotifications
    private val hourAgo = System.currentTimeMillis() - 3_600_000

    private fun waitUntil(what: String, check: () -> Boolean) {
        repeat(100) {
            shadowOf(Looper.getMainLooper()).idle()
            if (check()) return
            Thread.sleep(20)
        }
        throw AssertionError("Timed out waiting for: $what")
    }

    private fun send(id: String, action: String) {
        app.sendBroadcast(Intent(app, ReminderReceiver::class.java).setAction(action).setData("quicknotes:$id".toUri()))
    }

    private fun keep(id: String, title: String) {
        val item = JSONObject().put("t", "text").put("text", title)
        val page = JSONObject().put("id", id).put("title", title).put("due", hourAgo).put("items", JSONArray().put(item))
        val put = JSONObject().put("page-$id", page.toString())
        assertTrue(app.pages.save(JSONObject().put("put", put).put("del", JSONArray()).toString()))
    }

    @Test fun `a due page is shown once, then Tomorrow sets it again`() {
        shadowOf(app).grantPermissions(Manifest.permission.POST_NOTIFICATIONS)
        keep("a", "Call the dentist")

        send("a", ReminderReceiver.DUE)
        waitUntil("the notification") { shown.size == 1 }
        val n = shown.single()
        assertEquals("Call the dentist", n.extras.getString("android.title"))
        assertEquals(listOf("Done", "In 1 hour", "Tomorrow"), n.actions.map { it.title.toString() })

        n.actions[2].actionIntent.send()
        waitUntil("the notification to go") { shown.isEmpty() }
        waitUntil("the new time") { app.pages.due("a")!!.dueAt > System.currentTimeMillis() }
    }

    @Test fun `Done keeps the page and drops the reminder`() {
        keep("b", "Milk")
        send("b", ReminderReceiver.DONE)
        waitUntil("the reminder to clear") { app.pages.due("b") == null }
        assertTrue(app.pages.load().contains("page-b"))
    }

    @Test fun `a class shows its name, time and room, with a button that starts notes`() {
        shadowOf(app).grantPermissions(Manifest.permission.POST_NOTIFICATIONS)
        val soon = LocalDateTime.now().plusMinutes(5).withSecond(0).withNano(0)
        val time = JSONObject().put("d", soon.dayOfWeek.value % 7).put("t", soon.toLocalTime().toString()).put("w", "Room 204")
        val book = JSONObject().put("id", "p").put("name", "Physics").put("cls", JSONArray().put(time))
        val put = JSONObject().put("books", JSONArray().put(book).toString())
        app.pages.save(JSONObject().put("put", put).put("del", JSONArray()).toString())

        send("class:p", ReminderReceiver.DUE)
        waitUntil("the notification") { shown.size == 1 }
        val n = shown.single()
        assertTrue(n.extras.getString("android.title")!!.startsWith("Physics at "))
        assertEquals("Room 204", n.extras.getString("android.text"))
        assertEquals("Start notes", n.actions.single().title.toString())
        send("class:p", ReminderReceiver.DUE)
        Thread.sleep(200)
        assertEquals(1, shown.size)
    }

    @Test fun `the test reminder shows`() {
        shadowOf(app).grantPermissions(Manifest.permission.POST_NOTIFICATIONS)
        send(ReminderReceiver.TRY, ReminderReceiver.DUE)
        waitUntil("the notification") { shown.any { it.extras.getString("android.title") == "Reminders work" } }
    }

    @Test fun `alarms are real alarms that go to the receiver without the app being open`() {
        val due = System.currentTimeMillis() + 60_000
        app.alarms.set("a", due)
        val alarm = shadowOf(app.getSystemService(AlarmManager::class.java)).scheduledAlarms.single { it.triggerAtMs == due }
        assertEquals(AlarmManager.RTC_WAKEUP, alarm.type)
        assertTrue(alarm.isAllowWhileIdle)
        val sent = shadowOf(alarm.operation)
        assertTrue(sent.isBroadcastIntent)
        assertEquals(ReminderReceiver::class.java.name, sent.savedIntent.component!!.className)
    }
}
