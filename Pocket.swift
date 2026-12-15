import SwiftUI
import WebKit
import UniformTypeIdentifiers

@main
struct MatrixPocket: App {
    var body: some Scene {
        WindowGroup {
            PocketView().background(Color.black).preferredColorScheme(.dark)
        }
    }
}

struct PocketView: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> PocketController { PocketController() }
    func updateUIViewController(_ view: PocketController, context: Context) {}
}

final class PocketController: UIViewController, WKScriptMessageHandler, WKUIDelegate, WKNavigationDelegate {
    private var planner: WKWebView!
    override func viewDidLoad() {
        super.viewDidLoad()
        let config = WKWebViewConfiguration()
        config.userContentController.add(self, name: "phoneSave")
        planner = WKWebView(frame: view.bounds, configuration: config)
        planner.uiDelegate = self
        planner.navigationDelegate = self
        planner.isOpaque = false
        planner.backgroundColor = .black
        planner.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        view.addSubview(planner)
        guard let url = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "web") else { return }
        planner.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent())
    }
    func webView(_ view: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(action.request.url?.isFileURL == true ? .allow : .cancel)
    }
    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let alert = UIAlertController(title: "Matrix Pocket", message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
        present(alert, animated: true)
    }
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let text = message.body as? String else { return }
        let file = FileManager.default.temporaryDirectory.appendingPathComponent("Matrix-Week.json")
        do {
            try Data(text.utf8).write(to:file,options:[.atomic,.completeFileProtection])
            present(UIDocumentPickerViewController(forExporting:[file],asCopy:true), animated:true)
        } catch {
            planner.evaluateJavaScript("alert('Could not prepare the file.')")
        }
    }
}
