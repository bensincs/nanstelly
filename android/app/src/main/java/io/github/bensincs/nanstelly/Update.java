package io.github.bensincs.nanstelly;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Locale;

/** Fetches a new version from the project's own releases, checks it is the file it says it is, and asks Android to install it. Android itself refuses anything not signed with the same key. */
final class Update {
    interface Say { void json(String s); }
    private static final String FROM = "https://github.com/bensincs/nanstelly/releases/download/";
    private static Say say = s -> { };
    private static boolean busy;

    /** Android's answer to the install, which arrives separately. */
    public static final class Answer extends BroadcastReceiver {
        @Override public void onReceive(Context c, Intent i) {
            int s = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
            if (s == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                Intent confirm = i.getParcelableExtra(Intent.EXTRA_INTENT);
                try { c.startActivity(confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); tell("asking", 100); } catch (Exception e) { tell("failed", 0); }
            } else if (s == PackageInstaller.STATUS_FAILURE_ABORTED) tell("stopped", 0); else if (s != PackageInstaller.STATUS_SUCCESS) tell("failed", 0);
        }
    }

    static void listen(Say s) { say = s; }
    private static void tell(String state, int done) { say.json(String.format(Locale.US, "{\"type\":\"update\",\"state\":\"%s\",\"done\":%d}", state, done)); }
    static boolean allowed(Context c) { return Build.VERSION.SDK_INT < 26 || c.getPackageManager().canRequestPackageInstalls(); }

    /** The page where this app can be allowed to install. Each maker keeps it somewhere else. */
    static void permit(Activity a) {
        Uri me = Uri.parse("package:" + a.getPackageName());
        for (Intent i : new Intent[] { Build.VERSION.SDK_INT >= 26 ? new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, me) : new Intent(Settings.ACTION_SECURITY_SETTINGS), new Intent(Settings.ACTION_SECURITY_SETTINGS), new Intent(Settings.ACTION_SETTINGS) }) try { a.startActivity(i); return; } catch (Exception e) { /* try the next */ }
    }

    static synchronized void start(Context c, String address, String sum) {
        boolean testing = (c.getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0 && address.startsWith("http://localhost:");
        if (busy) return; if (!(address.startsWith(FROM) || testing) || sum == null || !sum.matches("[0-9a-f]{64}")) { tell("failed", 0); return; }
        if (!allowed(c)) { tell("blocked", 0); return; }
        busy = true; new Thread(() -> { try { fetch(c, address, sum); } catch (Exception e) { tell("failed", 0); } finally { busy = false; } }, "update").start();
    }

    private static void fetch(Context c, String address, String sum) throws Exception {
        File f = new File(c.getCacheDir(), "update.apk"); tell("fetching", 0); MessageDigest d = MessageDigest.getInstance("SHA-256"); HttpURLConnection h = null;
        for (int hop = 0; hop < 6; hop++) {
            h = (HttpURLConnection) new URL(address).openConnection(); h.setConnectTimeout(15000); h.setReadTimeout(30000); h.setInstanceFollowRedirects(false); h.setRequestProperty("User-Agent", Fetch.AGENT);
            int code = h.getResponseCode(); String next = h.getHeaderField("Location");
            if (code >= 300 && code < 400 && next != null) { h.disconnect(); URL to = new URL(new URL(address), next); if (!to.getProtocol().equals("https")) throw new Exception("not secure"); address = to.toString(); h = null; continue; }
            if (code != 200) throw new Exception("answer " + code); break;
        }
        if (h == null) throw new Exception("lost");
        long all = h.getContentLength(), got = 0; int told = 0;
        try (InputStream in = h.getInputStream(); OutputStream out = new FileOutputStream(f)) {
            byte[] b = new byte[65536]; for (int n; (n = in.read(b)) > 0; ) { got += n; if (got > 80L << 20) throw new Exception("too big"); d.update(b, 0, n); out.write(b, 0, n); int p = all > 0 ? (int) (got * 100 / all) : 0; if (p >= told + 5) { told = p; tell("fetching", p); } }
        }
        StringBuilder hex = new StringBuilder(); for (byte b : d.digest()) hex.append(String.format(Locale.US, "%02x", b)); if (!hex.toString().equals(sum)) { f.delete(); throw new Exception("not the right file"); }
        PackageInfo p = c.getPackageManager().getPackageArchiveInfo(f.getPath(), 0); if (p == null || !c.getPackageName().equals(p.packageName)) { f.delete(); throw new Exception("not this app"); }
        tell("installing", 100);
        PackageInstaller pi = c.getPackageManager().getPackageInstaller(); PackageInstaller.SessionParams how = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL); how.setAppPackageName(c.getPackageName());
        if (Build.VERSION.SDK_INT >= 31) how.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);   // newer Androids let an app replace itself without a second question
        int id = pi.createSession(how);
        try (PackageInstaller.Session s = pi.openSession(id)) {
            try (InputStream in = new FileInputStream(f); OutputStream out = s.openWrite("app", 0, f.length())) { byte[] b = new byte[65536]; for (int n; (n = in.read(b)) > 0; ) out.write(b, 0, n); s.fsync(out); }
            f.delete(); s.commit(PendingIntent.getBroadcast(c, id, new Intent(c, Answer.class), PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0)).getIntentSender());
        }
    }
}
