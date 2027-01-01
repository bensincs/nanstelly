package io.github.bensincs.nanstelly;

import android.content.Context;
import android.os.Handler;
import androidx.annotation.OptIn;
import androidx.media3.common.Format;
import androidx.media3.common.MimeTypes;
import androidx.media3.common.util.UnstableApi;
import androidx.media3.decoder.DecoderInputBuffer;
import androidx.media3.exoplayer.DefaultRenderersFactory;
import androidx.media3.exoplayer.ExoPlaybackException;
import androidx.media3.exoplayer.FormatHolder;
import androidx.media3.exoplayer.DecoderReuseEvaluation;
import androidx.media3.exoplayer.Renderer;
import androidx.media3.exoplayer.mediacodec.MediaCodecAdapter;
import androidx.media3.exoplayer.mediacodec.MediaCodecSelector;
import androidx.media3.exoplayer.video.MediaCodecVideoRenderer;
import androidx.media3.exoplayer.video.VideoRendererEventListener;
import java.nio.ByteBuffer;
import java.util.ArrayList;
import java.util.TreeSet;

/** Old films in AVI files (Xvid and DivX) store pictures out of order with no note of when each is due, so a third of them arrive "late" and are thrown away. They come out of the decoder in the right order, so each is simply given the next time due. */
@OptIn(markerClass = UnstableApi.class)
final class Ordered extends DefaultRenderersFactory {
    Ordered(Context c) { super(c); }
    @Override protected void buildVideoRenderers(Context c, int mode, MediaCodecSelector s, boolean fallback, Handler h, VideoRendererEventListener l, long joining, ArrayList<Renderer> out) {
        out.add(new Video(c, getCodecAdapterFactory(), s, joining, fallback, h, l, MAX_DROPPED_VIDEO_FRAME_COUNT_TO_NOTIFY));
    }

    private static final class Video extends MediaCodecVideoRenderer {
        private final TreeSet<Long> due = new TreeSet<>();
        private boolean old;
        Video(Context c, MediaCodecAdapter.Factory f, MediaCodecSelector s, long joining, boolean fallback, Handler h, VideoRendererEventListener l, int max) { super(c, f, s, joining, fallback, h, l, max); }
        @Override protected DecoderReuseEvaluation onInputFormatChanged(FormatHolder h) throws ExoPlaybackException { Format f = h.format; old = f != null && MimeTypes.VIDEO_MP4V.equals(f.sampleMimeType); due.clear(); return super.onInputFormatChanged(h); }
        @Override protected void onPositionReset(long us, boolean joining) throws ExoPlaybackException { due.clear(); super.onPositionReset(us, joining); }
        @Override protected void onQueueInputBuffer(DecoderInputBuffer b) throws ExoPlaybackException { if (old) due.add(b.timeUs); super.onQueueInputBuffer(b); }
        @Override protected boolean processOutputBuffer(long position, long elapsed, MediaCodecAdapter codec, ByteBuffer buffer, int index, int flags, int samples, long us, boolean decodeOnly, boolean lastOne, Format format) throws ExoPlaybackException {
            if (!old || due.isEmpty()) return super.processOutputBuffer(position, elapsed, codec, buffer, index, flags, samples, us, decodeOnly, lastOne, format);
            while (due.size() > 1 && due.first() < us - 300000) due.pollFirst();   // pictures that never came out
            boolean done = super.processOutputBuffer(position, elapsed, codec, buffer, index, flags, samples, due.first(), decodeOnly, lastOne, format); if (done) due.pollFirst(); return done;
        }
    }
}
