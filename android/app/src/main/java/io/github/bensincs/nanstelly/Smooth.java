package io.github.bensincs.nanstelly;

import android.app.Activity;
import android.os.Build;
import android.view.Display;
import android.view.WindowManager;
import java.util.Arrays;

/**
 * Makes the screen keep time with the picture. British television is 25 or 50 pictures a second and films are 24, and a screen showing 60 has to hold some longer than others, which looks jerky.
 * The rate is measured from the pictures themselves, because streams often do not say, or say it wrongly.
 */
final class Smooth {
    private static final double[] RATES = { 24000 / 1001.0, 24, 25, 30000 / 1001.0, 30, 50, 60000 / 1001.0, 60 };
    private final long[] gaps = new long[48];
    private int count;
    private long last = Long.MIN_VALUE, first, span;
    private double rate;

    void reset() { count = 0; last = Long.MIN_VALUE; rate = 0; span = 0; }
    double rate() { return rate; }

    /** Each picture's time, in order. Answers true once, when the rate is first known. */
    boolean frame(long us) {
        if (rate > 0) return false;
        long gap = us - last; boolean steady = last != Long.MIN_VALUE && gap > 8000 && gap < 90000;
        if (!steady) { count = 0; span = 0; last = us; return false; }
        gaps[count % gaps.length] = gap; span += gap; count++; last = us; if (count < gaps.length) return false;
        rate = nearest(gaps, span); if (rate == 0) { count = 0; span = 0; } return rate > 0;
    }

    /** The real rate behind these gaps, or 0 if they do not fit one. Dropped pictures leave double gaps, so the middle one decides and the average of ones like it settles 23.976 from 24. */
    static double nearest(long[] gaps, long span) {
        long[] s = gaps.clone(); Arrays.sort(s); double mid = s[s.length / 2], sum = 0; int n = 0; for (long g : gaps) if (Math.abs(g - mid) < mid * .2) { sum += g; n++; }
        if (n < gaps.length * 2 / 3) return 0; double fps = 1e6 / (sum / n), best = 0; for (double r : RATES) if (Math.abs(r - fps) < Math.abs(best - fps)) best = r; return Math.abs(best - fps) / fps < .02 ? best : 0;
    }

    /** Which of the screen's rates suits this one: a whole number of times as fast, the closest fit, and the fastest of those. -1 if the one in use is as good as any, give or take one picture in half a minute. */
    static int pick(float[] rates, int using, double fps) {
        int best = -1; double low = 1; for (int i = 0; i < rates.length; i++) { double e = error(rates[i], fps); if (e < low - 1e-4 || e < low + 1e-4 && best >= 0 && rates[i] > rates[best] + .5) { low = Math.min(low, e); best = i; } }
        return best < 0 || low > .004 || best == using || using >= 0 && error(rates[using], fps) < Math.max(low + 2e-4, .0015) && rates[using] >= rates[best] - .5 ? -1 : best;
    }
    private static double error(double hz, double fps) { long times = Math.round(hz / fps); return times < 1 ? 1 : Math.abs(hz - times * fps) / hz; }

    /** Asks the screen to change, if it can do better. The size never changes, only how often it draws. */
    static boolean match(Activity a, double fps) {
        if (Build.VERSION.SDK_INT < 23) return false; Display d = a.getWindowManager().getDefaultDisplay(); Display.Mode now = d.getMode(), all[] = d.getSupportedModes();
        Display.Mode[] same = Arrays.stream(all).filter(m -> m.getPhysicalWidth() == now.getPhysicalWidth() && m.getPhysicalHeight() == now.getPhysicalHeight()).toArray(Display.Mode[]::new); float[] r = new float[same.length]; int using = -1;
        for (int i = 0; i < same.length; i++) { r[i] = same[i].getRefreshRate(); if (same[i].getModeId() == now.getModeId()) using = i; }
        int to = pick(r, using, fps); if (to < 0) return false; ask(a, same[to].getModeId()); return true;
    }
    /** Menus crawl at 24 a second, so after a film the screen goes back to something quicker. */
    static void hurry(Activity a) { if (Build.VERSION.SDK_INT >= 23 && a.getWindowManager().getDefaultDisplay().getMode().getRefreshRate() < 40) ask(a, 0); }
    static void ask(Activity a, int mode) { if (Build.VERSION.SDK_INT < 23) return; WindowManager.LayoutParams p = a.getWindow().getAttributes(); if (p.preferredDisplayModeId != mode) { p.preferredDisplayModeId = mode; a.getWindow().setAttributes(p); } }
}
