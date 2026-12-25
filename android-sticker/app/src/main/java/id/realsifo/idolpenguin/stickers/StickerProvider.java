package id.realsifo.idolpenguin.stickers;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.UriMatcher;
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
    private static final String[] PACK_IDS={"idol_penguin_01","idol_penguin_02","idol_penguin_03","idol_penguin_04"};
    private static final String[] PACK_NAMES={"Reaksi & Salam","Karakter","FOSS & GNU/Linux","Komunitas & Privasi"};
    private static final String[] EMOJIS={"👋","😀","❤️","🐧","🐧"};
    private static final String[] WORDS={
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
    @Override public boolean onCreate() { base=new File(getContext().getFilesDir(),"stickers"); base.mkdirs(); return true; }
    private File stickerFile(int index) throws Exception {
        File f=new File(base,String.format(Locale.US,"%03d.webp",index));
        if(f.exists()) return f;
        Bitmap b=Bitmap.createBitmap(512,512,Bitmap.Config.ARGB_8888);
        Canvas c=new Canvas(b); Paint p=new Paint(3);
        p.setColor(Color.rgb(75+(index*37)%150,90+(index*19)%130,150+(index*13)%100));
        c.drawRoundRect(new RectF(18,18,494,494),72,72,p);
        p.setColor(Color.WHITE); p.setTextAlign(Paint.Align.CENTER); p.setTypeface(Typeface.create("sans-serif-rounded",Typeface.BOLD));
        p.setTextSize(150); c.drawText(index%5==4?"🐧":(index%5==0?"🐧":(index%5==1?"💜":(index%5==2?"🐧":"✨"))),256,245,p);
        p.setTextSize(42); c.drawText(WORDS[index],256,365,p);
        FileOutputStream out=new FileOutputStream(f);
        b.compress(Bitmap.CompressFormat.WEBP,88,out); out.close(); b.recycle(); return f;
    }
    private int packStart(String id) { for(int i=0;i<4;i++) if(PACK_IDS[i].equals(id)) return i*25; return 0; }
    @Override public Cursor query(Uri uri,String[] projection,String selection,String[] args,String sort) {
        String path=uri.getPath(); MatrixCursor c;
        if(path.endsWith("/metadata")) {
            c=new MatrixCursor(new String[]{"identifier","name","publisher","tray_image","image_data_version","avoid_cache","animated_sticker_pack"});
            for(int i=0;i<4;i++) c.addRow(new Object[]{PACK_IDS[i],PACK_NAMES[i],"REALSIFO DIARY","tray.webp","1",0,0});
            return c;
        }
        if(path.contains("/metadata/")) {
            String id=uri.getLastPathSegment(); int i=0; for(;i<4;i++) if(PACK_IDS[i].equals(id)) break; if(i>3)return null;
            c=new MatrixCursor(new String[]{"identifier","name","publisher","tray_image","image_data_version","avoid_cache","animated_sticker_pack"});
            c.addRow(new Object[]{PACK_IDS[i],PACK_NAMES[i],"REALSIFO DIARY","tray.webp","1",0,0}); return c;
        }
        if(path.contains("/stickers/")) {
            String id=uri.getLastPathSegment(); int start=packStart(id);
            c=new MatrixCursor(new String[]{"identifier","emojis","image_file"});
            for(int i=start;i<start+25;i++) c.addRow(new Object[]{String.valueOf(i),EMOJIS[i%EMOJIS.length],String.format(Locale.US,"%03d.webp",i)});
            return c;
        }
        return null;
    }
    @Override public ParcelFileDescriptor openFile(Uri uri,String mode) throws FileNotFoundException {
        try {
            String name=uri.getLastPathSegment();
            if("tray.webp".equals(name)) name="000.webp";
            int index=Integer.parseInt(name.replace(".webp",""));
            return ParcelFileDescriptor.open(stickerFile(index),ParcelFileDescriptor.MODE_READ_ONLY);
        } catch(Exception e) { throw new FileNotFoundException(e.toString()); }
    }
    @Override public String getType(Uri uri) { return "image/webp"; }
    @Override public Uri insert(Uri u,ContentValues v){return null;}
    @Override public int delete(Uri u,String s,String[] a){return 0;}
    @Override public int update(Uri u,ContentValues v,String s,String[] a){return 0;}
}
