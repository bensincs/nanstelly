package io.github.bensincs.nanstelly;

import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Collections;

/** Hands the app its own files, and makes its provider calls from this device. There is no server of ours in between. */
final class Fetch {
    /** Reserved by Android for exactly this; it never resolves on the internet. */
    static final String HOME = "https://appassets.androidplatform.net/";
    static final String AGENT = "NansTelly/0.2 (Android)";

    static WebResourceResponse answer(AssetManager files, WebResourceRequest request) {
        Uri u = request.getUrl();
        if (!"appassets.androidplatform.net".equals(u.getHost())) return null;   // pictures load normally
        String path = u.getPath();
        if ("/x".equals(path)) return "GET".equals(request.getMethod()) ? remote(u.getQueryParameter("u")) : fail(405);
        path = path == null || path.equals("/") ? "index.html" : path.substring(1);
        try { return new WebResourceResponse(type(path), "utf-8", files.open(path)); } catch (Exception e) { return fail(404); }
    }

    private static WebResourceResponse remote(String address) {
        try {
            for (int hop = 0; hop < 6; hop++) {
                URL url = new URL(address);
                if (!url.getProtocol().equals("http") && !url.getProtocol().equals("https")) return fail(400);
                HttpURLConnection c = (HttpURLConnection) url.openConnection();
                c.setConnectTimeout(12000); c.setReadTimeout(30000); c.setInstanceFollowRedirects(false); c.setRequestProperty("User-Agent", AGENT);
                int code = c.getResponseCode();
                String next = c.getHeaderField("Location");
                if (code >= 300 && code < 400) { c.disconnect(); if (next == null) return fail(502); address = new URL(url, next).toString(); continue; }   // Java will not hop from http to https by itself
                InputStream body = code >= 400 ? c.getErrorStream() : c.getInputStream();
                return new WebResourceResponse("application/json", "utf-8", code, code >= 400 ? "Trouble" : "OK", Collections.singletonMap("Cache-Control", "no-store"), body == null ? empty() : body);
            }
        } catch (Exception e) { /* said below, without the address, which holds the password */ }
        return fail(599);
    }

    private static WebResourceResponse fail(int code) { return new WebResourceResponse("text/plain", "utf-8", code, "Trouble", Collections.<String, String>emptyMap(), empty()); }
    private static InputStream empty() { return new ByteArrayInputStream(new byte[0]); }
    private static String type(String p) { return p.endsWith(".html") ? "text/html" : p.endsWith(".js") ? "text/javascript" : p.endsWith(".css") ? "text/css" : p.endsWith(".webp") ? "image/webp" : p.endsWith(".woff2") ? "font/woff2" : "application/octet-stream"; }
}
