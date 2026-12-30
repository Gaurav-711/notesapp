package com.quicknotes.app.reminders

import com.quicknotes.app.notes.toMillis
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject
import java.time.LocalDate
import java.time.LocalTime
import java.time.format.DateTimeParseException

/** One class on one day, and when to tell the person about it. */
data class ClassTime(val book: String, val name: String, val room: String, val startsAt: Long, val ringAt: Long) {
    val alarm get() = alarmFor(book)

    companion object {
        /** Alarms are kept by name. Pages use their own id, which never holds a colon. */
        fun alarmFor(book: String) = "class:$book"
        fun bookOf(alarm: String): String? = alarm.takeIf { it.startsWith("class:") }?.removePrefix("class:")
    }
}

/** Every class from yesterday until a week from now, soonest first, read from the list of notebooks. */
fun classesAround(books: String, today: LocalDate): List<ClassTime> {
    val list = try { JSONArray(books) } catch (_: JSONException) { return emptyList() }
    return (0 until list.length()).mapNotNull { list.optJSONObject(it) }.flatMap { classesOf(it, today) }.sortedBy { it.ringAt }
}

private fun classesOf(book: JSONObject, today: LocalDate): List<ClassTime> {
    val early = book.optInt("remind", USUAL_MINUTES)
    val times = book.optJSONArray("cls") ?: return emptyList()
    if (early < 0) return emptyList()
    return (0 until times.length()).mapNotNull { times.optJSONObject(it) }.flatMap { one ->
        val time = try { LocalTime.parse(one.optString("t")) } catch (_: DateTimeParseException) { return@flatMap emptyList() }
        (-1L..8L).map(today::plusDays).filter { it.dayOfWeek.value % 7 == one.optInt("d", -1) }.map { day ->
            val start = day.atTime(time).toMillis()
            ClassTime(book.optString("id"), book.optString("name"), one.optString("w"), start, start - early * 60_000L)
        }
    }
}

/** How long before a class its reminder comes when the person has not chosen. */
private const val USUAL_MINUTES = 10
