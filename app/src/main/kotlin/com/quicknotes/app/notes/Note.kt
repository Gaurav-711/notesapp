package com.quicknotes.app.notes

import com.quicknotes.core.Mark
import com.quicknotes.core.readReminder
import java.time.Instant
import java.time.LocalDateTime
import java.time.ZoneId
import java.util.UUID

/** Who chose the time a note comes back: the words in the note, or a tap. */
enum class DueSource { NONE, TEXT, HAND }

/** A note from version 0.1. Now only read, to turn it into a page. */
data class Note(
    val id: String = UUID.randomUUID().toString(),
    val text: String,
    val createdAt: Long,
    val editedAt: Long = createdAt,
    val dueAt: Long? = null,
    val dueSource: DueSource = DueSource.NONE,
    /** The time words last acted on. While they stay the same, editing the note doesn't set the reminder again. */
    val duePhrase: String = "",
    /** The notification for [dueAt] has been shown. */
    val announced: Boolean = false,
    val deletedAt: Long? = null,
)

/** The note without its "remind me" words, for when it comes back. */
fun Note.headline(now: Long): String {
    val marks = readReminder(text, now.toLocal()).let { if (it.asked) it.marks else emptyList() }
    val kept = marks.asReversed().fold(text) { t, m: Mark -> t.removeRange(m.start, m.end) }
        .replace(Regex("[ \\t]{2,}"), " ")
        .trim { it.isWhitespace() || it in ",.;:-" }
        .removePrefix("to ")
        .replaceFirstChar { it.uppercase() }
    return kept.ifBlank { text.trim() }
}

fun Long.toLocal(): LocalDateTime = LocalDateTime.ofInstant(Instant.ofEpochMilli(this), ZoneId.systemDefault())
fun LocalDateTime.toMillis(): Long = atZone(ZoneId.systemDefault()).toInstant().toEpochMilli()
