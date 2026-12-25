package id.realsifo.idolpenguin.stickers;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Typeface;
import android.graphics.Color;
import android.graphics.RectF;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.util.Locale;

public class StickerProvider extends ContentProvider {
    public static final String AUTH = "com.whatsapp.stickercontentprovider.idolpenguin";
    private static final String[] PACK_IDS = {"idol_penguin_01","idol_penguin_02","idol_penguin_03","idol_penguin_04"};
    private static final String[] PACK_NAMES = {"Reaksi & Salam","Karakter","FOSS & GNU/Linux","Komunitas & Privasi"};
    private static final String[] EMOJIS = {"👋","😀","❤️","🐧","✨"};
    private static final String[] WORDS = {
        "Halo!","Hai!","Selamat pagi!","Selamat malam!","Sampai jumpa!","Terima kasih!","Maaf ya","Sama-sama","Oke!","Siap!",
        "Mantap!","Keren!","Semangat!","Yay!","Hore!","Wkwk","Hehe","Wow!","Lho?!","Serius?",
        "Hiks...","Aduh","Capek...","Ngantuk","Zzz","Rindu","Love you","Peluk!","Makasih banyak","Gas!",
        "Shila","Realsifo","Silvia","Handoko","Tux","Idol Penguin","Senyum!","Malu...","Kaget!","Bingung",
        "Belajar!","Ngoding!","Fokus!","Selesai!","Istirahat dulu","Streaming!","Rekam!","Edit!","Kreatif!","Berkarya!",
        "FOSS!","GNU/Linux!","OpenWrt","LibreOffice","Firefox","GIMP","Blender","Krita","Inkscape","Nextcloud",
        "Open source","Software bebas","Privasi!","Akun aman","Password kuat","2FA aktif","Backup dulu","Update!","Firewall","VPN",
        "Komunitas!","Bersama!","Kolaborasi","Berbagi","Dukungan!","Bantuan!","Edukasi","Terus belajar","Sekolah!","Kampus!",
        "Jaga privasi","Aman online","Periksa izin","Jangan panik","Tenang dulu","Pinguin power!","Tux mode","Merdeka digital","Bebas memilih","Bebas berbagi",
        "Sampai nanti!","Good luck!","Mantul!","Sip!","Aamiin","Terbaik!","Semoga lancar","Terus maju!","Terima kasih","The End!"
    };

    private File base;
    @Override public boolean onCreate() {
        base = new File(getContext().getFilesDir(), "stickers");
        return base.mkdirs() || base.isDirectory();
    }

    private int packIndex(String id) {
        for (int i = 0; i < PACK_IDS.length; i++) if (PACK_IDS[i].equals(id)) return i;
        return -1;
    }

    private File stickerFile(int index) throws Exception {
        if (index < 0 || index >= WORDS.length) throw new FileNotFoundException("Invalid sticker index");
        File f = new File(base, String.format(Locale.US, "%03d.webp", index));
        if (f.isFile() && f.length() > 0) return f;
        Bitmap bitmap = Bitmap.createBitmap(512, 512, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bitmap);
        Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        paint.setColor(Color.rgb(75 + (index * 37) % 150, 90 + (index * 19) % 130, 150 + (index * 13) % 100));
        canvas.drawRoundRect(new RectF(18, 18, 494, 494), 72, 72, paint);
        paint.setColor(Color.WHITE);
        paint.setTextAlign(Paint.Align.CENTER);
        paint.setTypeface(Typeface.create("sans-serif-rounded", Typeface.BOLD));
        paint.setTextSize(145);
        canvas.drawText(EMOJIS[index % EMOJIS.length], 256, 245, paint);
        paint.setTextSize(42);
        canvas.drawText(WORDS[index], 256, 365, paint);
        try (FileOutputStream out = new FileOutputStream(f)) {
            if (!bitmap.compress(Bitmap.CompressFormat.WEBP, 88, out)) throw new java.io.IOException("WEBP encode failed");
        } finally {
            bitmap.recycle();
        }
        return f;
    }

    private MatrixCursor metadataCursor(int first, int count) {
        MatrixCursor cursor = new MatrixCursor(new String[] {
            "sticker_pack_identifier", "sticker_pack_name", "sticker_pack_publisher",
            "sticker_pack_icon", "image_data_version", "whatsapp_will_not_cache_stickers",
            "animated_sticker_pack"
        });
        for (int i = first; i < first + count; i++) {
            cursor.addRow(new Object[] {PACK_IDS[i], PACK_NAMES[i], "REALSIFO DIARY", "tray.webp", "2", 0, 0});
        }
        return cursor;
    }

    @Override public Cursor query(Uri uri, String[] projection, String selection, String[] selectionArgs, String sortOrder) {
        if (uri == null || !AUTH.equals(uri.getAuthority())) return null;
        java.util.List<String> s = uri.getPathSegments();
        if (s.size() == 1 && "metadata".equals(s.get(0))) return metadataCursor(0, PACK_IDS.length);
        if (s.size() == 2 && "metadata".equals(s.get(0))) {
            int p = packIndex(s.get(1));
            return p < 0 ? null : metadataCursor(p, 1);
        }
        if (s.size() == 2 && "stickers".equals(s.get(0))) {
            int p = packIndex(s.get(1));
            if (p < 0) return null;
            MatrixCursor cursor = new MatrixCursor(new String[] {
                "sticker_file_name", "sticker_emoji", "sticker_accessibility_text"
            });
            int start = p * 25;
            for (int i = start; i < start + 25; i++) {
                cursor.addRow(new Object[] {
                    String.format(Locale.US, "%03d.webp", i), EMOJIS[i % EMOJIS.length], WORDS[i]
                });
            }
            return cursor;
        }
        return null;
    }

    @Override public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        if (uri == null || !AUTH.equals(uri.getAuthority()) || !"r".equals(mode)) {
            throw new FileNotFoundException("Unsupported sticker asset request");
        }
        java.util.List<String> s = uri.getPathSegments();
        if (s.size() != 3 || !"stickers_asset".equals(s.get(0))) {
            throw new FileNotFoundException("Expected stickers_asset/{pack_id}/{file_name}");
        }
        int p = packIndex(s.get(1));
        if (p < 0) throw new FileNotFoundException("Unknown sticker pack");
        String name = s.get(2);
        int index;
        if ("tray.webp".equals(name)) {
            index = p * 25;
        } else {
            if (!name.matches("[0-9]{3}\\.webp")) throw new FileNotFoundException("Invalid sticker filename");
            try { index = Integer.parseInt(name.substring(0, 3)); }
            catch (NumberFormatException e) { throw new FileNotFoundException("Invalid sticker filename"); }
            if (index < p * 25 || index >= (p + 1) * 25) throw new FileNotFoundException("Sticker does not belong to pack");
        }
        try {
            return ParcelFileDescriptor.open(stickerFile(index), ParcelFileDescriptor.MODE_READ_ONLY);
        } catch (FileNotFoundException e) {
            throw e;
        } catch (Exception e) {
            FileNotFoundException error = new FileNotFoundException("Could not create sticker: " + e.getMessage());
            error.initCause(e);
            throw error;
        }
    }

    @Override public String getType(Uri uri) { return "image/webp"; }
    @Override public Uri insert(Uri uri, ContentValues values) { return null; }
    @Override public int delete(Uri uri, String selection, String[] selectionArgs) { return 0; }
    @Override public int update(Uri uri, ContentValues values, String selection, String[] selectionArgs) { return 0; }
}