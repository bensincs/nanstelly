package io.github.bensincs.nanstelly;

import android.content.Context;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import androidx.annotation.OptIn;
import androidx.media3.common.AudioAttributes;
import androidx.media3.common.C;
import androidx.media3.common.Format;
import androidx.media3.common.MediaItem;
import androidx.media3.common.MimeTypes;
import androidx.media3.common.PlaybackException;
import androidx.media3.common.TrackSelectionOverride;
import androidx.media3.common.Tracks;
import androidx.media3.common.util.UnstableApi;
import androidx.media3.datasource.DefaultHttpDataSource;
import androidx.media3.datasource.HttpDataSource;
import androidx.media3.exoplayer.DefaultLoadControl;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.exoplayer.analytics.AnalyticsListener;
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory;
import androidx.media3.exoplayer.upstream.DefaultLoadErrorHandlingPolicy;
import androidx.media3.extractor.DefaultExtractorsFactory;
import androidx.media3.extractor.ts.DefaultTsPayloadReaderFactory;
import androidx.media3.ui.PlayerView;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/** ExoPlayer with no controls of its own. It reports to the shared app, which decides what to do. */
@OptIn(markerClass = UnstableApi.class)
final class Player {
    interface Say { void json(String s); }
    final PlayerView view;
    final ExoPlayer exo;
    private final Say say;
    private final Handler clock = new Handler(Looper.getMainLooper());
    private String url;
    private boolean live, slept, matching = true;
    private final Smooth smooth = new Smooth();
    private final android.app.Activity home;
    private int dropped, shown, ticks;

    Player(android.app.Activity c, Say say) {
        this.say = say; home = c;
        DefaultHttpDataSource.Factory http = new DefaultHttpDataSource.Factory().setUserAgent(Fetch.AGENT).setAllowCrossProtocolRedirects(true).setConnectTimeoutMs(12000).setReadTimeoutMs(15000);
        DefaultExtractorsFactory formats = new DefaultExtractorsFactory().setTsExtractorFlags(DefaultTsPayloadReaderFactory.FLAG_ALLOW_NON_IDR_KEYFRAMES | DefaultTsPayloadReaderFactory.FLAG_DETECT_ACCESS_UNITS);
        exo = new ExoPlayer.Builder(c, new Ordered(c).setEnableDecoderFallback(true)).setMediaSourceFactory(new DefaultMediaSourceFactory(http, formats).setLoadErrorHandlingPolicy(new DefaultLoadErrorHandlingPolicy() {
                // A refusal will not change its mind in a second, and many logins allow one connection. The shared app does the retrying.
                @Override public long getRetryDelayMsFor(LoadErrorInfo e) { return e.exception instanceof HttpDataSource.InvalidResponseCodeException ? C.TIME_UNSET : super.getRetryDelayMsFor(e); }
            }))
            .setLoadControl(new DefaultLoadControl.Builder().setBufferDurationsMs(15000, 50000, 1000, 2500).build())   // a new channel shows after one second of picture rather than 2.5; if it ever runs dry it waits for more
            .setAudioAttributes(new AudioAttributes.Builder().setUsage(C.USAGE_MEDIA).setContentType(C.AUDIO_CONTENT_TYPE_MOVIE).build(), true).setHandleAudioBecomingNoisy(true).build();
        view = new PlayerView(c);
        view.setUseController(false); view.setPlayer(exo); view.setFocusable(false); view.setShutterBackgroundColor(android.graphics.Color.BLACK);
        view.setVisibility(android.view.View.INVISIBLE);
        exo.addListener(new androidx.media3.common.Player.Listener() {
            @Override public void onPlaybackStateChanged(int s) { state(); if (s == androidx.media3.common.Player.STATE_ENDED) tell("ended", null, null); }
            @Override public void onIsPlayingChanged(boolean on) { state(); }
            @Override public void onPlayerError(PlaybackException e) { if (url != null) tell("error", null, null); }
            @Override public void onTracksChanged(Tracks t) { tracks(t); }
        });
        exo.addAnalyticsListener(new AnalyticsListener() { @Override public void onDroppedVideoFrames(EventTime t, int n, long ms) { dropped += n; } });
        exo.setVideoFrameMetadataListener((us, at, format, media) -> { shown++; if (smooth.frame(us)) { double rate = smooth.rate(); clock.post(() -> known(rate)); } });
        clock.post(new Runnable() { @Override public void run() { if (url != null && exo.isPlaying()) { time(); if (++ticks % 10 == 0) picture(); } clock.postDelayed(this, 1000); } });
    }

