import UIKit

// UIView has a public reservedRegions(kind:options:) API since 27.1.
// UIKit automatically invalidates layoutSubviews when a queried region changes.
// A transparent, noninteractive window-sized view avoids a SwiftUI hosting tree.
@objc(PPRegionProbe)
public final class RegionProbe: UIView {
    @objc public var onChange: ((NSDictionary, Bool) -> Void)?
    private var previous: NSDictionary?

    @objc public func attach() {
        isUserInteractionEnabled = false
        autoresizingMask = [.flexibleWidth, .flexibleHeight]
        let center = NotificationCenter.default
        for name in [UIWindow.didBecomeKeyNotification, UIScene.didActivateNotification] {
            center.addObserver(self, selector: #selector(refresh), name: name, object: nil)
        }
        refresh()
    }

    @objc public func detach() {
        NotificationCenter.default.removeObserver(self)
        removeFromSuperview()
    }

    @objc private func refresh() {
        let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
        guard let key = scenes.filter({ $0.activationState == .foregroundActive })
            .flatMap({ $0.windows }).first(where: { $0.isKeyWindow }) else { return }
        if window !== key {
            frame = key.bounds
            key.addSubview(self)
        }
        setNeedsLayout()
    }

    private func rect(_ r: CGRect) -> [String: CGFloat] {
        ["x": r.minX, "y": r.minY, "width": r.width, "height": r.height]
    }

    @objc public func snapshot() -> NSDictionary {
        var occlusion = [[String: CGFloat]]()
        var division = [[String: CGFloat]]()
        if #available(iOS 27.1, *), let window,
           !reservedRegions(kind: .division, options: [.includeInactive]).isEmpty {
            // Inactive divisions identify a foldable even while fully open.
            occlusion = reservedRegions(kind: .occlusion).map { rect(convert($0.frame, to: window)) }
            division = reservedRegions(kind: .division).map { rect(convert($0.frame, to: window)) }
        }
        return ["screen": rect(window?.bounds ?? .zero), "occlusion": occlusion, "division": division]
    }

    public override func layoutSubviews() {
        super.layoutSubviews()
        let next = snapshot()
        defer { previous = next }
        guard next != previous else { return }
        // Ordinary window resizes already reach JS via useWindowDimensions.
        let hasRegions = { (value: NSDictionary?) in
            ["occlusion", "division"].contains { (value?[$0] as? NSArray)?.count ?? 0 > 0 }
        }
        onChange?(next, hasRegions(next) || hasRegions(previous))
    }
}
