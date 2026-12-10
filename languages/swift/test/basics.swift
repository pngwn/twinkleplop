import Foundation
@testable import struct Garden.Bed

/// A small plot of land with a few rows of plants.
public struct Plot: Hashable, Sendable {
    public let name: String
    private(set) var rows: [Row] = []
    static let maxRows = 12

    public init(name: String, rows: [Row] = []) {
        self.name = name
        self.rows = rows
    }

    mutating func plant(_ seed: Seed, in row: Int) throws {
        guard row < rows.count else { throw PlotError.noSuchRow(row) }
        rows[row].seeds.append(seed)
    }

    subscript(row: Int) -> Row? {
        rows.indices.contains(row) ? rows[row] : nil
    }
}

enum PlotError: Error {
    case noSuchRow(Int)
    case full
    indirect case nested(PlotError)
}

final class Shed {
    weak var owner: Gardener?
    lazy var tools = [Tool]()
    deinit { print("shed gone") }
}

extension Plot: CustomStringConvertible {
    public var description: String { "\(name) with \(rows.count) rows" }
}

protocol Grows {
    associatedtype Fruit
    var height: Double { get set }
    func grow() async -> Fruit
}

func water(_ plots: inout [Plot], times: Int = 1) {
    for i in plots.indices where !plots[i].rows.isEmpty {
        defer { _ = i }
        repeat { plots[i].rows.removeLast() } while false
    }
    let total = plots.reduce(0) { $0 + $1.rows.count }
    switch total {
    case 0: fallthrough
    case 1...3: print("few")
    case let n where n > 10: print("many \(n)")
    default: break
    }
    if let first = plots.first, case .some(let r) = first[0] { print(r) }
    _ = total as? Int ?? 0
    _ = plots is [Any]
    _ = Self.self
}
