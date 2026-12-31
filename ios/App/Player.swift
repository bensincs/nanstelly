import AVFoundation
import UIKit
import VLCKitSPM

/// VLC with no controls of its own: Apple's player cannot open the .ts and .mkv files most providers send. It reports to the shared app, which decides what to do.
final class Player: NSObject, VLCMediaPlayerDelegate {
    let view = UIView()
    private let say: (String) -> Void
    private var vlc: VLCMediaPlayer?, url: URL?, live = false, slept = false, last = "", told = "", quiet = false

    init(_ say: @escaping (String) -> Void) {
        self.say = say; super.init(); view.backgroundColor = .black; view.isHidden = true
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .moviePlayback)
    }

    func open(_ u: URL, start: Double, live isLive: Bool) {
        stop(); url = u; live = isLive; slept = false; quiet = false; last = ""; told = ""; view.isHidden = false
        try? AVAudioSession.sharedInstance().setActive(true)
        let p = VLCMediaPlayer(), m = VLCMedia(url: u); p.drawable = view; p.delegate = self
        m.addOption(":http-user-agent=NansTelly/0.1 (iOS)"); m.addOption(":network-caching=1500"); if start > 0 && !isLive { m.addOption(":start-time=\(start)") }
        p.media = m; vlc = p; state("waiting"); p.play()
    }
    func close() { url = nil; stop(); view.isHidden = true }
    func play() { vlc?.play() }
    func pause() { vlc?.pause() }
    func seek(_ t: Double) { vlc?.time = VLCTime(int: Int32(t * 1000)) }
    /// Let go of the stream in the background: many logins allow one at a time.
    func sleep() { guard url != nil else { return }; if live { slept = true; stop() } else { vlc?.pause() } }
    func wake() { if slept, let u = url { open(u, start: 0, live: true) } }
    private func stop() { vlc?.delegate = nil; vlc?.stop(); vlc = nil }

    func mediaPlayerStateChanged(_ n: Notification) {
        guard let p = n.object as? VLCMediaPlayer, p === vlc else { return }
        switch p.state {
        case .opening: state("waiting")
        case .buffering: if !p.isPlaying { state("waiting") }
        case .paused: state("paused")
        case .ended: finish("ended")
        case .stopped: finish("ended")
        case .error: finish("error")
        default: break
        }
    }
    func mediaPlayerTimeChanged(_ n: Notification) {
        guard let p = n.object as? VLCMediaPlayer, p === vlc else { return }
        state("playing"); let d = Double(p.media?.length.intValue ?? 0) / 1000
        send(["type": "time", "t": max(0, Double(p.time.intValue) / 1000), "d": live ? 0 : max(0, d)]); tracks()
    }
    private func finish(_ what: String) { if !quiet { quiet = true; send(["type": what]) } }
    private func state(_ s: String) { if s != last { last = s; send(["type": "state", "state": s]) } }
    private func send(_ d: [String: Any]) { if let j = try? JSONSerialization.data(withJSONObject: d, options: .sortedKeys), let s = String(data: j, encoding: .utf8) { say(s) } }

    private func tracks() {
        guard let p = vlc else { return }
        func list(_ ids: [Any]?, _ names: [Any]?, _ on: Int32) -> [[String: Any]] {
            zip(ids ?? [], names ?? []).compactMap { id, name in guard let i = (id as? NSNumber)?.int32Value, i >= 0 else { return nil }; return ["id": "\(i)", "label": "\(name)", "on": i == on] }
        }
        let d: [String: Any] = ["type": "tracks", "audio": list(p.audioTrackIndexes, p.audioTrackNames, p.currentAudioTrackIndex), "subs": list(p.videoSubTitlesIndexes, p.videoSubTitlesNames, p.currentVideoSubTitleIndex)]
        let key = "\(p.audioTrackIndexes ?? []) \(p.videoSubTitlesIndexes ?? []) \(p.currentAudioTrackIndex) \(p.currentVideoSubTitleIndex)"
        if told.isEmpty { p.currentVideoSubTitleIndex = -1 }     // subtitles stay off until asked for
        if key != told { told = key; send(d) }
    }
    func track(_ kind: String, _ id: String) { let i = Int32(id) ?? -1; if kind == "audio" { vlc?.currentAudioTrackIndex = i } else { vlc?.currentVideoSubTitleIndex = i } }
}
