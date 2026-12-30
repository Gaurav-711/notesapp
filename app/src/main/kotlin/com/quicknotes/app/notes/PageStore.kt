package com.quicknotes.app.notes

import android.content.SharedPreferences
import android.util.AtomicFile
import android.util.Base64
import androidx.core.content.edit
import com.quicknotes.app.reminders.Alarms
import com.quicknotes.app.reminders.ClassTime
import com.quicknotes.app.reminders.classesAround
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject
import java.io.File
import java.io.IOException

/** What a reminder needs to know about a page. */
data class DuePage(val id: String, val title: String, val text: String, val dueAt: Long)

/**
 * Everything the person has made, as small files that are replaced whole, so a crash or an empty battery never
 * leaves half a page behind. Alarms always follow the pages, so nothing else has to set or cancel one.
 *
 * Every call blocks, so none of them belong on the main thread.
 */
class PageStore(
    root: File,
    private val alarms: Alarms,
    /** The time each page was last announced for, by page id. */
    private val announced: SharedPreferences,
    private val clock: () -> Long = System::currentTimeMillis,
    private val oldNotes: () -> List<Note>,
) {
    private val notes = File(root, "notes")
    val media = File(root, "media")

    /** Told when something other than the open app moves a reminder. */
    @Volatile var onDueChanged: ((id: String, at: Long) -> Unit)? = null

    /** Told when the person sets a reminder for later. */
    @Volatile var onReminderSet: (() -> Unit)? = null

    init {
        media.mkdirs()
        if (!notes.exists()) bringOldNotes()
    }

    /** All notes by name, and the names of the pictures and recordings. */
    @Synchronized fun load(): String {
        val all = JSONObject()
        for (file in notes.listFiles().orEmpty()) {
            val name = file.name.removeSuffix(".bak").removeSuffix(".new")
            if (!name.endsWith(JSON)) continue
            read(name.removeSuffix(JSON))?.let { all.put(name.removeSuffix(JSON), it) }
        }
        return JSONObject()
            .put("notes", all)
            .put("files", JSONArray(media.list().orEmpty().toList()))
            .toString()
    }

    /** Writes and removes notes: {"put": {name: text}, "del": [name]}. False if the phone would not take it. */
    @Synchronized fun save(changes: String): Boolean = try {
        val parts = JSONObject(changes)
        val put = parts.getJSONObject("put")
        for (name in put.keys()) replace(name, put.getString(name))
        val del = parts.getJSONArray("del")
        for (k in 0 until del.length()) replace(del.getString(k), null)
        true
    } catch (_: IOException) {
        false
    }

    /** Keeps a picture or recording given as a data: address. Returns its file name, or null if it did not fit. */
    @Synchronized fun keepFile(id: String, data: String): String? {
        require(ID.matches(id)) { "Not a file id" }
        val type = data.substringAfter("data:").substringBefore(",").substringBefore(";")
        val name = "$id." + when (type) {
            "image/png" -> "png"
            "audio/webm", "video/webm" -> "webm"
            "audio/mp4" -> "m4a"
            else -> "jpg"
        }
        return try {
            AtomicFile(File(media, name)).put(Base64.decode(data.substringAfter(","), Base64.DEFAULT))
            name
        } catch (_: IOException) {
            null
        }
    }

    @Synchronized fun dropFile(name: String) {
        require(FILE.matches(name)) { "Not a file name" }
        File(media, name).delete()
    }

    @Synchronized fun due(id: String): DuePage? = read(PAGE + id)?.let(::readDue)

    /** Moves a reminder from outside the open app. Zero means never. */
    @Synchronized fun setDue(id: String, at: Long) {
        val page = read(PAGE + id)?.let(::parse) ?: return
        replace(PAGE + id, page.put("due", at).toString())
        onDueChanged?.invoke(id, at)
    }

    /** True once for each time a page comes back. */
    @Synchronized fun announce(page: DuePage): Boolean {
        if (page.dueAt > clock() || announced.getLong(page.id, 0) == page.dueAt) return false
        announced.edit(commit = true) { putLong(page.id, page.dueAt) }
        return true
    }

    /** Sets every alarm again. The phone forgets them when it restarts. */
    @Synchronized fun restoreAlarms() {
        duePages().filter { announced.getLong(it.id, 0) != it.dueAt }.forEach { alarms.set(it.id, it.dueAt) }
        setClassAlarms()
    }

    /** True when something is still to come, so the phone has to let reminders through. */
    @Synchronized fun expectsReminders(): Boolean = classes().isNotEmpty() || duePages().any { it.dueAt > clock() }

    /** The class of a notebook that the person should hear about now. Each is returned once. */
    @Synchronized fun announceClass(book: String): ClassTime? {
        val now = classes().lastOrNull { it.book == book && isRinging(it) }
        if (now != null) announced.edit(commit = true) { putLong(now.alarm, now.startsAt) }
        setClassAlarms()
        return now
    }

    private fun classes(): List<ClassTime> = read(BOOKS)?.let { classesAround(it, clock().toLocal().toLocalDate()) }.orEmpty()

    /** Also true for a while after the start, for a phone that was off or late. */
    private fun isRinging(one: ClassTime) =
        one.ringAt <= clock() && clock() < one.startsAt + LATE && announced.getLong(one.alarm, 0) < one.startsAt

    /** One alarm for each notebook: its next class. The alarm after that is set when this one goes off. */
    private fun setClassAlarms() {
        val next = classes().filter { it.ringAt > clock() || isRinging(it) }.groupBy { it.alarm }.mapValues { it.value.first().ringAt }
        val before = announced.getStringSet(CLASS_ALARMS, null).orEmpty()
        (before - next.keys).forEach(alarms::cancel)
        next.forEach { (alarm, at) -> alarms.set(alarm, at) }
        if (before != next.keys) announced.edit { putStringSet(CLASS_ALARMS, next.keys.toSet()) }
    }

    /** A class that has already begun when its time is added does not ring any more. */
    private fun classesChanged(before: List<ClassTime>) {
        val now = classes()
        if (now == before) return
        announced.edit { now.filter { it !in before && it.startsAt <= clock() }.forEach { putLong(it.alarm, it.startsAt) } }
        setClassAlarms()
        if (now.any { it !in before }) onReminderSet?.invoke()
    }

    @Synchronized private fun duePages(): List<DuePage> = notes.listFiles().orEmpty()
        .map { it.name }
        .filter { it.startsWith(PAGE) && it.endsWith(JSON) }
        .mapNotNull { name -> read(name.removeSuffix(JSON))?.let(::readDue) }

    private fun replace(name: String, text: String?) {
        require(ID.matches(name)) { "Not a note name" }
        val id = name.removePrefix(PAGE).takeIf { name.startsWith(PAGE) }
        val before = id?.let { read(name)?.let(::readDue)?.dueAt }
        val classesBefore = if (name == BOOKS) classes() else null

        val file = AtomicFile(File(notes, name + JSON))
        if (text == null) file.delete() else file.put(text.toByteArray())

        classesBefore?.let(::classesChanged)
        if (id == null) return
        val due = text?.let(::readDue)?.dueAt
        if (due == before) return
        alarms.dismiss(id)
        if (due == null) {
            alarms.cancel(id)
            announced.edit { remove(id) }
        } else {
            alarms.set(id, due)
            if (due > clock()) onReminderSet?.invoke()
        }
    }

    private fun read(name: String): String? = try {
        AtomicFile(File(notes, name + JSON)).readFully().decodeToString()
    } catch (_: IOException) {
        null
    }

    private fun AtomicFile.put(bytes: ByteArray) {
        val out = startWrite()
        try {
            out.write(bytes)
            finishWrite(out)
        } catch (e: IOException) {
            failWrite(out)
            throw e
        }
    }

    private fun parse(text: String): JSONObject? = try { JSONObject(text) } catch (_: JSONException) { null }

    private fun readDue(text: String): DuePage? {
        val page = parse(text) ?: return null
        val at = page.optLong("due", 0).takeIf { it > 0 } ?: return null
        val items = page.optJSONArray("items") ?: JSONArray()
        val words = (0 until items.length()).mapNotNull { items.optJSONObject(it) }
            .mapNotNull { item ->
                when (item.optString("t")) {
                    "text" -> item.optString("text")
                    "tab" -> item.optJSONArray("rows")?.let(::cellWords)
                    else -> null
                }
            }
            .joinToString("\n")
        return DuePage(page.getString("id"), page.optString("title"), words.trim(), at)
    }

    /** The words of a table, one row on each line. */
    private fun cellWords(rows: JSONArray): String = (0 until rows.length())
        .mapNotNull { rows.optJSONArray(it) }
        .map { row -> (0 until row.length()).map { row.optString(it) }.filter { it.isNotBlank() }.joinToString(", ") }
        .filter { it.isNotEmpty() }
        .joinToString("\n")

    /** Turns each note from version 0.1 into a page. The folder appears last, so this runs again if it is cut short. */
    private fun bringOldNotes() {
        val fresh = File(notes.parentFile, "notes.new").apply { deleteRecursively(); mkdirs() }
        for (note in oldNotes().filter { it.deletedAt == null && it.text.isNotBlank() }) {
            File(fresh, PAGE + note.id + JSON).writeText(note.toPage(clock()).toString())
            if (note.announced && note.dueAt != null) announced.edit { putLong(note.id, note.dueAt) }
        }
        check(fresh.renameTo(notes)) { "Could not make a place for notes" }
    }

    private companion object {
        const val PAGE = "page-"
        const val BOOKS = "books"
        const val CLASS_ALARMS = "class alarms"
        const val LATE = 30 * 60_000L
        const val JSON = ".json"
        val ID = Regex("[A-Za-z0-9_-]{1,80}")
        val FILE = Regex("[A-Za-z0-9_-]{1,80}\\.[a-z0-9]{1,5}")
    }
}

/** The page the new app shows for an old note: its words on plain paper in the first notebook. */
internal fun Note.toPage(now: Long): JSONObject {
    val words = JSONObject()
        .put("t", "text").put("x", 22).put("y", 26).put("w", 336).put("s", 20)
        .put("face", "print").put("text", text.trim()).put("c", "#1b1220").put("r", 0)
    return JSONObject()
        .put("id", id)
        .put("nb", "life")
        .put("title", headline(now).lineSequence().first().take(60))
        .put("paper", "blank")
        .put("made", createdAt)
        .put("edited", editedAt)
        .put("due", dueAt ?: 0)
        .put("items", JSONArray().put(words))
        .put("ink", JSONArray())
}
