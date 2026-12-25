package id.realsifo.idolpenguin.stickers;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.graphics.Color;
import android.view.Gravity;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

public class MainActivity extends Activity {
    private static final String AUTHORITY = "com.whatsapp.stickercontentprovider.idolpenguin";
    private static final String[] IDS = {"idol_penguin_01","idol_penguin_02","idol_penguin_03","idol_penguin_04"};
    private static final String[] TITLES = {"IDOL PENGUIN • Reaksi","IDOL PENGUIN • Karakter","IDOL PENGUIN • FOSS & GNU/Linux","IDOL PENGUIN • Komunitas"};
    @Override public void onCreate(Bundle b) {
        super.onCreate(b);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(28, 48, 28, 24);
        root.setGravity(Gravity.CENTER_HORIZONTAL);
        root.setBackgroundColor(Color.rgb(241,246,255));
        TextView title = new TextView(this);
        title.setText("🐧  IDOL PENGUIN\nREALSIFO DIARY");
        title.setTextColor(Color.rgb(22,45,112)); title.setTextSize(27); title.setGravity(Gravity.CENTER);
        root.addView(title);
        TextView info = new TextView(this);
        info.setText("\n100 stiker • 4 paket WhatsApp\nShila • Realsifo • Silvia • Handoko • Tux\nFOSS • GNU/Linux • Privasi • Komunitas\n");
        info.setTextColor(Color.DKGRAY); info.setTextSize(16); info.setGravity(Gravity.CENTER);
        root.addView(info);
        for (int i=0;i<IDS.length;i++) {
            final String id=IDS[i];
            Button add = new Button(this);
            add.setText("＋ Tambah " + TITLES[i] + " ke WhatsApp");
            add.setAllCaps(false);
            add.setOnClickListener(v -> addPack(id));
            root.addView(add, new LinearLayout.LayoutParams(-1, -2));
        }
        TextView foot = new TextView(this);
        foot.setText("\nDibuat untuk REALSIFO DIARY • Sticker Pack");
        foot.setTextColor(Color.GRAY); foot.setGravity(Gravity.CENTER);
        root.addView(foot);
        setContentView(root);
    }
    private void addPack(String id) {
        try {
            Intent intent = new Intent("com.whatsapp.intent.action.ENABLE_STICKER_PACK");
            intent.putExtra("sticker_pack_id", id);
            intent.putExtra("sticker_pack_authority", AUTHORITY);
            intent.putExtra("sticker_pack_name", "IDOL PENGUIN");
            startActivity(intent);
        } catch (Exception e) {
            Toast.makeText(this, "WhatsApp belum terpasang atau tidak mendukung penambahan stiker.", Toast.LENGTH_LONG).show();
        }
    }
}
