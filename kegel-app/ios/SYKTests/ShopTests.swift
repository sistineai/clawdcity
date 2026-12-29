import XCTest
import StoreKitTest
@testable import SYK

/// Apple's own StoreKit, in its test mode, against the code that sells the subscription.
final class ShopTests: XCTestCase {
    func testPricesBuyingRenewingCancellingAndRefunds() async throws {
        let store = try SKTestSession(configurationFileNamed: "Products"); store.resetToDefaultState(); store.clearTransactions(); store.disableDialogs = true
        let p = try await Shop.products()
        XCTAssertEqual(p["year"] as? String, "$14.99"); XCTAssertEqual(p["month"] as? String, "$4.99"); XCTAssertEqual(p["each"] as? String, "$1.25"); XCTAssertEqual(p["off"] as? Int, 75)
        var s = await Shop.status(); XCTAssertEqual(s["active"] as? Bool, false)
        let b = try await Shop.buy("year"); XCTAssertEqual((b["status"] as? [String: Any])?["active"] as? Bool, true, "\(b)")
        s = await Shop.status(); XCTAssertEqual(s["plan"] as? String, "year"); XCTAssertNotNil(s["renews"], "\(s)")
        let id = try XCTUnwrap(store.allTransactions().first).identifier
        try store.disableAutoRenewForTransaction(identifier: id); try await Task.sleep(for: .seconds(2))
        s = await Shop.status(); XCTAssertNotNil(s["ends"], "cancelled should show an end date: \(s)"); XCTAssertEqual(s["active"] as? Bool, true)
        try store.refundTransaction(identifier: id); try await Task.sleep(for: .seconds(2))
        s = await Shop.status(); XCTAssertEqual(s["active"] as? Bool, false, "a refund ends access: \(s)")
        _ = try await Shop.buy("month"); s = await Shop.status(); XCTAssertEqual(s["plan"] as? String, "month")
        store.failTransactionsEnabled = true
        do { _ = try await Shop.buy("year"); XCTFail("a failed payment must throw") } catch {}
    }
}
