package com.quicknotes.core

import java.time.DateTimeException
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.temporal.TemporalAdjusters

/**
 * What a note says about coming back.
 *
 * @property asked the note asks for a reminder ("remind me", "don't forget")
 * @property due when it should come back, if the note names a time. Without [asked] this is only a suggestion.
 * @property phrase the time words, used to notice when they are edited
 * @property marks the words that were understood
 */
data class Reminder(
    val asked: Boolean,
    val due: LocalDateTime?,
    val phrase: String,
    val marks: List<Mark>,
)

/** Finds "remind me Thursday at 5" in ordinary writing. */
fun readReminder(text: String, now: LocalDateTime): Reminder {
    val ask = ASK.find(text)
    var found: Found? = null
    if (ask != null) {
        val rest = text.substring(ask.range.first)
        val sentence = SENTENCE_END.find(rest)?.let { rest.substring(0, it.range.first) } ?: rest
        found = TimeScan(sentence, ask.range.first, now, asked = true).run()
    }
    if (found == null) found = TimeScan(text, 0, now, asked = ask != null).run()

    val marks = found?.marks.orEmpty() + listOfNotNull(ask?.range?.let { Mark(it.first, it.last + 1) })
    return Reminder(ask != null, found?.due, found?.phrase.orEmpty(), joinNeighbours(marks, text))
}

private fun joinNeighbours(marks: List<Mark>, text: String): List<Mark> {
    val joined = mutableListOf<Mark>()
    for (m in marks.sortedBy { it.start }) {
        val last = joined.lastOrNull()
        val touching = last != null &&
            (m.start <= last.end || text.substring(last.end, m.start).all { it.isWhitespace() || it == ',' })
        if (last != null && touching) joined[joined.lastIndex] = Mark(last.start, maxOf(last.end, m.end))
        else joined += m
    }
    return joined
}

private class Found(val due: LocalDateTime, val marks: List<Mark>, val phrase: String)

private enum class Part(val hour: Int) { MORNING(9), AFTERNOON(14), EVENING(18), NIGHT(20) }

