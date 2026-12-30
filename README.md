# Quick Notes

An Android notes app with 3D notebooks. Type, speak, draw, add photos, stickers and recordings, and set pages to come back
when you need them. It works without internet. With an account, the same notes are on a computer too:
https://my-quicknotes.vercel.app

## Try it

Copy `QuickNotes.apk` to an Android phone (Android 8 or newer) and open it. The phone asks you to allow installs from
the app you opened it with. Install it over an older version, without uninstalling, to keep your notes.

## Change it

Open this folder in Android Studio and press Run. Or, with a Java 17+ JDK and the Android SDK installed:

    gradlew.bat :app:assembleRelease          builds app/build/outputs/apk/release/app-release.apk
    gradlew.bat test                          runs the tests

## Where things are

| Folder | What it holds |
| --- | --- |
| `app/src/main/assets/web` | Every screen: the pages, notebooks, stickers, papers and lettering. The PC version uses the same files. `sync.js` keeps devices the same, `account.js` is signing in. |
| `stickers` | The drawings of the stickers that come with the app. `node stickers/make.cjs` makes their pictures (needs Playwright). |
| `pc` | What only the PC version needs. `python3 pc/build.py` puts the whole site in `pc/site`. |
| `app/.../MainActivity` | Shows those screens and gives them the phone's microphone, camera and photos |
| `app/.../PhoneBridge` | What the screens can ask of the phone. `assets/web/phone.js` is the other half. |
| `app/.../notes` | Keeping pages, pictures and recordings on the phone, and bringing over notes from version 0.1 |
| `app/.../reminders` | Alarms and notifications |
| `app/.../speech` | Listening |
| `core` | Reading "remind me..." in notes from version 0.1 |

Notes of people with an account are kept in the Supabase project `quick-notes`. The site is the Vercel project `quicknotes-app`.

`signing` holds the key that proves updates come from you. Keep a copy somewhere safe and never share it.
Android refuses an update signed with a different key.

The typefaces are Mona Sans, Kalam, Baloo 2, Caveat Brush, Courier Prime, Young Serif, Carlito, Tinos and DINish, all under the SIL Open Font
License (see `licenses`).
