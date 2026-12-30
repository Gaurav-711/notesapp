package com.quicknotes.app

import android.content.Context
import android.util.Base64
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.quicknotes.app.notes.DueSource
import com.quicknotes.app.notes.Note
import com.quicknotes.app.notes.NoteDatabase
import com.quicknotes.app.notes.PageStore
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import org.junit.runner.RunWith
import java.io.File

@RunWith(AndroidJUnit4::class)
class PageStoreTest {
    @get:Rule val folder = TemporaryFolder()
    private val context = ApplicationProvider.getApplicationContext<Context>()
    private val alarms = FakeAlarms()
    private var old = emptyList<Note>()
    private var now = NOW

    private fun open() = PageStore(folder.root, alarms, context.getSharedPreferences("test", 0), { now }) { old }
    private fun PageStore.notes() = JSONObject(load()).getJSONObject("notes")
    private fun PageStore.names() = notes().keys().asSequence().toSet()
    private fun page(id: String, due: Long = 0, text: String = "Milk") = JSONObject().put("id", id).put("title", "Shopping")
        .put("due", due).put("items", JSONArray().put(JSONObject().put("t", "text").put("text", text))).toString()
    private fun PageStore.put(vararg notes: Pair<String, String>) =
        save(JSONObject().put("put", JSONObject(notes.toMap())).put("del", JSONArray()).toString())
    private fun PageStore.del(name: String) =
        save(JSONObject().put("put", JSONObject()).put("del", JSONArray(listOf(name))).toString())

    @Test fun `notes come back exactly after a restart`() {
        val text = page("a", text = "हिन्दी, 😀\n\"quotes\"")
        assertTrue(open().put("page-a" to text, "books" to "[1]"))
        assertEquals(text, open().notes().getString("page-a"))
        open().del("page-a")
        assertEquals(setOf("books"), open().names())
    }

    @Test fun `a page bigger than a database row is kept`() {
        val big = page("a", text = "ink ".repeat(1_000_000))
        open().put("page-a" to big)
        assertEquals(big, open().notes().getString("page-a"))
    }

    @Test fun `alarms follow the pages`() {
        val store = open()
        var asked = 0
        store.onReminderSet = { asked++ }
        store.put("page-a" to page("a", at(24, 17)))
        assertEquals(mapOf("a" to at(24, 17)), alarms.set)
        store.put("page-a" to page("a", at(24, 17), "Milk and eggs"))
        assertEquals(1, asked)
        store.put("page-a" to page("a", at(25, 9)))
        assertEquals(mapOf("a" to at(25, 9)), alarms.set)
        store.del("page-a")
        assertTrue(alarms.set.isEmpty())
    }

    @Test fun `a page is announced once for each time`() {
        val store = open()
        store.put("page-a" to page("a", at(24, 17)))
        assertFalse("not yet", store.announce(store.due("a")!!))
        now = at(24, 17)
        assertTrue(store.announce(store.due("a")!!))
        assertFalse("already shown", open().announce(store.due("a")!!))
        alarms.set.clear()
        open().restoreAlarms()
        assertTrue("no second alarm after a restart", alarms.set.isEmpty())
        store.setDue("a", at(25, 9))
        now = at(25, 9)
        assertTrue(store.announce(store.due("a")!!))
    }

    @Test fun `the open app hears about changes from a notification`() {
        val store = open()
        var heard: Pair<String, Long>? = null
        store.onDueChanged = { id, at -> heard = id to at }
        store.put("page-a" to page("a", at(24, 17)))
        store.setDue("a", 0)
        assertEquals("a" to 0L, heard)
        assertNull(store.due("a"))
    }

    @Test fun `a reminder shows the words of a table`() {
        val store = open()
        val rows = JSONArray().put(JSONArray().put("Array").put("O(1)")).put(JSONArray().put("").put("")).put(JSONArray().put("List").put(""))
        val page = JSONObject(page("a", at(24, 17))).apply { getJSONArray("items").put(JSONObject().put("t", "tab").put("rows", rows)) }
        store.put("page-a" to page.toString())
        assertEquals("Milk\nArray, O(1)\nList", store.due("a")!!.text)
    }

    @Test fun `pictures become files`() {
        val bytes = ByteArray(5000) { it.toByte() }
        val name = open().keepFile("a1", "data:image/png;base64," + Base64.encodeToString(bytes, Base64.NO_WRAP))!!
        assertEquals("a1.png", name)
        assertArrayEquals(bytes, File(folder.root, "media/$name").readBytes())
        assertEquals("s1.webm", open().keepFile("s1", "data:audio/webm;codecs=opus;base64,AAAA"))
        open().dropFile(name)
        assertFalse(File(folder.root, "media/$name").exists())
    }

    @Test fun `names cannot reach other folders`() {
        assertThrows(IllegalArgumentException::class.java) { open().put("../x" to "1") }
        assertThrows(IllegalArgumentException::class.java) { open().keepFile("../x", "data:image/png;base64,AAAA") }
        assertThrows(IllegalArgumentException::class.java) { open().dropFile("../notes/books.json") }
    }

