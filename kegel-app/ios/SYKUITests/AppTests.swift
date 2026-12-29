import XCTest
import StoreKitTest

/// Walks through the real app in the simulator: first run, prices, buying, playing, reminders. Saves the App Store screenshots.
final class AppTests: XCTestCase {
    var app: XCUIApplication!, store: SKTestSession!
    override func setUpWithError() throws {
        continueAfterFailure = false
        store = try SKTestSession(configurationFileNamed: "Products"); store.resetToDefaultState(); store.clearTransactions(); store.disableDialogs = true
        app = XCUIApplication(); app.launch()
    }
    func tap(_ name: String, wait: TimeInterval = 20, file: StaticString = #filePath, line: UInt = #line) {
        let e = app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", name)).firstMatch
        let there = e.waitForExistence(timeout: wait); if !there { shot("stuck") }; print("STEP tap", name, there); XCTAssertTrue(there, "no button \(name)", file: file, line: line); e.tap()
    }
    func see(_ text: String, wait: TimeInterval = 20, file: StaticString = #filePath, line: UInt = #line) {
        let there = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", text)).firstMatch.waitForExistence(timeout: wait)
        if !there { shot("stuck") }; print("STEP see", text, there); XCTAssertTrue(there, "cannot see \(text)", file: file, line: line)
    }
    func shot(_ name: String) { let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot()); a.name = name; a.lifetime = .keepAlways; add(a) }

    func testWholeApp() throws {
        tap("Got it"); tap("Next"); tap("None of these apply")
        see("14.99"); sleep(1); shot("raw-home")
        tap("Songs"); tap("Floor of Steel"); see("Get the full workout"); see("$4.99"); shot("paywall")
        tap("Get a year for"); see("Easy", wait: 5)
        tap("Today"); see("Three songs today"); shot("5-today")
        tap("Songs"); shot("3-songs")
        tap("Hard"); tap("Squeeze on the Beat"); XCTAssertTrue(app.buttons["Pause"].waitForExistence(timeout: 20)); usleep(9_300_000); shot("1-play")
        usleep(10_200_000); shot("2-hold"); tap("Pause"); see("Paused"); tap("Stop here")
        tap("Progress"); shot("progress-empty"); tap("Settings"); see("Renews"); shot("settings"); tap("Done")
        tap("How to"); shot("4-how")
        // it is still unlocked, and the choices are kept, after closing the app
        app.terminate(); app.launch(); see("Three songs today")
        // and it locks again when Apple says the subscription is over
        try store.expireSubscription(productIdentifier: "ai.sistine.squeezeyourkegels.year"); app.terminate(); app.launch(); see("Squeeze on the beat")
    }
}
