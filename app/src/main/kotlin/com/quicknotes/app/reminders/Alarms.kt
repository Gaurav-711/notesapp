package com.quicknotes.app.reminders

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationManagerCompat
import androidx.core.net.toUri

/** Wakes the app when a page is due. */
interface Alarms {
    fun set(pageId: String, at: Long)
    fun cancel(pageId: String)

    /** Takes down the notification for a page that has been dealt with. */
    fun dismiss(pageId: String)
}

class PhoneAlarms(private val context: Context) : Alarms {
    private val manager = context.getSystemService(AlarmManager::class.java)

    val canBeExact: Boolean
        get() = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || manager.canScheduleExactAlarms()

    override fun set(pageId: String, at: Long) {
        val wake = wakeIntent(pageId)
        if (canBeExact) {
            manager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, wake)
        } else {
            manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, wake)
        }
    }

    override fun cancel(pageId: String) = manager.cancel(wakeIntent(pageId))

    override fun dismiss(pageId: String) = NotificationManagerCompat.from(context).cancel(pageId, NOTIFICATION)

    private fun wakeIntent(pageId: String) = reminderIntent(context, pageId, ReminderReceiver.DUE)
}

internal const val NOTIFICATION = 1

/** One pending intent per page and action. The address in the data keeps pages apart. */
internal fun reminderIntent(context: Context, pageId: String, action: String): PendingIntent =
    PendingIntent.getBroadcast(
        context,
        0,
        Intent(context, ReminderReceiver::class.java).setAction(action).setData("quicknotes:$pageId".toUri()),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
