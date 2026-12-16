package sj.cmt.plan;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import androidx.browser.customtabs.CustomTabColorSchemeParams;
import androidx.browser.customtabs.CustomTabsIntent;

/** Supervisor app: SJ CMT Team Plan (Apps Script web app) ko Chrome Custom Tab mein kholta hai, phone ke Google account ke saath. */
public class Main extends Activity {
    static final String URL = "https://script.google.com/macros/s/AKfycbxJK_ZZAqmjIWTk_MuLtMgWst07z-D_JXVOR-phupaSDs37XVt07fHS_rscrR7285ny/exec";

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        Uri u = Uri.parse(URL);
        try {
            CustomTabsIntent t = new CustomTabsIntent.Builder()
                .setDefaultColorSchemeParams(new CustomTabColorSchemeParams.Builder().setToolbarColor(Color.parseColor("#1F4E78")).build())
                .setShowTitle(true)
                .build();
            t.launchUrl(this, u);
        } catch (Exception e) {
            try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
        }
        finish();
    }
}
