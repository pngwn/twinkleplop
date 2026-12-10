import SwiftUI

/// A plot of plants with a watering schedule.
///
/// - Parameters:
///   - name: Shown on the label.
///   - rows: Planted rows, oldest first.
/// - Throws: `PlotError.empty` when `name` is blank.
@MainActor
public final class Plot<P: Plant>: ObservableObject, Identifiable {
    public let id = UUID()
    @Published private(set) var rows: [[P]] = []
    var label: String { get { "Plot \(id.uuidString.prefix(4))" } }
    var waterings = 0 {
        didSet { print("watered \(waterings) times") }
    }

    nonisolated init(name: String) throws {
        guard !name.isEmpty else { throw PlotError.empty }
    }

    func plant(_ seed: consuming P, in row: Int = 0) async -> some Collection<P> {
        rows[row].append(seed)
        return rows[row].lazy.filter { $0.height > 0.5 }
    }
}

enum PlotError: Error { case empty, full(rows: Int) }

actor Shed {
    private var tools: [String: Int] = [:]
    func borrow(_ name: String) -> Bool {
        tools[name, default: 0] -= 1
        return tools[name]! >= 0
    }
}

let pattern = /(?<kind>tomato|basil)\s+x(?<count>\d+)/
let raw = #"Use "\#(pattern)" to read \n lines"#
let notes = """
    Water at \(6):00 /* not a comment */
    Shade after 0x1p4 hours
    """
let tall = plots.map { plot in plot.rows.count }.filter { $0 / 2 > 1 }
let key = \Plot<Basil>.rows.count

#if os(iOS) && !targetEnvironment(simulator)
if #available(iOS 17, *) { Task { await shed.borrow("hoe") } }
#endif
