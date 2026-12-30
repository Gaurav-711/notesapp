package com.quicknotes.app.reminders

import android.Manifest
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.text.format.DateFormat
import androidx.core.app.NotificationChannelCompat
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.core.net.toUri
import com.quicknotes.app.MainActivity
import com.quicknotes.app.QuickNotesApp
import com.quicknotes.app.R
import com.quicknotes.app.notes.DuePage
import kotlinx.coroutines.launch
import java.util.Date

/** Shows a page when it is due and a class before it starts, and handles the buttons on its notification. */
class ReminderReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) = work(context) { app ->
        val id = intent.data?.schemeSpecificPart ?: return@work
        val now = System.currentTimeMillis()
        val book = ClassTime.bookOf(id)
        when (intent.action) {
            DUE -> if (id == TRY) showTry(context) else if (book != null) app.pages.announceClass(book)?.let { showClass(context, it) } else app.pages.due(id)?.let { if (app.pages.announce(it)) show(context, it) }
            DONE -> app.pages.setDue(id, 0)
            HOUR -> app.pages.setDue(id, inAnHour(now))
            TOMORROW -> app.pages.setDue(id, tomorrowMorning(now))
        }
    }

    private fun open(context: Context, action: String, id: String): PendingIntent = PendingIntent.getActivity(
        context,
        0,
        Intent(context, MainActivity::class.java).setAction(action).setData("quicknotes:$id".toUri()),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

    private fun start(context: Context, channel: String, title: String): NotificationCompat.Builder {
        makeChannels(context)
        return NotificationCompat.Builder(context, channel)
            .setSmallIcon(R.drawable.ic_notification)
            .setColor(ContextCompat.getColor(context, R.color.pen))
            .setContentTitle(title)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
    }

    /** Without permission nothing shows. The app says so where reminders are set. */
    private fun post(context: Context, id: String, made: NotificationCompat.Builder) {
        val allowed = Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU ||
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) ==
            PackageManager.PERMISSION_GRANTED
        if (allowed) NotificationManagerCompat.from(context).notify(id, NOTIFICATION, made.build())
    }

    private fun showClass(context: Context, one: ClassTime) {
        val time = DateFormat.getTimeFormat(context).format(Date(one.startsAt))
        val begun = one.startsAt <= System.currentTimeMillis()
        val made = start(context, CLASSES, context.getString(R.string.class_at, one.name, time))
            .setContentText(one.room.ifBlank { context.getString(if (begun) R.string.class_started else R.string.class_soon) })
            .setWhen(one.startsAt)
            .setTimeoutAfter(maxOf(one.startsAt - System.currentTimeMillis(), 0) + HOUR_LONG)
            .setAutoCancel(true)
            .setContentIntent(open(context, MainActivity.BOOK, one.book))
            .addAction(0, context.getString(R.string.start_notes), open(context, MainActivity.CLASS, one.book))
        post(context, one.alarm, made)
    }

    private fun showTry(context: Context) = post(
        context,
        TRY,
        start(context, CHANNEL, context.getString(R.string.try_title))
            .setContentText(context.getString(R.string.try_text))
            .setAutoCancel(true)
            .setContentIntent(open(context, MainActivity.OPEN, "")),
    )

    private fun show(context: Context, page: DuePage) {
        val title = page.title.ifBlank { page.text.lineSequence().first() }.ifBlank { context.getString(R.string.your_page) }
        val made = start(context, CHANNEL, title)
            .setStyle(NotificationCompat.BigTextStyle().bigText(page.text))
            .setContentIntent(open(context, MainActivity.OPEN, page.id))
            .addAction(0, context.getString(R.string.done), reminderIntent(context, page.id, DONE))
            .addAction(0, context.getString(R.string.in_an_hour), reminderIntent(context, page.id, HOUR))
            .addAction(0, context.getString(R.string.tomorrow), reminderIntent(context, page.id, TOMORROW))
        post(context, page.id, made)
    }

    companion object {
        const val DUE = "com.quicknotes.app.DUE"
        const val DONE = "com.quicknotes.app.DONE"
        const val HOUR = "com.quicknotes.app.HOUR"
        const val TOMORROW = "com.quicknotes.app.TOMORROW"
        const val CHANNEL = "reminders"
        const val CLASSES = "classes"

        /** The reminder a person sends to see whether reminders get through. */
        const val TRY = "try:"
        private const val HOUR_LONG = 60 * 60_000L

        fun makeChannels(context: Context) = NotificationManagerCompat.from(context).createNotificationChannelsCompat(
            listOf(CHANNEL to R.string.channel_reminders, CLASSES to R.string.channel_classes).map { (id, name) ->
                NotificationChannelCompat.Builder(id, NotificationManagerCompat.IMPORTANCE_HIGH)
                    .setName(context.getString(name))
                    .build()
            },
        )
    }
}

/** Sets alarms again after a restart, an update, a clock change or a new permission. */
class RestoreReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) = work(context) { it.pages.restoreAlarms() }
}

private fun BroadcastReceiver.work(context: Context, block: (QuickNotesApp) -> Unit) {
    val app = context.applicationContext as QuickNotesApp
    val pending = goAsync()
    app.scope.launch {
        try {
            block(app)
        } finally {
            pending?.finish()
        }
    }
}