    @Test fun `notes from version 0_1 become pages, once`() {
        val dentist = Note("d", "Call the dentist, remind me Thursday at 5", at(20, 9), at(21, 9), at(24, 17), DueSource.TEXT)
        val shown = Note("s", "Pay rent", at(1, 9), dueAt = at(22, 9), announced = true)
        old = listOf(dentist, shown, Note("x", "Gone", at(1, 9), deletedAt = at(2, 9)))
        val store = open()
        assertEquals(setOf("page-d", "page-s"), store.names())
        val page = JSONObject(store.notes().getString("page-d"))
        assertEquals("Call the dentist", page.getString("title"))
        assertEquals("Call the dentist, remind me Thursday at 5", page.getJSONArray("items").getJSONObject(0).getString("text"))
        assertEquals(at(20, 9), page.getLong("made"))
        store.restoreAlarms()
        assertEquals("a reminder already shown stays quiet", mapOf("d" to at(24, 17)), alarms.set)

        store.del("page-d")
        assertEquals("deleting it sticks", setOf("page-s"), open().names())
    }

    @Test fun `the old database can be read`() {
        context.openOrCreateDatabase(NoteDatabase.NAME, 0, null).use {
            it.version = 1
            it.execSQL("CREATE TABLE notes (id TEXT PRIMARY KEY NOT NULL, text TEXT NOT NULL, created_at INTEGER NOT NULL, edited_at INTEGER NOT NULL, due_at INTEGER, due_source TEXT NOT NULL, due_phrase TEXT NOT NULL, announced INTEGER NOT NULL, deleted_at INTEGER)")
            it.execSQL("INSERT INTO notes VALUES ('d', 'Milk', 5, 6, NULL, 'NONE', '', 0, NULL)")
        }
        assertEquals(listOf(Note("d", "Milk", 5, 6)), NoteDatabase(context).use { it.all() })
    }

    private fun book(id: String, vararg classes: Pair<Int, String>, remind: Int? = null) = JSONObject().put("id", id).put("name", "Physics")
        .put("cls", JSONArray(classes.map { (d, t) -> JSONObject().put("d", d).put("t", t).put("w", "Room 204") }))
        .apply { if (remind != null) put("remind", remind) }
    private fun books(vararg list: JSONObject) = "books" to JSONArray(list.toList()).toString()

    @Test fun `a class rings ten minutes before, then again a week later`() {
        val store = open()
        var asked = 0
        store.onReminderSet = { asked++ }
        // Now is Wednesday the 23rd, 1:50 pm. The class is on Friday at ten.
        store.put(books(book("p", 5 to "10:00")))
        assertEquals(mapOf("class:p" to at(25, 9, 50)), alarms.set)
        assertEquals(1, asked)
        assertTrue(store.expectsReminders())
        assertNull(store.announceClass("p"))

        now = at(25, 9, 50)
        alarms.set.clear()
        val one = store.announceClass("p")!!
        assertEquals(at(25, 10), one.startsAt)
        assertEquals("Room 204", one.room)
        assertEquals(at(1, 9, 50, month = 1) + 365L * 86_400_000, alarms.set["class:p"])
        assertNull(store.announceClass("p"))
    }

    @Test fun `each notebook has its own next class, and its own time before it`() {
        open().put(books(book("p", 3 to "14:00", 4 to "09:00", remind = 5), book("q", 3 to "18:00", remind = 60), book("r", 3 to "18:00", remind = -1)))
        assertEquals(mapOf("class:p" to at(23, 13, 55), "class:q" to at(23, 17)), alarms.set)
    }

    @Test fun `removing a class or its notebook takes the alarm away`() {
        val store = open()
        store.put(books(book("p", 5 to "10:00"), book("q", 5 to "10:00")))
        store.put(books(book("q")))
        assertTrue(alarms.set.isEmpty())
        assertFalse(store.expectsReminders())
    }

    @Test fun `a phone that was off still tells about a class that just began`() {
        open().put(books(book("p", 5 to "10:00")))
        now = at(25, 10, 10)
        alarms.set.clear()
        val store = open()
        store.restoreAlarms()
        assertEquals(at(25, 9, 50), alarms.set["class:p"])
        assertEquals(at(25, 10), store.announceClass("p")!!.startsAt)
    }

    @Test fun `a class that is long over does not ring late`() {
        open().put(books(book("p", 5 to "10:00")))
        now = at(25, 12)
        assertNull(open().announceClass("p"))
        assertEquals(at(1, 9, 50, month = 1) + 365L * 86_400_000, alarms.set["class:p"])
    }

    @Test fun `a class added while it is on stays quiet`() {
        val store = open()
        store.put(books(book("p", 3 to "13:45")))
        assertNull(store.announceClass("p"))
        assertEquals(at(30, 13, 35), alarms.set["class:p"])
    }

    @Test fun `saving a notebook without changing its classes leaves the alarms alone`() {
        val store = open()
        store.put(books(book("p", 5 to "10:00")))
        alarms.set.clear()
        store.put(books(book("p", 5 to "10:00").put("art", "x")))
        assertTrue(alarms.set.isEmpty())
    }
}
