package com.quicknotes.app.reminders

import com.quicknotes.app.notes.toLocal
import com.quicknotes.app.notes.toMillis

fun inAnHour(now: Long): Long = now + 60 * 60 * 1000

fun tomorrowMorning(now: Long): Long = now.toLocal().toLocalDate().plusDays(1).atTime(9, 0).toMillis()
