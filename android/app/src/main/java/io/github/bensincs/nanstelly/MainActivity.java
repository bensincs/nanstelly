package io.github.bensincs.nanstelly;

import android.app.Activity;
import android.app.UiModeManager;
import android.content.Context;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Color;
import android.media.AudioManager;
import android.os.Build;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.view.inputmethod.InputMethodManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import org.json.JSONObject;

/** The picture sits underneath, the shared app sits on top with a see-through background. */
public class MainActivity extends Activity {
    private WebView web;
    private Player player;
    private Remote remote;
    private String phones = "";   // the key phones must have, when they are let in at all

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().setBackgroundDrawable(null);   // everything is covered already, and painting it twice costs a small TV dearly
        FrameLayout box = new FrameLayout(this); box.setBackgroundColor(Color.BLACK);   // the bars around a widescreen film
        player = new Player(this, json -> web.evaluateJavascript("window.nanEvent&&nanEvent(" + json + ")", null));
        remote = new Remote(getAssets(), (id, body) -> runOnUiThread(() -> web.evaluateJavascript("window.nanPhone?nanPhone(" + id + "," + JSONObject.quote(body) + "):0", null)));
        Update.listen(json -> runOnUiThread(() -> web.evaluateJavascript("window.nanUpdate&&nanUpdate(" + json + ")", null)));
        box.addView(player.view, fill());
        View cover = new View(this); cover.setBackgroundColor(0xFF030D2B); box.addView(cover, fill());   // until the page has something to show, rather than black
        web = new WebView(this);
        box.addView(web, fill());
        setContentView(box);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setTextZoom(100);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);   // channel logos are often plain http
        web.setBackgroundColor(Color.TRANSPARENT); web.setOverScrollMode(View.OVER_SCROLL_NEVER); web.setVerticalScrollBarEnabled(false);
        if (Build.VERSION.SDK_INT >= 26) web.setDefaultFocusHighlightEnabled(false);
        web.addJavascriptInterface(new Bridge(), "NanNative");
        web.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView v, String url) { v.postDelayed(() -> cover.setVisibility(View.GONE), 150); }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return Fetch.answer(getAssets(), r); }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return true; }   // the app never wanders off anywhere
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; }   // short of memory: start again rather than crash
        });
        web.loadUrl(Fetch.HOME);
        web.requestFocus();
    }

    private static ViewGroup.LayoutParams fill() { return new FrameLayout.LayoutParams(-1, -1); }

    @Override public boolean dispatchKeyEvent(KeyEvent e) {
        String k;
        switch (e.getKeyCode()) {
            case KeyEvent.KEYCODE_BACK: k = "back"; break;
            case KeyEvent.KEYCODE_MENU: k = "menu"; break;
            case KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE: case KeyEvent.KEYCODE_MEDIA_PLAY: case KeyEvent.KEYCODE_MEDIA_PAUSE: k = "playpause"; break;
            case KeyEvent.KEYCODE_MEDIA_FAST_FORWARD: k = "ff"; break;
            case KeyEvent.KEYCODE_MEDIA_REWIND: k = "rw"; break;
            case KeyEvent.KEYCODE_CHANNEL_UP: k = "ch+"; break;
            case KeyEvent.KEYCODE_CHANNEL_DOWN: k = "ch-"; break;
            default: return super.dispatchKeyEvent(e);
        }
        boolean twice = k.equals("back") || k.equals("menu") || k.equals("playpause");
        if (k.equals("back") ? e.getAction() == KeyEvent.ACTION_UP && !e.isCanceled() : e.getAction() == KeyEvent.ACTION_DOWN && !(twice && e.getRepeatCount() > 0)) web.evaluateJavascript("window.nanKey&&nanKey('" + k + "')", null);
        return true;
    }

    @Override protected void onStop() { super.onStop(); remote.close(); player.sleep(); web.onPause(); }
    @Override protected void onStart() { super.onStart(); web.onResume(); player.wake(); if (!phones.isEmpty()) remote.open(phones); }
    @Override protected void onDestroy() { super.onDestroy(); remote.close(); player.release(); web.destroy(); }

    /** Everything the shared app can ask of this device. */
    private final class Bridge {
        @JavascriptInterface public boolean isTv() {
            return ((UiModeManager) getSystemService(Context.UI_MODE_SERVICE)).getCurrentModeType() == Configuration.UI_MODE_TYPE_TELEVISION
                || getPackageManager().hasSystemFeature("amazon.hardware.fire_tv") || !getPackageManager().hasSystemFeature(PackageManager.FEATURE_TOUCHSCREEN);
        }
        @JavascriptInterface public String name() { return Build.MODEL; }
        @JavascriptInterface public void keyboard() { runOnUiThread(() -> { if (!web.hasFocus()) web.requestFocus(); ((InputMethodManager) getSystemService(INPUT_METHOD_SERVICE)).showSoftInput(web, InputMethodManager.SHOW_IMPLICIT); }); }
        @JavascriptInterface public void hideKeyboard() { runOnUiThread(() -> ((InputMethodManager) getSystemService(INPUT_METHOD_SERVICE)).hideSoftInputFromWindow(web.getWindowToken(), 0)); }
        @JavascriptInterface public void open(String url, double start, boolean live) { runOnUiThread(() -> { full(true); player.open(url, start, live); }); }
        /** Puts the picture in part of the screen, given as fractions of it. The stream is not touched. */
        @JavascriptInterface public void place(double x, double y, double w, double h) { runOnUiThread(() -> {
            boolean all = w >= 1 && h >= 1; int W = web.getWidth(), H = web.getHeight(); FrameLayout.LayoutParams p = new FrameLayout.LayoutParams(all ? -1 : (int) Math.round(w * W), all ? -1 : (int) Math.round(h * H));
            if (!all) { p.leftMargin = (int) Math.round(x * W); p.topMargin = (int) Math.round(y * H); } player.view.setLayoutParams(p);
        }); }
        @JavascriptInterface public void close() { runOnUiThread(() -> { player.close(); full(false); }); }
        @JavascriptInterface public void play() { runOnUiThread(() -> player.exo.play()); }
        @JavascriptInterface public void pause() { runOnUiThread(() -> player.exo.pause()); }
        @JavascriptInterface public void match(boolean on) { runOnUiThread(() -> player.match(on)); }
        @JavascriptInterface public void seek(double t) { runOnUiThread(() -> player.exo.seekTo((long) (t * 1000))); }
        @JavascriptInterface public void track(String type, String id) { runOnUiThread(() -> player.track(type, id)); }
        /** Lets phones in with this key and gives the address to show them, or with no key shuts the door. */
        @JavascriptInterface public String phones(String secret) { phones = secret == null ? "" : secret; if (phones.isEmpty()) { remote.close(); return ""; } return remote.open(phones); }
        @JavascriptInterface public void answer(int id, String body) { remote.answer(id, body); }
        @JavascriptInterface public boolean canUpdate() { return Update.allowed(MainActivity.this); }
        @JavascriptInterface public void allowUpdates() { runOnUiThread(() -> Update.permit(MainActivity.this)); }
        @JavascriptInterface public void update(String url, String sum) { Update.start(getApplicationContext(), url, sum); }
        @JavascriptInterface public void volume(int by) { ((AudioManager) getSystemService(Context.AUDIO_SERVICE)).adjustStreamVolume(AudioManager.STREAM_MUSIC, by > 0 ? AudioManager.ADJUST_RAISE : AudioManager.ADJUST_LOWER, AudioManager.FLAG_SHOW_UI); }
        @JavascriptInterface public void leave() { runOnUiThread(MainActivity.this::finish); }
    }

    private void full(boolean on) {
        if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().getDecorView().setSystemUiVisibility(on ? View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY : 0);
    }
}
