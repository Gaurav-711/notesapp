package com.quicknotes.app.notes

import android.content.ContentValues
import android.content.Context
import android.database.Cursor
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper

/** The notes of version 0.1, read once to turn them into pages. */
class NoteDatabase(context: Context, name: String = NAME) : SQLiteOpenHelper(context, name, null, 1) {

    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL(
            """
            CREATE TABLE notes (
                id TEXT PRIMARY KEY NOT NULL,
                text TEXT NOT NULL,
                created_at INTEGER NOT NULL,
                edited_at INTEGER NOT NULL,
                due_at INTEGER,
                due_source TEXT NOT NULL,
                due_phrase TEXT NOT NULL,
                announced INTEGER NOT NULL,
                deleted_at INTEGER
            )
            """.trimIndent(),
        )
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) = Unit

    fun all(): List<Note> =
        readableDatabase.query("notes", null, null, null, null, null, null).use { c ->
            buildList { while (c.moveToNext()) add(c.toNote()) }
        }

    fun put(note: Note) {
        val values = ContentValues().apply {
            put("id", note.id)
            put("text", note.text)
            put("created_at", note.createdAt)
            put("edited_at", note.editedAt)
            put("due_at", note.dueAt)
            put("due_source", note.dueSource.name)
            put("due_phrase", note.duePhrase)
            put("announced", if (note.announced) 1 else 0)
            put("deleted_at", note.deletedAt)
        }
        writableDatabase.insertWithOnConflict("notes", null, values, SQLiteDatabase.CONFLICT_REPLACE)
            .also { check(it != -1L) { "Could not save the note" } }
    }

    private fun Cursor.toNote() = Note(
        id = getString(getColumnIndexOrThrow("id")),
        text = getString(getColumnIndexOrThrow("text")),
        createdAt = getLong(getColumnIndexOrThrow("created_at")),
        editedAt = getLong(getColumnIndexOrThrow("edited_at")),
        dueAt = longOrNull("due_at"),
        dueSource = DueSource.valueOf(getString(getColumnIndexOrThrow("due_source"))),
        duePhrase = getString(getColumnIndexOrThrow("due_phrase")),
        announced = getInt(getColumnIndexOrThrow("announced")) == 1,
        deletedAt = longOrNull("deleted_at"),
    )

    private fun Cursor.longOrNull(column: String): Long? =
        getColumnIndexOrThrow(column).let { if (isNull(it)) null else getLong(it) }

    companion object {
        const val NAME = "notes.db"
    }
}
