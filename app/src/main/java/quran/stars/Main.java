package quran.stars;

import android.app.Activity;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Quran learning app: shows the bundled page; plays recitation, keeping each file on the phone after its first download. */
public class Main extends Activity {
    private WebView web;
    private MediaPlayer player;
    private int ticket;
    private final ExecutorService now = Executors.newSingleThreadExecutor();
    private final ExecutorService ahead = Executors.newSingleThreadExecutor();

    /** Only the two recitation hosts; the file name on disk comes from the address path. */
    private File local(String url) throws Exception {
        URL u = new URL(url);
        String h = u.getHost();
        if (!"https".equals(u.getProtocol()) || !("everyayah.com".equals(h) || "audio.qurancdn.com".equals(h))) throw new Exception("host");
        File dir = new File(getFilesDir(), "audio");
        dir.mkdirs();
        return new File(dir, u.getPath().replaceAll("[^A-Za-z0-9_.-]", "_"));
    }
    private File fetch(String url) throws Exception {
        File f = local(url);
        if (f.length() > 0) return f;
        File part = File.createTempFile("get", ".part", getCacheDir());
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        try {
            c.setConnectTimeout(12000);
            c.setReadTimeout(20000);
            if (c.getResponseCode() != 200) throw new Exception("http " + c.getResponseCode());
            String type = String.valueOf(c.getContentType());
            if (type.startsWith("text/")) throw new Exception("not audio");
            long want = c.getContentLength(), got = 0;
            try (InputStream in = c.getInputStream(); FileOutputStream out = new FileOutputStream(part)) {
                byte[] b = new byte[16384];
                int n;
                while ((n = in.read(b)) > 0) { out.write(b, 0, n); got += n; }
            }
            if (got == 0 || (want > 0 && got != want)) throw new Exception("incomplete");
            if (f.length() == 0 && !part.renameTo(f)) throw new Exception("save");
            return f;
        } finally {
            part.delete();
            c.disconnect();
        }
    }
    private void tell(int t, boolean ok, int ms) {
        runOnUiThread(() -> { if (t == ticket && web != null) web.evaluateJavascript("window.hifzAudio(" + ok + "," + ms + ")", null); });
    }
    private void quiet() {
        ticket++;
        if (player != null) { player.release(); player = null; }
    }
    private void start(int t, File f) {
        if (t != ticket) return;
        try {
            MediaPlayer p = new MediaPlayer();
            player = p;
            p.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
            p.setDataSource(f.getPath());
            p.setOnCompletionListener(m -> tell(t, true, m.getDuration()));
            p.setOnErrorListener((m, a, b) -> { f.delete(); tell(t, false, 0); return true; });
            p.prepare();
            p.start();
        } catch (Exception e) { f.delete(); tell(t, false, 0); }
    }

    class Audio {
        @JavascriptInterface public void play(String url) {
            runOnUiThread(() -> {
                quiet();
                int t = ticket;
                now.execute(() -> {
                    try { File f = fetch(url); runOnUiThread(() -> start(t, f)); }
                    catch (Exception e) { tell(t, false, 0); }
                });
            });
        }
        @JavascriptInterface public void stop() { runOnUiThread(Main.this::quiet); }
        @JavascriptInterface public void prefetch(String urls) {
            for (String u : urls.split("\n")) ahead.execute(() -> { try { fetch(u); } catch (Exception ignored) { } });
        }
        @JavascriptInterface public void share(String text) {
            runOnUiThread(() -> startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), "Share backup")));
        }
    }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        WebSettings w = web.getSettings();
        w.setJavaScriptEnabled(true);
        w.setDomStorageEnabled(true);
        w.setMediaPlaybackRequiresUserGesture(false);
        w.setTextZoom(100);
        web.addJavascriptInterface(new Audio(), "HifzAudio");
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
    }
    @Override public void onBackPressed() {
        web.evaluateJavascript("window.hifzBack?window.hifzBack():0", r -> { if (!"1".equals(r)) finish(); });
    }
    @Override protected void onPause() { super.onPause(); web.evaluateJavascript("window.hifzStop&&window.hifzStop()", null); quiet(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() { quiet(); now.shutdownNow(); ahead.shutdownNow(); web.destroy(); web = null; super.onDestroy(); }
}