    void open(String address, double start, boolean isLive) {
        url = address; live = isLive; slept = false; smooth.reset(); dropped = 0; shown = 0;
        view.setVisibility(android.view.View.VISIBLE);
        MediaItem.Builder m = new MediaItem.Builder().setUri(Uri.parse(address));
        if (address.endsWith(".m3u8")) m.setMimeType(MimeTypes.APPLICATION_M3U8);
        exo.setTrackSelectionParameters(exo.getTrackSelectionParameters().buildUpon().clearOverrides().setTrackTypeDisabled(C.TRACK_TYPE_TEXT, true).build());   // subtitles stay off until asked for
        if (start > 0 && !live) exo.setMediaItem(m.build(), (long) (start * 1000)); else exo.setMediaItem(m.build());
        exo.setPlayWhenReady(true); exo.prepare();
    }
    /** The picture's real speed is known: the screen is asked to keep time with it, and the shared app is told what is being watched. */
    private void known(double rate) { if (url == null) return; if (matching) Smooth.match(home, rate); picture(); }
    void match(boolean on) { matching = on; if (!on) Smooth.ask(home, 0); else if (url != null && smooth.rate() > 0) Smooth.match(home, smooth.rate()); }
    private void picture() { Format f = exo.getVideoFormat(); if (f != null && url != null) say.json(String.format(Locale.US, "{\"type\":\"picture\",\"w\":%d,\"h\":%d,\"fps\":%.3f,\"dropped\":%d,\"shown\":%d}", f.width, f.height, smooth.rate(), dropped, shown)); }
    void close() { if (matching) Smooth.hurry(home); url = null; exo.stop(); exo.clearMediaItems(); view.setVisibility(android.view.View.INVISIBLE); }
    /** Let go of the stream in the background: many logins allow one at a time. */
    void sleep() { if (url == null) return; if (live) { slept = true; exo.stop(); } else exo.pause(); }
    void wake() { if (slept && url != null) { slept = false; exo.seekToDefaultPosition(); exo.prepare(); exo.play(); } }
    void release() { url = null; clock.removeCallbacksAndMessages(null); exo.release(); }

    private void state() {
        if (url == null) return;
        int s = exo.getPlaybackState();
        if (exo.isPlaying()) { tell("state", "state", "playing"); time(); }
        else if (s == androidx.media3.common.Player.STATE_READY && !exo.getPlayWhenReady()) tell("state", "state", "paused");
        else if (s == androidx.media3.common.Player.STATE_BUFFERING) tell("state", "state", "waiting");
    }
    private void time() { long d = exo.getDuration(); say.json(String.format(Locale.US, "{\"type\":\"time\",\"t\":%.1f,\"d\":%.1f}", exo.getCurrentPosition() / 1000.0, d == C.TIME_UNSET ? 0 : d / 1000.0)); }
    private void tell(String type, String k, String v) { say.json("{\"type\":\"" + type + "\"" + (k == null ? "" : ",\"" + k + "\":\"" + v + "\"") + "}"); }

    private void tracks(Tracks t) {
        if (url == null) return;
        if (t.containsType(C.TRACK_TYPE_VIDEO) && !t.isTypeSupported(C.TRACK_TYPE_VIDEO, true)) { tell("error", null, null); return; }   // sound with no picture is no use: another version may suit this TV
        try {
            JSONArray audio = new JSONArray(), subs = new JSONArray();
            for (int i = 0; i < t.getGroups().size(); i++) {
                Tracks.Group g = t.getGroups().get(i);
                if (g.getType() != C.TRACK_TYPE_AUDIO && g.getType() != C.TRACK_TYPE_TEXT || !g.isSupported()) continue;
                JSONArray to = g.getType() == C.TRACK_TYPE_AUDIO ? audio : subs;
                to.put(new JSONObject().put("id", String.valueOf(i)).put("label", label(g.getTrackFormat(0), to.length() + 1)).put("on", g.isSelected()));
            }
            say.json(new JSONObject().put("type", "tracks").put("audio", audio).put("subs", subs).toString());
        } catch (Exception e) { /* no menu, then */ }
    }
    private static String label(Format f, int n) {
        String l = f.language == null || f.language.equals("und") ? "" : new Locale(f.language).getDisplayLanguage();
        String more = f.label != null ? f.label : f.channelCount >= 6 ? "surround" : "";
        return l.isEmpty() && more.isEmpty() ? "Track " + n : l.isEmpty() ? more : more.isEmpty() ? l : l + " (" + more + ")";
    }
    void track(String type, String id) {
        int kind = type.equals("audio") ? C.TRACK_TYPE_AUDIO : C.TRACK_TYPE_TEXT;
        androidx.media3.common.TrackSelectionParameters.Builder b = exo.getTrackSelectionParameters().buildUpon().clearOverridesOfType(kind).setTrackTypeDisabled(kind, id.isEmpty());
        try { if (!id.isEmpty()) b.addOverride(new TrackSelectionOverride(exo.getCurrentTracks().getGroups().get(Integer.parseInt(id)).getMediaTrackGroup(), 0)); } catch (RuntimeException e) { return; }
        exo.setTrackSelectionParameters(b.build());
    }
}
