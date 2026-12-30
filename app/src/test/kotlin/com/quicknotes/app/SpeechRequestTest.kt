package com.quicknotes.app

import android.speech.RecognizerIntent
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.quicknotes.app.speech.speechRequest
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class SpeechRequestTest {
    @Test fun `a chosen language is the only one`() {
        val request = speechRequest("hi-IN")
        assertEquals("hi-IN", request.getStringExtra(RecognizerIntent.EXTRA_LANGUAGE))
        assertFalse(request.hasExtra(RecognizerIntent.EXTRA_ENABLE_LANGUAGE_SWITCH))
    }
}
