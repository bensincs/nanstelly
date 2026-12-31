import Foundation
import WebKit

/// Hands the app its own files, and makes its provider calls from this device. There is no server of ours in between.
final class Fetch: NSObject, WKURLSchemeHandler, URLSessionDataDelegate {
    private var going: [Int: WKURLSchemeTask] = [:]      // main thread only
    private lazy var session: URLSession = {
        let c = URLSessionConfiguration.ephemeral; c.timeoutIntervalForRequest = 30; c.httpAdditionalHeaders = ["User-Agent": "NansTelly/0.1 (iOS)"]
        return URLSession(configuration: c, delegate: self, delegateQueue: .main)
    }()
    private let types = ["html": "text/html", "js": "text/javascript", "css": "text/css", "webp": "image/webp", "ttf": "font/ttf"]

    func webView(_ w: WKWebView, start task: WKURLSchemeTask) {
        guard let u = task.request.url else { return }
        if u.path == "/x" {
            let to = URLComponents(url: u, resolvingAgainstBaseURL: false)?.queryItems?.first { $0.name == "u" }?.value.flatMap { URL(string: $0) }
            guard let to = to, to.scheme == "http" || to.scheme == "https" else { return answer(task, 400, "text/plain") }
            let t = session.dataTask(with: to); going[t.taskIdentifier] = task; t.resume(); return
        }
        let name = u.path.isEmpty || u.path == "/" ? "index.html" : String(u.path.dropFirst())
        guard !name.contains(".."), let root = Bundle.main.resourceURL, let d = try? Data(contentsOf: root.appendingPathComponent("dist").appendingPathComponent(name)) else { return answer(task, 404, "text/plain") }
        answer(task, 200, types[(name as NSString).pathExtension] ?? "application/octet-stream", d)
    }
    /// WebKit crashes the app if a stopped task hears anything more, so forget it at once.
    func webView(_ w: WKWebView, stop task: WKURLSchemeTask) {
        guard let id = going.first(where: { $0.value === task })?.key else { return }
        going[id] = nil; session.getAllTasks { $0.first { $0.taskIdentifier == id }?.cancel() }
    }
    private func answer(_ t: WKURLSchemeTask, _ code: Int, _ type: String, _ d: Data = Data()) {
        t.didReceive(HTTPURLResponse(url: t.request.url!, statusCode: code, httpVersion: nil, headerFields: ["Content-Type": type, "Content-Length": "\(d.count)"])!); t.didReceive(d); t.didFinish()
    }

    func urlSession(_ s: URLSession, dataTask: URLSessionDataTask, didReceive r: URLResponse, completionHandler: @escaping (URLSession.ResponseDisposition) -> Void) {
        guard let t = going[dataTask.taskIdentifier], let u = t.request.url else { return completionHandler(.cancel) }
        t.didReceive(HTTPURLResponse(url: u, statusCode: (r as? HTTPURLResponse)?.statusCode ?? 502, httpVersion: nil, headerFields: ["Content-Type": "application/json", "Cache-Control": "no-store"])!); completionHandler(.allow)
    }
    func urlSession(_ s: URLSession, dataTask: URLSessionDataTask, didReceive d: Data) { going[dataTask.taskIdentifier]?.didReceive(d) }
    func urlSession(_ s: URLSession, task: URLSessionTask, didCompleteWithError e: Error?) {
        guard let t = going.removeValue(forKey: task.taskIdentifier) else { return }
        if e != nil { t.didFailWithError(URLError(.cannotConnectToHost)) } else { t.didFinish() }   // the real error holds the address, and so the password
    }
}
