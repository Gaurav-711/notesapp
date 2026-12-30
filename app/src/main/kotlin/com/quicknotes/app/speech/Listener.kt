package com.quicknotes.app.speech

import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import java.util.Locale

enum class SpeechStop { SILENCE, OFFLINE, NOT_ALLOWED, LANGUAGE, FAILED }

interface SpeechEvents {
    fun onReady()

    /** What has been heard since the last [onHeard]. It may still change. */
    fun onHearing(words: String)

    /** Words that will not change any more. */
    fun onHeard(words: String)

    /** Loudness from 0 to 1. */
    fun onLevel(level: Float)

    fun onStopped(why: SpeechStop)
}

interface Listener {
    val available: Boolean

    /** Listens in a language such as "hi-IN". Empty means the phone should tell the person's languages apart. */
    fun start(language: String, events: SpeechEvents)
    fun stop()
}

/**
 * Listens with the phone's own speech service. That service ends after each pause, so this starts it
 * again until a whole turn passes in silence. People can stop to think.
 */
class PhoneListener(private val context: Context) : Listener {
    private var recognizer: SpeechRecognizer? = null

    override val available: Boolean get() = SpeechRecognizer.isRecognitionAvailable(context)

    override fun start(language: String, events: SpeechEvents) = start(speechRequest(language), events)

    private fun start(request: Intent, events: SpeechEvents) {
        stop()
        recognizer = SpeechRecognizer.createSpeechRecognizer(context).also {
            it.setRecognitionListener(Turns(it, request, events))
            it.startListening(request)
        }
    }

    override fun stop() {
        recognizer?.destroy()
        recognizer = null
    }

    private inner class Turns(private val mine: SpeechRecognizer, private val request: Intent, private val events: SpeechEvents) : RecognitionListener {
        private var hearing = ""

        /** Late calls can arrive from a recognizer that has already been replaced. */
        private val current get() = recognizer === mine

        override fun onReadyForSpeech(params: Bundle?) { if (current) events.onReady() }

        override fun onPartialResults(results: Bundle?) {
            if (!current) return
            hearing = results.words() ?: return
            events.onHearing(hearing)
        }

        override fun onResults(results: Bundle?) {
            if (!current) return
            val words = results.words() ?: hearing
            hearing = ""
            if (words.isBlank()) return end(SpeechStop.SILENCE)
            events.onHeard(words)
            if (current) mine.startListening(request)
        }

        override fun onError(error: Int) {
            if (!current) return
            if (hearing.isNotBlank()) events.onHeard(hearing) // Never lose words that were already on screen.
            hearing = ""
            // This phone cannot listen for several languages at once, so listen in its own.
            val refused = error == SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED || error == SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE
            if (refused && request.hasExtra(MORE_LANGUAGES)) return start(plainRequest(), events)
            end(
                when (error) {
                    SpeechRecognizer.ERROR_NO_MATCH, SpeechRecognizer.ERROR_SPEECH_TIMEOUT -> SpeechStop.SILENCE
                    SpeechRecognizer.ERROR_NETWORK, SpeechRecognizer.ERROR_NETWORK_TIMEOUT -> SpeechStop.OFFLINE
                    SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> SpeechStop.NOT_ALLOWED
                    SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED, SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE -> SpeechStop.LANGUAGE
                    else -> SpeechStop.FAILED
                },
            )
        }

        private fun end(why: SpeechStop) {
            stop()
            events.onStopped(why)
        }

        override fun onRmsChanged(rmsdB: Float) { if (current) events.onLevel(((rmsdB + 2f) / 12f).coerceIn(0f, 1f)) }
        override fun onBeginningOfSpeech() = Unit
        override fun onBufferReceived(buffer: ByteArray?) = Unit
        override fun onEndOfSpeech() = Unit
        override fun onEvent(eventType: Int, params: Bundle?) = Unit

        private fun Bundle?.words(): String? =
            this?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull()?.takeIf { it.isNotBlank() }
    }
}

/** An older name that Google's speech service reads. It is not part of Android's own list. */
internal const val MORE_LANGUAGES = "android.speech.extra.EXTRA_ADDITIONAL_LANGUAGES"

/** The languages the app listens for when none was chosen, besides the phone's own. */
private val USUAL = listOf("en-IN", "hi-IN", "bn-IN")

private fun plainRequest() = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
    .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
    .putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
    .apply {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            putExtra(RecognizerIntent.EXTRA_ENABLE_FORMATTING, RecognizerIntent.FORMATTING_OPTIMIZE_QUALITY)
        }
    }

internal fun speechRequest(language: String): Intent {
    if (language.isNotEmpty()) return plainRequest().putExtra(RecognizerIntent.EXTRA_LANGUAGE, language)
    val own = Locale.getDefault().toLanguageTag()
    val all = ArrayList((listOf(own) + USUAL).distinct())
    return plainRequest()
        .putExtra(RecognizerIntent.EXTRA_LANGUAGE, own)
        .putExtra(MORE_LANGUAGES, all.drop(1).toTypedArray())
        .apply {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                // Waiting until it is sure keeps English words from turning into Hindi ones.
                putExtra(RecognizerIntent.EXTRA_ENABLE_LANGUAGE_SWITCH, RecognizerIntent.LANGUAGE_SWITCH_HIGH_PRECISION)
                putStringArrayListExtra(RecognizerIntent.EXTRA_LANGUAGE_SWITCH_ALLOWED_LANGUAGES, all)
            }
        }
}
