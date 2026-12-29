import StoreKit

/// The two subscriptions. Apple holds the record of who has paid; nothing is stored here.
enum Shop {
    static let year = "ai.sistine.squeezeyourkegels.year", month = "ai.sistine.squeezeyourkegels.month"

    #if DEBUG
    // The screen walkthrough (SYKUITests) runs with a pretend shop. ShopTests covers the real one. None of this is in the App Store build.
    static let pretend = ProcessInfo.processInfo.arguments.contains("-pretendShop")
    static var owned: Bool { get { UserDefaults.standard.bool(forKey: "pretendOwned") } set { UserDefaults.standard.set(newValue, forKey: "pretendOwned") } }
    #endif

    static func products() async throws -> [String: Any] {
        #if DEBUG
        if pretend { return ["year": "$14.99", "month": "$4.99", "each": "$1.25", "off": 75] }
        #endif
        let p = try await Product.products(for: [year, month])
        guard let y = p.first(where: { $0.id == year }), let m = p.first(where: { $0.id == month }) else { throw Trouble.missing }
        let whole = m.price * 12, off = whole > 0 ? NSDecimalNumber(decimal: (1 - y.price / whole) * 100).doubleValue.rounded() : 0
        return ["year": y.displayPrice, "month": m.displayPrice, "each": (y.price / 12).formatted(y.priceFormatStyle), "off": max(0, Int(off))]
    }

    static func status() async -> [String: Any] {
        #if DEBUG
        if pretend { return owned ? ["active": true, "plan": "year", "renews": Date().timeIntervalSince1970 + 31_536_000] : ["active": false] }
        #endif
        for await r in Transaction.currentEntitlements {
            guard case .verified(let t) = r, [year, month].contains(t.productID), t.revocationDate == nil else { continue }
            var out: [String: Any] = ["active": true, "plan": t.productID == year ? "year" : "month"]
            if let e = t.expirationDate {
                var renews = true
                if let s = await t.subscriptionStatus, case .verified(let i) = s.renewalInfo { renews = i.willAutoRenew }
                out[renews ? "renews" : "ends"] = e.timeIntervalSince1970
            }
            return out
        }
        return ["active": false]
    }

    static func buy(_ plan: String) async throws -> [String: Any] {
        #if DEBUG
        if pretend { owned = true; return ["status": await status(), "pending": false] }
        #endif
        guard let p = try await Product.products(for: [plan == "month" ? month : year]).first else { throw Trouble.missing }
        var pending = false
        switch try await p.purchase() {
        case .success(let r): guard case .verified(let t) = r else { throw Trouble.unverified }; await t.finish()
        case .pending: pending = true
        case .userCancelled: break
        @unknown default: break
        }
        return ["status": await status(), "pending": pending]
    }
    enum Trouble: Error { case missing, unverified }
}