private class TimeScan(
    private val text: String,
    private val offset: Int,
    private val now: LocalDateTime,
    private val asked: Boolean,
) {
    private val used = mutableListOf<IntRange>()
    private val today: LocalDate = now.toLocalDate()

    private var day: LocalDate? = null
    private var saidToday = false
    private var saidSameWeekday = false
    private var part: Part? = null
    private var hour: Int? = null
    private var minute = 0
    private var half: Char? = null // 'a' or 'p' when am/pm was given
    private var exactHour = false // noon and midnight

    fun run(): Found? = try {
        scan()
    } catch (_: DateTimeException) {
        null // "31 February"
    }

    private fun scan(): Found? {
        HALF_HOUR.find(text)?.let { take(it); return found(now.plusMinutes(30)) }
        COUNTED.find(text)?.let { m ->
            take(m)
            val n = number(m.groupValues[1]).toLong()
            val unit = m.groupValues[2].lowercase()
            when {
                unit.startsWith("mi") -> return found(now.plusMinutes(n))
                unit.startsWith("h") -> return found(now.plusHours(n))
                unit.startsWith("d") -> day = today.plusDays(n)
                unit.startsWith("w") -> day = today.plusWeeks(n)
                else -> day = today.plusMonths(n)
            }
        } ?: readDay()
        readHour()
        readPart()

        if (day == null && hour == null && part == null) return null
        if (!asked && hour == null && (saidToday || day == null)) return null
        return found(settle() ?: return null)
    }

    private fun readDay() {
        val readers: List<Pair<Regex, (MatchResult) -> LocalDate?>> = listOf(
            DAY_AFTER to { _ -> today.plusDays(2) },
            TOMORROW to { _ -> today.plusDays(1) },
            TODAY to { m ->
                saidToday = true
                if (m.value.equals("tonight", ignoreCase = true)) part = Part.NIGHT
                today
            },
            NEXT_WEEK to { _ -> today.with(TemporalAdjusters.next(DayOfWeek.MONDAY)) },
            NEXT_MONTH to { _ -> today.plusMonths(1).withDayOfMonth(1) },
            WEEKEND to { _ -> today.with(TemporalAdjusters.next(DayOfWeek.SATURDAY)) },
            WEEKDAY to { m -> weekday(m) },
            DAY_MONTH to { m -> date(m.groupValues[1], m.groupValues[2]) },
            MONTH_DAY to { m -> date(m.groupValues[2], m.groupValues[1]) },
            DAY_OF_MONTH to { m ->
                val d = m.groupValues[1].toInt()
                val month = if (d < today.dayOfMonth) today.plusMonths(1) else today
                if (d in 1..month.lengthOfMonth()) month.withDayOfMonth(d) else null
            },
        )
        readers.mapNotNull { (re, read) -> re.find(text)?.let { it to read } }
            .sortedBy { it.first.range.first }
            .forEach { (m, read) ->
                day = read(m)
                if (day != null) {
                    take(m)
                    return
                }
            }
    }

    private fun weekday(m: MatchResult): LocalDate {
        val name = m.groupValues[2].ifEmpty { m.groupValues[3] }.lowercase().take(3)
        val target = DayOfWeek.entries.first { it.name.lowercase().startsWith(name) }
        if (m.value.contains("next", ignoreCase = true)) {
            return today.with(TemporalAdjusters.next(DayOfWeek.MONDAY)).with(TemporalAdjusters.nextOrSame(target))
        }
        saidSameWeekday = target == today.dayOfWeek
        return today.with(TemporalAdjusters.nextOrSame(target))
    }

    private fun date(dayText: String, monthText: String): LocalDate? {
        val month = MONTHS.indexOf(monthText.lowercase().take(3)) + 1
        val d = dayText.toInt()
        // Looking up to eight years ahead lets "29 February" find the next leap year.
        return (0..8).firstNotNullOfOrNull { ahead ->
            val year = today.year + ahead
            val first = LocalDate.of(year, month, 1)
            if (d in 1..first.lengthOfMonth()) first.withDayOfMonth(d).takeIf { it >= today } else null
        }
    }

    private fun readHour() {
        val withHalf = AM_PM.find(text)?.takeIf { free(it) && number(it.groupValues[1]) in 1..12 }
        if (withHalf != null) {
            take(withHalf)
            hour = number(withHalf.groupValues[1])
            minute = withHalf.groupValues[2].toIntOrNull() ?: 0
            half = withHalf.groupValues[3].first().lowercaseChar()
            return
        }
        CLOCK.find(text)?.takeIf(::free)?.let {
            take(it)
            hour = it.groupValues[1].toInt()
            minute = it.groupValues[2].toInt()
            return
        }
        NOON.find(text)?.takeIf(::free)?.let {
            take(it)
            exactHour = true
            if (it.groupValues[1].equals("midnight", ignoreCase = true)) {
                hour = 0
                day = day?.plusDays(1)
            } else {
                hour = 12
            }
            return
        }
        if (day != null || asked) {
            AT_HOUR.find(text)?.takeIf { free(it) && number(it.groupValues[1]) < 24 }?.let {
                take(it)
                hour = number(it.groupValues[1])
            }
        }
    }

    private fun readPart() {
        if (day == null && !asked && hour == null) return
        val m = PART.find(text)?.takeIf(::free) ?: return
        take(m)
        part = Part.valueOf(m.groupValues[1].uppercase())
        if (day == null && m.value.contains("this", ignoreCase = true)) {
            day = today
            saidToday = true
        }
    }

    private fun settle(): LocalDateTime? {
        var unclear = false
        val said = hour
        var h = said ?: part?.hour ?: if (saidToday) 18 else 9
        if (said != null && !exactHour) {
            when {
                half == 'p' -> h = h % 12 + 12
                half == 'a' -> h %= 12
                h in 1..12 -> {
                    unclear = part == null
                    if (part == Part.MORNING) h %= 12
                    else if (part != null || h < 8 || h == 12) h = h % 12 + 12
                }
            }
        }
        val at = (day ?: today).atTime(h, minute)
        return when {
            at > now -> at
            unclear && h < 12 && at.plusHours(12) > now -> at.plusHours(12)
            saidSameWeekday -> at.plusWeeks(1)
            saidToday && said == null -> now.plusHours(1)
            else -> at.plusDays(1)
        }.takeIf { it > now }
    }

    private fun take(m: MatchResult) { used += m.range }

    private fun free(m: MatchResult) = used.none { m.range.first <= it.last && m.range.last >= it.first }

    private fun found(due: LocalDateTime): Found {
        used.sortBy { it.first }
        return Found(
            due,
            used.map { Mark(it.first + offset, it.last + 1 + offset) },
            used.joinToString(" ") { text.substring(it).lowercase() },
        )
    }
}

