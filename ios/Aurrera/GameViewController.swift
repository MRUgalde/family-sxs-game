import UIKit
import WebKit

/// One full-screen web view running the bundled game, plus the native extras the page asks for:
/// haptics and the alternate app icon.
final class GameViewController: UIViewController, WKScriptMessageHandler, WKNavigationDelegate {
    private var webView: WKWebView!
    private let light = UIImpactFeedbackGenerator(style: .light)
    private let medium = UIImpactFeedbackGenerator(style: .medium)
    private let heavy = UIImpactFeedbackGenerator(style: .heavy)
    private let notice = UINotificationFeedbackGenerator()

    override func loadView() {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(AppScheme(), forURLScheme: AppScheme.scheme)
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.websiteDataStore = .default()   // keeps the family code, names and times between launches

        // tell the page it's inside the app before any of its code runs
        let info = Bundle.main.infoDictionary
        let version = info?["CFBundleShortVersionString"] as? String ?? "1.0"
        let build = info?["CFBundleVersion"] as? String ?? "1"
        let icon = UIApplication.shared.alternateIconName == "AppIcon-Hex" ? "hex" : "sundown"
        let boot = "window.AURRERA_APP = { version: '\(version)', build: '\(build)', icon: '\(icon)' };"
        config.userContentController.addUserScript(WKUserScript(source: boot, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        config.userContentController.add(WeakHandler(self), name: "aurrera")

        webView = WKWebView(frame: .zero, configuration: config)
        webView.isOpaque = false
        webView.backgroundColor = UIColor(red: 0x14 / 255, green: 0x11 / 255, blue: 0x0e / 255, alpha: 1)
        webView.scrollView.isScrollEnabled = false
        webView.scrollView.bounces = false
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.allowsLinkPreview = false
        webView.navigationDelegate = self
        #if DEBUG
        if #available(iOS 16.4, *) { webView.isInspectable = true }   // Safari > Develop can inspect the game while testing
        #endif
        view = webView
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        webView.load(URLRequest(url: AppScheme.startURL))
        [light, medium, heavy].forEach { $0.prepare() }
        notice.prepare()
    }

    // Full screen: no status bar, the home bar fades, and edge swipes go to the game first.
    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .allButUpsideDown }

    // Messages from js/native.js
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any], let type = body["type"] as? String else { return }
        switch type {
        case "haptic":
            let kind = body["kind"] as? String ?? "light"
            let power = CGFloat((body["power"] as? Double) ?? 1)
            switch kind {
            case "success": notice.notificationOccurred(.success)
            case "warning": notice.notificationOccurred(.warning)
            case "error": notice.notificationOccurred(.error)
            case "heavy": heavy.impactOccurred()
            case "medium": medium.impactOccurred()
            case "hit": (power > 0.6 ? heavy : medium).impactOccurred(intensity: max(0.35, min(1, power)))
            default: light.impactOccurred()
            }
        case "icon":
            let want = (body["name"] as? String) == "hex" ? "AppIcon-Hex" : nil
            guard UIApplication.shared.supportsAlternateIcons, UIApplication.shared.alternateIconName != want else { return }
            UIApplication.shared.setAlternateIconName(want) { error in
                if let error { print("App icon change failed:", error.localizedDescription) }
            }
        default: break
        }
    }

    // Links to anywhere but the game open in Safari.
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if let url = action.request.url, action.navigationType == .linkActivated, url.scheme != AppScheme.scheme {
            UIApplication.shared.open(url); decisionHandler(.cancel); return
        }
        decisionHandler(.allow)
    }

    // If iOS reclaims the web view's memory in the background, reload instead of showing a blank screen.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }
}

/// Avoids a retain cycle between the web view's content controller and the view controller.
private final class WeakHandler: NSObject, WKScriptMessageHandler {
    weak var target: WKScriptMessageHandler?
    init(_ target: WKScriptMessageHandler) { self.target = target }
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) { target?.userContentController(c, didReceive: m) }
}
