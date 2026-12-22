package com.claybrawl.mayhem;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

/** The game's own web build, shown full screen. Its files come out of the app (assets/www); only online play uses the network. */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";      // reserved for this use, never a real site
    private WebView web;
    private long lastBack;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        start();
    }

    private void start() {
        web = new WebView(this);
        web.setBackgroundColor(0xff9fd3f2);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Bridge(), "App");
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new Files());
        setContentView(web);
        web.loadUrl("https://" + HOST + "/index.html");
    }

    private class Files extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (!HOST.equals(u.getHost())) return null;
            String p = u.getPath() == null ? "" : u.getPath();
            Map<String, String> h = new HashMap<>();
            h.put("Cache-Control", "no-store");
            try {
                WebResourceResponse a = new WebResourceResponse(type(p), text(p) ? "utf-8" : null, getAssets().open("www" + p));
                a.setResponseHeaders(h);
                return a;
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", h, new ByteArrayInputStream(new byte[0]));
            }
        }

        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            return !HOST.equals(r.getUrl().getHost());                    // the game never leaves its own page
        }

        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            ((android.view.ViewGroup) v.getParent()).removeView(v);       // out of memory: start the game again, do not crash
            v.destroy();
            start();
            return true;
        }
    }

    private static boolean text(String p) { return p.endsWith(".html") || p.endsWith(".js") || p.endsWith(".css") || p.endsWith(".json"); }

    private static String type(String p) {
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js")) return "text/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".json")) return "application/json";
        if (p.endsWith(".wasm")) return "application/wasm";
        if (p.endsWith(".ogg")) return "audio/ogg";
        if (p.endsWith(".glb")) return "model/gltf-binary";
        return "application/octet-stream";
    }

    private class Bridge {
        /** SEND THE LINK: Android's own share sheet */
        @JavascriptInterface public void share(final String text) {
            runOnUiThread(() -> startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), null)));
        }
    }

    /** back = the game's own menu (the Escape key); twice quickly = out */
    @SuppressWarnings("deprecation") @Override public void onBackPressed() {
        long now = SystemClock.uptimeMillis();
        if (now - lastBack < 1800) { finish(); return; }
        lastBack = now;
        Toast.makeText(this, "Back again to exit", Toast.LENGTH_SHORT).show();
        web.evaluateJavascript("for (const [t, ms] of [['keydown', 0], ['keyup', 120]]) setTimeout(() => window.dispatchEvent(new KeyboardEvent(t, { code: 'Escape', key: 'Escape', bubbles: true })), ms)", null);
    }

    @SuppressWarnings("deprecation") @Override public void onWindowFocusChanged(boolean on) {
        super.onWindowFocusChanged(on);
        if (on) getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override protected void onPause() { super.onPause(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
