package com.quicknotes.app.notes

import android.content.ContentValues
import android.content.Context
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import androidx.annotation.RequiresApi
import java.io.File
import java.io.IOException

/** Puts finished files in the phone's Downloads folder, where every file app can find them. */
object Downloads {
    @RequiresApi(Build.VERSION_CODES.Q)
    fun savePdf(context: Context, file: File, name: String): Uri? {
        val files = context.contentResolver
        val about = ContentValues().apply {
            put(MediaStore.Downloads.DISPLAY_NAME, "$name.pdf")
            put(MediaStore.Downloads.MIME_TYPE, "application/pdf")
            put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
            put(MediaStore.Downloads.IS_PENDING, 1)
        }
        var place: Uri? = null
        return try {
            place = files.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, about) ?: return null
            val out = files.openOutputStream(place) ?: throw IOException("Downloads cannot be written to")
            out.use { to -> file.inputStream().use { it.copyTo(to) } }
            files.update(place, ContentValues().apply { put(MediaStore.Downloads.IS_PENDING, 0) }, null, null)
            place
        } catch (_: IOException) {
            place?.let { files.delete(it, null, null) }
            null
        } catch (_: IllegalStateException) {
            place?.let { files.delete(it, null, null) }
            null
        }
    }
}
