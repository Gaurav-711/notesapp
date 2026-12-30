package com.quicknotes.app

import com.quicknotes.app.notes.toMillis
import com.quicknotes.app.reminders.Alarms
import java.time.LocalDateTime

/** Wednesday 23 December 2026, 1:50 pm. */
val NOW = LocalDateTime.of(2026, 12, 23, 13, 50).toMillis()
fun at(day: Int, hour: Int, minute: Int = 0, month: Int = 12) = LocalDateTime.of(2026, month, day, hour, minute).toMillis()

class FakeAlarms : Alarms {
    val set = mutableMapOf<String, Long>()
    override fun set(pageId: String, at: Long) { set[pageId] = at }
    override fun cancel(pageId: String) { set -= pageId }
    override fun dismiss(pageId: String) = Unit
}
