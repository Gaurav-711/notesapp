package com.quicknotes.app

import android.speech.RecognizerIntent
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.quicknotes.app.speech.MORE_LANGUAGES
import com.quicknotes.app.speech.speechRequest
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class SpeechRequestTest {
    @Test fun `a chosen language is the only one`() {
        val request = speechRequest("hi-IN")
        assertEquals("hi-IN", request.getStringExtra(RecognizerIntent.EXTRA_LANGUAGE))
        assertFalse(request.hasExtra(MORE_LANGUAGES))
        assertFalse(request.hasExtra(RecognizerIntent.EXTRA_ENABLE_LANGUAGE_SWITCH))
    }

    @Test fun `without a choice the phone may switch between Hindi, Bengali and English`() {
        val request = speechRequest("")
        val allowed = request.getStringArrayListExtra(RecognizerIntent.EXTRA_LANGUAGE_SWITCH_ALLOWED_LANGUAGES)!!
        assertTrue(allowed.containsAll(listOf("en-IN", "hi-IN", "bn-IN")))
        assertTrue(request.getStringArrayExtra(MORE_LANGUAGES)!!.contains("hi-IN"))
    }
}
