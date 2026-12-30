package com.quicknotes.app

import com.quicknotes.app.notes.Note
import com.quicknotes.app.notes.headline
import org.junit.Assert.assertEquals
import org.junit.Test

class NoteTest {
    @Test fun `headline leaves out the reminder words`() {
        fun headline(text: String) = Note(text = text, createdAt = NOW).headline(NOW)
        assertEquals("Call the dentist", headline("Call the dentist, remind me Thursday at 5"))
        assertEquals("Pay rent", headline("remind me Friday to pay rent"))
        assertEquals("remind me tomorrow", headline("remind me tomorrow"))
        assertEquals("Dentist Friday at 4", headline("Dentist Friday at 4"))
    }
}
