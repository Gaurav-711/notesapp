package com.quicknotes.core

import java.time.LocalDateTime
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

class ReminderReaderTest {
    // A Wednesday, just before two in the afternoon.
    private val now = LocalDateTime.of(2026, 12, 23, 13, 50)

    private fun due(text: String, at: LocalDateTime = now) = readReminder(text, at).due
    private fun at(month: Int, day: Int, hour: Int, minute: Int = 0, year: Int = 2026) =
        LocalDateTime.of(year, month, day, hour, minute)

    @Test fun `weekday with an hour means the afternoon`() =
        assertEquals(at(12, 24, 17), due("Call the dentist, remind me Thursday at 5"))

    @Test fun `weekday alone comes back in the morning`() =
        assertEquals(at(12, 25, 9), due("remind me Friday to pay rent"))

    @Test fun `tomorrow at nine is the morning`() =
        assertEquals(at(12, 24, 9), due("call Ravi, remind me tomorrow at 9"))

    @Test fun `tomorrow evening`() = assertEquals(at(12, 24, 18), due("remind me tomorrow evening"))
    @Test fun `tonight`() = assertEquals(at(12, 23, 20), due("remind me tonight"))
    @Test fun `half an hour`() = assertEquals(at(12, 23, 14, 20), due("remind me in half an hour"))
    @Test fun `counted minutes`() = assertEquals(at(12, 23, 14, 10), due("remind me in 20 minutes"))
    @Test fun `spoken numbers`() = assertEquals(at(12, 23, 15, 50), due("remind me in two hours"))
    @Test fun `days keep the morning default`() = assertEquals(at(12, 26, 9), due("remind me in 3 days"))
    @Test fun `next week is Monday`() = assertEquals(at(12, 28, 9), due("remind me next week"))
    @Test fun `next weekday is in the following week`() =
        assertEquals(at(12, 29, 9), due("remind me next Tuesday"))
    @Test fun `weekend is Saturday`() = assertEquals(at(12, 26, 9), due("remind me this weekend"))
    @Test fun `day after tomorrow`() = assertEquals(at(12, 25, 9), due("remind me day after tomorrow"))
    @Test fun `a date that has passed moves to next year`() =
        assertEquals(at(3, 3, 9, year = 2027), due("remind me on 3rd March"))
    @Test fun `month first date`() = assertEquals(at(12, 31, 18, 30), due("remind me Dec 31 at 6:30 pm"))
    @Test fun `next month across the year end`() =
        assertEquals(at(1, 1, 9, year = 2027), due("remind me next month"))
    @Test fun `noon`() = assertEquals(at(12, 24, 12), due("remind me tomorrow at noon"))
    @Test fun `midnight ends the named day`() = assertEquals(at(12, 25, 0), due("remind me tomorrow at midnight"))
    @Test fun `twenty four hour clock`() = assertEquals(at(12, 23, 18, 45), due("remind me at 18:45"))
    @Test fun `an hour already gone today moves to tomorrow`() =
        assertEquals(at(12, 24, 9), due("remind me at 9 am"))
    @Test fun `an unclear hour already gone picks tonight`() =
        assertEquals(at(12, 23, 21), due("remind me at 9"))
    @Test fun `today without a time never lands in the past`() =
        assertEquals(at(12, 23, 20), due("remind me today", at(12, 23, 19)))
    @Test fun `same weekday later today stays today`() =
        assertEquals(at(12, 23, 17), due("remind me Wednesday at 5"))
    @Test fun `same weekday already past moves a week`() =
        assertEquals(at(12, 30, 9), due("remind me Wednesday"))

    @Test fun `don't forget also asks`() = assertTrue(readReminder("Don’t forget milk tomorrow", now).asked)

    @Test fun `a request without a time has no due date`() {
        val r = readReminder("remind me to call mum", now)
        assertTrue(r.asked); assertNull(r.due)
    }

    @Test fun `a time without a request is only an offer`() {
        val r = readReminder("Dentist Friday at 4", now)
        assertFalse(r.asked); assertEquals(at(12, 25, 16), r.due)
    }

    @Test fun `ordinary notes are left alone`() {
        for (t in listOf("Wifi sunflower-22", "Parked on level 3", "Dal recipe: fry cumin last", "may the best team win", "the sun was out", "buy 2 of those today")) {
            val r = readReminder(t, now)
            assertNull(r.due, t); assertTrue(r.marks.isEmpty(), t)
        }
    }

    @Test fun `impossible dates do not crash`() {
        for (t in listOf("remind me on 31 Feb", "remind me Feb 30", "remind me in 999 months", "remind me at 99:99", "")) readReminder(t, now)
        assertNull(due("remind me on 31 February"))
    }

    @Test fun `marks cover the words that were understood`() {
        val text = "Call the dentist, remind me Thursday at 5"
        val marks = readReminder(text, now).marks
        assertEquals(listOf("remind me Thursday at 5"), marks.map { text.substring(it.start, it.end) })
    }

    @Test fun `time before the request is still found`() =
        assertEquals(at(12, 25, 16), due("Dentist Friday at 4, remind me"))
}
