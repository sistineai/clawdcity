import SwiftUI
import AVFAudio

@main
struct SYKApp: App {
    init() {
        // The songs play even with the ring switch on silent, and take over from other music.
        try? AVAudioSession.sharedInstance().setCategory(.playback)
    }
    var body: some Scene {
        WindowGroup {
            Web().ignoresSafeArea().background(Color("Launch").ignoresSafeArea()).preferredColorScheme(.dark).persistentSystemOverlays(.hidden)
        }
    }
}
