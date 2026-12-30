package android.print;

import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.ParcelFileDescriptor;

import java.io.File;
import java.io.IOException;
import java.util.function.Consumer;

/**
 * Writes what a print adapter prints straight into a PDF file, without the print window. The two callbacks can only
 * be extended from this package, which is why the class lives here.
 */
public final class PdfWriter {
    private PdfWriter() {}

    public static void write(PrintDocumentAdapter pages, PrintAttributes paper, File file, Consumer<Boolean> done) {
        pages.onStart();
        pages.onLayout(null, paper, new CancellationSignal(), new PrintDocumentAdapter.LayoutResultCallback() {
            @Override
            public void onLayoutFinished(PrintDocumentInfo info, boolean changed) {
                fill(pages, file, done);
            }

            @Override
            public void onLayoutFailed(CharSequence error) {
                end(pages, null, done, false);
            }

            @Override
            public void onLayoutCancelled() {
                end(pages, null, done, false);
            }
        }, new Bundle());
    }

    private static void fill(PrintDocumentAdapter pages, File file, Consumer<Boolean> done) {
        ParcelFileDescriptor to;
        try {
            to = ParcelFileDescriptor.open(file, ParcelFileDescriptor.MODE_READ_WRITE
                    | ParcelFileDescriptor.MODE_CREATE | ParcelFileDescriptor.MODE_TRUNCATE);
        } catch (IOException e) {
            end(pages, null, done, false);
            return;
        }
        pages.onWrite(new PageRange[] {PageRange.ALL_PAGES}, to, new CancellationSignal(), new PrintDocumentAdapter.WriteResultCallback() {
            @Override
            public void onWriteFinished(PageRange[] written) {
                end(pages, to, done, written != null && written.length > 0);
            }

            @Override
            public void onWriteFailed(CharSequence error) {
                end(pages, to, done, false);
            }

            @Override
            public void onWriteCancelled() {
                end(pages, to, done, false);
            }
        });
    }

    private static void end(PrintDocumentAdapter pages, ParcelFileDescriptor to, Consumer<Boolean> done, boolean made) {
        try {
            if (to != null) to.close();
        } catch (IOException e) {
            made = false;
        }
        pages.onFinish();
        done.accept(made);
    }
}
