import SwiftUI
import WebKit
import StoreKit
import UserNotifications

/// Shows the game, which is bundled in the app under www, and answers its requests for native things.
struct Web: UIViewRepresentable {
    func makeCoordinator() -> Bridge { Bridge() }
    func makeUIView(context: Context) -> WKWebView {
        let c = WKWebViewConfiguration()
        c.setURLSchemeHandler(Files(), forURLScheme: "syk")
        c.mediaTypesRequiringUserActionForPlayback = []
        c.allowsInlineMediaPlayback = true
        c.userContentController.addScriptMessageHandler(context.coordinator, contentWorld: .page, name: "syk")
        let saved = Bridge.saved.flatMap { try? JSONEncoder().encode($0) }.flatMap { String(data: $0, encoding: .utf8) } ?? "null"
        c.userContentController.addUserScript(WKUserScript(source: "window.SAVED = \(saved);", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        let v = WKWebView(frame: .zero, configuration: c)
        v.isOpaque = false
        v.backgroundColor = UIColor(named: "Launch")
        v.scrollView.contentInsetAdjustmentBehavior = .never
        v.scrollView.isScrollEnabled = false
        v.allowsLinkPreview = false
        v.navigationDelegate = context.coordinator
        context.coordinator.view = v
        v.load(URLRequest(url: URL(string: "syk://app/index.html")!))
        return v
    }
    func updateUIView(_ v: WKWebView, context: Context) {}
}

/// Serves the bundled files at syk://app/
final class Files: NSObject, WKURLSchemeHandler {
    private let root = Bundle.main.resourceURL!.appendingPathComponent("www").standardizedFileURL
    private let types = ["html": "text/html", "js": "text/javascript", "css": "text/css", "json": "application/json", "svg": "image/svg+xml", "png": "image/png", "jpg": "image/jpeg", "woff2": "font/woff2", "mp3": "audio/mpeg"]
    func webView(_ v: WKWebView, start task: WKURLSchemeTask) {
        let url = task.request.url!, file = root.appendingPathComponent(url.path).standardizedFileURL
        guard file.path.hasPrefix(root.path + "/"), let data = try? Data(contentsOf: file) else {
            task.didReceive(HTTPURLResponse(url: url, statusCode: 404, httpVersion: "HTTP/1.1", headerFields: nil)!); task.didFinish(); return
        }
        let head = ["Content-Type": types[file.pathExtension] ?? "application/octet-stream", "Content-Length": String(data.count)]
        task.didReceive(HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: head)!); task.didReceive(data); task.didFinish()
    }
    func webView(_ v: WKWebView, stop task: WKURLSchemeTask) {}
}

@MainActor
final class Bridge: NSObject, WKScriptMessageHandlerWithReply, WKNavigationDelegate {
    static var saved: String? { UserDefaults.standard.string(forKey: "progress") }
    weak var view: WKWebView?
    private var updates: Task<Void, Never>?
    private let soft = UIImpactFeedbackGenerator(style: .light), hard = UIImpactFeedbackGenerator(style: .heavy)

    override init() {
        super.init()
        // Renewals, refunds and purchases approved later arrive here.
        updates = Task { [weak self] in
            for await r in Transaction.updates { if case .verified(let t) = r { await t.finish() }; await self?.tell() }
        }
        NotificationCenter.default.addObserver(forName: UIApplication.willEnterForegroundNotification, object: nil, queue: .main) { [weak self] _ in Task { await self?.tell() } }
    }
    deinit { updates?.cancel() }
    private func tell() async {
        guard let d = try? JSONSerialization.data(withJSONObject: await Shop.status()), let s = String(data: d, encoding: .utf8) else { return }
        _ = try? await view?.evaluateJavaScript("window.sykStatus && window.sykStatus(\(s)); true")
    }

    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage, replyHandler reply: @escaping @MainActor @Sendable (Any?, String?) -> Void) {
        let b = m.body as? [String: Any] ?? [:]
        guard m.frameInfo.securityOrigin.protocol == "syk" else { return reply(nil, "blocked") }
        Task { do { reply(try await answer(b["op"] as? String ?? "", b), nil) } catch { reply(nil, error.localizedDescription) } }
    }

    private func answer(_ op: String, _ b: [String: Any]) async throws -> Any? {
        switch op {
        case "save": UserDefaults.standard.set(b["data"] as? String, forKey: "progress"); return true
        case "status": return await Shop.status()
        case "products": return try await Shop.products()
        case "buy": return try await Shop.buy(b["plan"] as? String ?? "year")
        case "restore": try await AppStore.sync(); return await Shop.status()
        case "manage":
            if let s = view?.window?.windowScene { try await AppStore.showManageSubscriptions(in: s) }
            return await Shop.status()
        case "awake": UIApplication.shared.isIdleTimerDisabled = b["on"] as? Bool ?? false; return true
        case "buzz": (b["big"] as? Bool == true ? hard : soft).impactOccurred(); return true
        case "share":
            let s = UIActivityViewController(activityItems: [b["text"] as? String ?? ""], applicationActivities: nil)
            s.popoverPresentationController?.sourceView = view
            view?.window?.rootViewController?.present(s, animated: true); return true
        case "remind": return await remind(b["on"] as? Bool ?? false, at: b["at"] as? String ?? "21:00")
        default: return nil
        }
    }

    private func remind(_ on: Bool, at: String) async -> Bool {
        let n = UNUserNotificationCenter.current(); n.removePendingNotificationRequests(withIdentifiers: ["daily"]); guard on else { return true }
        guard (try? await n.requestAuthorization(options: [.alert, .sound])) == true else { return false }
        let p = at.split(separator: ":").compactMap { Int($0) }, c = UNMutableNotificationContent()
        c.title = "Three songs"; c.body = "Today's set is ready. Nobody will know."; c.sound = .default   // says nothing private on the lock screen
        let when = DateComponents(hour: p.first ?? 21, minute: p.count > 1 ? p[1] : 0)
        return (try? await n.add(UNNotificationRequest(identifier: "daily", content: c, trigger: UNCalendarNotificationTrigger(dateMatching: when, repeats: true)))) != nil
    }

    // Links to other sites open in Safari.
    func webView(_ v: WKWebView, decidePolicyFor a: WKNavigationAction) async -> WKNavigationActionPolicy {
        guard let u = a.request.url, u.scheme != "syk" else { return .allow }
        if a.navigationType == .linkActivated { await UIApplication.shared.open(u) }
        return .cancel
    }
    func webViewWebContentProcessDidTerminate(_ v: WKWebView) { v.load(URLRequest(url: URL(string: "syk://app/index.html")!)) }
}
