@main
struct App {
    @State private var count = 0
    @Environment(\.colorScheme) var scheme
    @available(iOS 17.0, macOS 14, *)
    @available(*, deprecated, renamed: "newName", message: "use newName")
    @objc(doThing:) dynamic func doThing(_ x: Int) {}
    @MainActor @Sendable func run() {}
    @Clamped(0...10) var level = 5
    @Views.Binding var flag: Bool
}

#if os(iOS) && !targetEnvironment(simulator) || swift(>=5.9)
let platform = "phone"
#elseif canImport(DesktopKit) // desktop
let platform = "desk"
#else
let platform = "other"
#endif

if #available(iOS 16, *) { useNew() } else if #unavailable(macOS 13) { useOld() }
#warning("check this")
let sel = #selector(App.run)
let (result, code) = #stringify(1 + 2)
#Preview { Text("hi") }
let here = #file, line = #line
switch event { @unknown default: break }
