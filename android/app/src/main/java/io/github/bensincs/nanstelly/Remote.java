package io.github.bensincs.nanstelly;

import android.content.res.AssetManager;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Collections;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.SynchronousQueue;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * A very small web server for the phone remote. It hands a phone one page, and passes what the phone asks to the shared app, which decides what to do.
 * Only devices on the same network are answered, and nothing is passed on without the code from the picture on the TV.
 */
final class Remote {
    interface Ask { void json(int id, String body); }
    static final int PORT = 8787;
    private static final int MOST = 16 * 1024;
    private final AssetManager files;
    private final Ask ask;
    private final Map<Integer, Reply> waiting = new ConcurrentHashMap<>();
    private final AtomicInteger next = new AtomicInteger();
    private ServerSocket door;
    private ExecutorService hands;
    private volatile String key = "";

    private static final class Reply { String body; }

    Remote(AssetManager files, Ask ask) { this.files = files; this.ask = ask; }

    /** Opens up with this key, or changes the key if already open. Gives the address for a phone, or nothing when there is no home network. */
    synchronized String open(String secret) {
        if (secret == null || secret.length() < 16) return "";
        key = secret;
        if (door == null) {
            try { door = new ServerSocket(PORT, 16); } catch (IOException taken) { try { door = new ServerSocket(0, 16); } catch (IOException e) { return ""; } }
            hands = new ThreadPoolExecutor(0, 12, 20, TimeUnit.SECONDS, new SynchronousQueue<>());
            final ServerSocket mine = door; final ExecutorService crew = hands;
            Thread t = new Thread(() -> {
                while (!mine.isClosed()) try { Socket s = mine.accept(); try { crew.execute(() -> serve(s)); } catch (Exception full) { s.close(); } } catch (IOException e) { /* closed, or a caller that went away */ }
            }, "phone-remote"); t.setDaemon(true); t.start();
        }
        String ip = address(); return ip.isEmpty() ? "" : "http://" + ip + ":" + door.getLocalPort() + "/";
    }

    synchronized void close() {
        if (door == null) return;
        try { door.close(); } catch (IOException e) { /* closed is closed */ }
        door = null; hands.shutdownNow(); waiting.clear();
    }

    void answer(int id, String body) { Reply r = waiting.get(id); if (r != null) synchronized (r) { r.body = body; r.notifyAll(); } }

    private void serve(Socket s) {
        try (Socket socket = s) {
            s.setSoTimeout(8000); InetAddress from = s.getInetAddress();
            if (!(from.isSiteLocalAddress() || from.isLoopbackAddress() || from.isLinkLocalAddress())) return;
            InputStream in = s.getInputStream(); String first = line(in); String[] q = first.split(" "); if (q.length < 2) return;
            int size = 0; String code = "", host = "", l;
            for (int n = 0; n < 60 && !(l = line(in)).isEmpty(); n++) {
                int at = l.indexOf(':'); if (at < 0) continue; String k = l.substring(0, at).trim().toLowerCase(java.util.Locale.US), v = l.substring(at + 1).trim();
                if (k.equals("content-length")) try { size = Integer.parseInt(v); } catch (NumberFormatException e) { size = -1; } else if (k.equals("x-nan")) code = v; else if (k.equals("host")) host = v;
            }
            // Reached by number only: a website that points its own name at this address gets nowhere.
            if (!host.matches("(\\d{1,3}(\\.\\d{1,3}){3}|localhost)(:\\d+)?")) { say(s, 403, "text/plain", new byte[0]); return; }
            String path = q[1].split("\\?")[0];
            if (q[0].equals("POST") && path.equals("/ask")) {
                if (size < 0 || size > MOST) { say(s, 413, "text/plain", new byte[0]); return; }
                byte[] body = new byte[size]; for (int got = 0, n; got < size; got += n) { n = in.read(body, got, size - got); if (n < 0) return; }
                if (!MessageDigest.isEqual(code.getBytes(StandardCharsets.UTF_8), key.getBytes(StandardCharsets.UTF_8))) { Thread.sleep(400); say(s, 403, "application/json", "{}".getBytes(StandardCharsets.UTF_8)); return; }
                int id = next.incrementAndGet(); Reply r = new Reply(); waiting.put(id, r);
                try {
                    synchronized (r) { ask.json(id, new String(body, StandardCharsets.UTF_8)); long until = System.currentTimeMillis() + 40000, left; while (r.body == null && (left = until - System.currentTimeMillis()) > 0) r.wait(left); }
                    say(s, r.body == null ? 504 : 200, "application/json", (r.body == null ? "{}" : r.body).getBytes(StandardCharsets.UTF_8));
                } finally { waiting.remove(id); }
                return;
            }
            String file = path.equals("/") ? "phone.html" : path.substring(1);
            if (!q[0].equals("GET") || !file.matches("phone\\.(html|js|css)|phone-icon\\.png|figtree-\\d+\\.woff2")) { say(s, 404, "text/plain", new byte[0]); return; }
            try (InputStream f = files.open(file)) { ByteArrayOutputStream all = new ByteArrayOutputStream(); byte[] b = new byte[16384]; for (int n; (n = f.read(b)) > 0; ) all.write(b, 0, n); say(s, 200, type(file), all.toByteArray()); }
        } catch (Exception e) { /* the phone went away */ }
    }

    private static String line(InputStream in) throws IOException {
        StringBuilder s = new StringBuilder(); for (int c; (c = in.read()) >= 0 && c != '\n'; ) { if (s.length() > 4000) throw new IOException("too long"); if (c != '\r') s.append((char) c); } return s.toString();
    }

    private static void say(Socket s, int code, String type, byte[] body) throws IOException {
        OutputStream o = s.getOutputStream();
        o.write(("HTTP/1.1 " + code + (code == 200 ? " OK" : " No") + "\r\nContent-Type: " + type + "\r\nContent-Length: " + body.length + "\r\nCache-Control: no-store\r\nReferrer-Policy: no-referrer\r\nX-Content-Type-Options: nosniff\r\nX-Frame-Options: DENY\r\n"
            + "Content-Security-Policy: default-src 'self'; img-src * data:; style-src 'self' 'unsafe-inline'\r\nConnection: close\r\n\r\n").getBytes(StandardCharsets.US_ASCII));
        o.write(body); o.flush();
    }

    private static String type(String f) { return f.endsWith(".html") ? "text/html; charset=utf-8" : f.endsWith(".js") ? "text/javascript; charset=utf-8" : f.endsWith(".css") ? "text/css; charset=utf-8" : f.endsWith(".png") ? "image/png" : "font/woff2"; }

    /** This device's address at home. A VPN has one too, which is no use to a phone. */
    private static String address() {
        String spare = "";
        try {
            for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!n.isUp() || n.isLoopback() || n.isPointToPoint() || n.getName().matches("(tun|ppp|wg|tap|rmnet|dummy).*")) continue;
                for (InetAddress a : Collections.list(n.getInetAddresses())) if (a instanceof Inet4Address && a.isSiteLocalAddress()) { if (n.getName().matches("(wlan|eth).*")) return a.getHostAddress(); spare = a.getHostAddress(); }
            }
        } catch (Exception e) { /* no network */ }
        return spare;
    }
}