private val NUMBERS = mapOf(
    "a" to 1, "an" to 1, "one" to 1, "two" to 2, "three" to 3, "four" to 4, "five" to 5, "six" to 6,
    "seven" to 7, "eight" to 8, "nine" to 9, "ten" to 10, "eleven" to 11, "twelve" to 12,
    "a couple of" to 2, "a few" to 3,
)

private fun number(s: String): Int = NUMBERS[s.lowercase()] ?: s.toInt()

private val MONTHS = listOf("jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec")

private const val COUNT = "\\d{1,3}|a couple of|a few|an?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve"
private const val HOUR = "\\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve"
private const val MONTH =
    "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?"

private fun words(pattern: String) = Regex(pattern, RegexOption.IGNORE_CASE)

private val ASK = words("\\b(?:remind(?:er)?(?: me| us)?|bring (?:this |it )?back|don['’]?t (?:let me )?forget)\\b")
private val SENTENCE_END = Regex("\\n|[!?]|\\.\\s+[A-Z]")
private val HALF_HOUR = words("\\b(?:in|after) (?:half an hour|half hour)\\b")
private val COUNTED = words("\\b(?:in|after) ($COUNT) (min(?:ute)?s?|hours?|hrs?|days?|weeks?|months?)\\b")
private val DAY_AFTER = words("\\bday after tomorrow\\b")
private val TOMORROW = words("\\b(?<!after )(?:tomorrow|tmrw|tmr)\\b")
private val TODAY = words("\\b(?:today|tonight)\\b")
private val NEXT_WEEK = words("\\bnext week\\b")
private val NEXT_MONTH = words("\\bnext month\\b")
private val WEEKEND = words("\\b(?:on |this |the |at the )*weekend\\b")
private val WEEKDAY = words(
    "\\b(?:(?:on|by) )?(?:(this|next|coming) )?(sunday|monday|tuesday|wednesday|thursday|friday|saturday|mon|tues?|wed|thu(?:rs?)?|fri)\\b" +
        "|\\b(?:on|this|next) (sat|sun)\\b",
)
private val DAY_MONTH = words("\\b(?:on )?(?:the )?(\\d{1,2})(?:st|nd|rd|th)?(?: of)? ($MONTH)\\b")
private val MONTH_DAY = words("\\b(?:on )?($MONTH) (\\d{1,2})(?:st|nd|rd|th)?\\b(?!:)")
private val DAY_OF_MONTH = words("\\bon the (\\d{1,2})(?:st|nd|rd|th)\\b")
private val AM_PM = words("\\b(?:(?:at|by|around) )?($HOUR)(?:[:.]([0-5]\\d))? ?(a\\.?m|p\\.?m)(?!\\w)\\.?")
private val CLOCK = words("\\b(?:at )?([01]?\\d|2[0-3]):([0-5]\\d)\\b")
private val NOON = words("\\b(?:at )?(noon|midday|midnight)\\b")
private val AT_HOUR = words("\\bat ($HOUR)\\b(?: ?o['’]?clock)?")
private val PART = words("\\b(?:in the |this )?(morning|afternoon|evening|night)\\b")
