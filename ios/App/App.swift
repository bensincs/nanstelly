import UIKit
import WebKit

@main final class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?
    func application(_ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        window = UIWindow(frame: UIScreen.main.bounds); window?.rootViewController = Screen(); window?.makeKeyAndVisible(); return true
    }
}

/// The picture sits underneath, the shared app sits on top with a see-through background.
final class Screen: UIViewController, WKScriptMessageHandler, WKNavigationDelegate {
    private var web: WKWebView!, player: Player!, watching = false
    // The shared app asks these two things straight away, so they are answered up front. Everything else is a message.
    private let bridge = """
    window.NanNative={isTv:()=>false,name:()=>/iPad/.test(navigator.userAgent)?'iPad':'iPhone'};
    ['open','close','play','pause','seek','track'].forEach((k)=>{NanNative[k]=(...a)=>webkit.messageHandlers.nan.postMessage([k].concat(a))});NanNative.leave=()=>{};
    """
    override var prefersStatusBarHidden: Bool { watching }
    override var prefersHomeIndicatorAutoHidden: Bool { watching }
    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    override func viewDidLoad() {
        super.viewDidLoad(); view.backgroundColor = .black
        player = Player { [weak self] json in self?.web.evaluateJavaScript("window.nanEvent&&nanEvent(\(json))") }
        let c = WKWebViewConfiguration()
        c.setURLSchemeHandler(Fetch(), forURLScheme: "nan")
        c.userContentController.addUserScript(WKUserScript(source: bridge, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        c.userContentController.add(self, name: "nan")
        web = WKWebView(frame: view.bounds, configuration: c)
        web.isOpaque = false; web.backgroundColor = .clear; web.scrollView.backgroundColor = .clear
        web.scrollView.contentInsetAdjustmentBehavior = .never; web.scrollView.isScrollEnabled = false; web.navigationDelegate = self
        for v in [player.view, web!] { v.frame = view.bounds; v.autoresizingMask = [.flexibleWidth, .flexibleHeight]; view.addSubview(v) }
        web.load(URLRequest(url: URL(string: "nan://app/")!))
        NotificationCenter.default.addObserver(forName: UIApplication.didEnterBackgroundNotification, object: nil, queue: .main) { [weak self] _ in self?.player.sleep() }
        NotificationCenter.default.addObserver(forName: UIApplication.willEnterForegroundNotification, object: nil, queue: .main) { [weak self] _ in self?.player.wake() }
    }

    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        guard let a = m.body as? [Any], let what = a.first as? String else { return }
        switch what {
        case "open": if a.count > 3, let s = a[1] as? String, let u = URL(string: s) { full(true); player.open(u, start: a[2] as? Double ?? 0, live: a[3] as? Bool ?? false) }
        case "close": player.close(); full(false)
        case "play": player.play()
        case "pause": player.pause()
        case "seek": if a.count > 1, let t = a[1] as? Double { player.seek(t) }
        case "track": if a.count > 2, let k = a[1] as? String, let id = a[2] as? String { player.track(k, id) }
        default: break
        }
    }
    private func full(_ on: Bool) { watching = on; UIApplication.shared.isIdleTimerDisabled = on; setNeedsStatusBarAppearanceUpdate(); setNeedsUpdateOfHomeIndicatorAutoHidden() }

    // The app never wanders off anywhere, and starts again if iOS takes its memory away.
    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) { decisionHandler(a.request.url?.scheme == "nan" ? .allow : .cancel) }
    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { player.close(); full(false); w.load(URLRequest(url: URL(string: "nan://app/")!)) }
}
