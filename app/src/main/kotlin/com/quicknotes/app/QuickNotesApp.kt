package com.quicknotes.app

import android.app.Application
import com.quicknotes.app.notes.NoteDatabase
import com.quicknotes.app.notes.PageStore
import com.quicknotes.app.reminders.PhoneAlarms
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

class QuickNotesApp : Application() {
    val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    val alarms by lazy { PhoneAlarms(this) }
    val pages by lazy {
        PageStore(filesDir, alarms, getSharedPreferences("reminders", MODE_PRIVATE)) {
            // Notes from version 0.1. Their database stays on the phone, untouched.
            if (getDatabasePath(NoteDatabase.NAME).exists()) NoteDatabase(this).use { it.all() } else emptyList()
        }
    }

    override fun onCreate() {
        super.onCreate()
        // Alarms are lost if the exact alarm permission is taken away, so set them on every start.
        scope.launch { pages.restoreAlarms() }
    }
}
