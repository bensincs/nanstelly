import XCTest

/// Logs in to the pretend provider (test/provider.mjs, running on this Mac) and watches a channel and a film.
final class Walk: XCTestCase {
    func testWatching() {
        let app = XCUIApplication(); app.launch(); let web = app.webViews
        let server = web.textFields.element(boundBy: 0); XCTAssert(server.waitForExistence(timeout: 60), "login screen")
        server.tap(); server.typeText("http://localhost:5181/get.php?username=nan&password=biscuits\n")
        let go = web.buttons["Turn it on"]; if !go.isHittable { app.swipeUp() }; go.tap()
        XCTAssert(web.staticTexts["What do you fancy?"].waitForExistence(timeout: 30), "logged in")
        web.buttons["Telly"].firstMatch.tap(); let one = web.buttons.containing(NSPredicate(format: "label CONTAINS 'Tea Time One'")).firstMatch
        XCTAssert(one.waitForExistence(timeout: 20), "channels"); one.tap(); playing(web, app); web.buttons["Back"].firstMatch.tap()
        XCTAssert(one.waitForExistence(timeout: 10), "back to the channels")
        web.buttons["Films"].firstMatch.tap(); let film = web.buttons.containing(NSPredicate(format: "label CONTAINS 'Bingo Royale'")).firstMatch
        XCTAssert(film.waitForExistence(timeout: 20), "films"); film.tap(); let play = web.buttons["Play"].firstMatch; XCTAssert(play.waitForExistence(timeout: 20)); play.tap()
        XCTAssert(web.buttons["Sound and subtitles"].waitForExistence(timeout: 30), "the mkv opened and its tracks were read")
    }
    /// The controls only hide themselves once the player reports a moving picture.
    private func playing(_ web: XCUIElementQuery, _ app: XCUIApplication) {
        let back = web.buttons["Back"].firstMatch; XCTAssert(back.waitForExistence(timeout: 10)); let gone = expectation(for: NSPredicate(format: "exists == false"), evaluatedWith: back); wait(for: [gone], timeout: 40)
        app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.4)).tap(); XCTAssert(back.waitForExistence(timeout: 10), "controls came back")
    }
}
