package kite.maths;

import android.app.Activity;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import java.util.Locale;

/** Offline maths game: shows the bundled page full screen. No internet permission. */
public class Main extends Activity {
    private WebView web;
    private TextToSpeech tts;
    private volatile boolean ready;

    /** WebView has no speech of its own, so the page speaks through this. */
    class Voice {
        @JavascriptInterface public void say(String t) { if (ready) tts.speak(t, TextToSpeech.QUEUE_FLUSH, null, "k"); }
        @JavascriptInterface public void stop() { if (ready) tts.stop(); }
    }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        tts = new TextToSpeech(this, s -> { if (s == TextToSpeech.SUCCESS) { tts.setLanguage(Locale.UK); ready = true; } });
        web = new WebView(this);
        WebSettings w = web.getSettings();
        w.setJavaScriptEnabled(true);
        w.setDomStorageEnabled(true);
        w.setMediaPlaybackRequiresUserGesture(false);
        w.setTextZoom(100);
        web.addJavascriptInterface(new Voice(), "KiteVoice");
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
    }
    @Override public void onBackPressed() {
        web.evaluateJavascript("(function(){var b=document.querySelector('[data-go=home]');if(b){b.click();return 1}return 0})()",
            r -> { if (!"1".equals(r)) finish(); });
    }
    @Override protected void onPause() { super.onPause(); if (ready) tts.stop(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() { tts.shutdown(); web.destroy(); super.onDestroy(); }
}
