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

// contextual keywords where they act as one
open class Base {
    open func draw() {}
    public internal(set) var count = 0
    nonisolated(unsafe) static var shared = Base()
    unowned(safe) let parent: Base? = nil
    required convenience init(x: Int) { self.init() }
    override final func reset() {}
    dynamic var flag = false
    optional func maybe()
}

actor Counter {
    var value = 0
    nonisolated func peek() -> String { "" }
    func bump() async throws -> Int { value += 1; return value }
}

distributed actor Node {}

@freestanding(expression)
macro stringify<T>(_ value: T) -> (T, String) = #externalMacro(module: "M", type: "S")

struct Box: ~Copyable {
    var stored: Int {
        get { 1 }
        set(newValue) { _ = newValue }
    }
    var watched = 0 {
        willSet { print(newValue) }
        didSet(old) { print(old) }
    }
    var lazyGet: Int { get async throws { 2 } }
    consuming func take() -> Int { 1 }
    borrowing func look() {}
    mutating func change() {}
}

func shapes(_ a: some Shape, _ b: any Shape, _ c: borrowing Box, _ d: consuming Box, _ e: sending Box) -> some View {
    let x = consume a
    let y = copy b
    let z = await load()
    async let w = fetch()
    _ = try await [z, w]
    return Text("")
}

func pack<each T>(_ v: repeat each T) {}

// and names where they are names
let open = 1, some = 2, any = 3, copy = 4, actor = 5, get = 6, async = 7
let package = Package(name: "x")
let values = data.map { value in value.some }
file.open(); set(open); get(open); peek(some: any)
let flags = [weak: 1, override: 2]
query(for: key, in: scope, default: 0, as: Int.self)
dispatch.async { }
list.contains(where: { $0.isEven })

let plain = "tab\tnew\nquote\"back\\nul\0 \u{1F331}"
let interpolated = "rows: \(plot.rows.count), name: \(plot.name.uppercased())"
let nested = "outer \("inner \(depth + 1) done") end"
let call = "sum \(values.reduce(0, { $0 + $1 })) and \(f(g(1), h("x")))"
let raw = #"a \n stays, \#n escapes, \#(value) reads"#
let rawer = ##"one #"quote"# inside, \##(x) here"##
let single = #"""#
let empty = #""#
let multi = """
    first line
    second "quoted" with \(count) and \
    continued
    """
let rawMulti = #"""
    keeps \n but reads \#(x)
    ends here
    """#
let manyPounds = ####"deep "### still"####
let unicode = "\u{41}\u{1F600}"
let after = 1

struct Pair<First, Second: Equatable> where First: Hashable {
    var items: [First: [Second]] = [:]
    func map<T, U>(_ f: (First) throws -> T, _ g: @escaping (Second) -> U) rethrows -> Pair<T, U> where T: Hashable, U: Equatable {
        fatalError()
    }
}

let a = Array<Int>()
let b: Dictionary<String, Array<Set<Int>>> = [:]
let c = make<Int>(1)
let d = x < y && y > z
let e = p<q
let f: Result<Data, any Error>? = nil
let g = Optional<(Int) -> Void>.none
let h = [Int]().count < limit
let i = foo<Bar>.baz
let j: InlineArray<4, Int>
let k = a<b, c>(d)
let l = U.Type.self
let m = n >= o ? p : q
func cmp<T: Comparable>(_ x: T, _ y: T) -> Bool { x<y }

let doubled = numbers.map { $0 * 2 }
let sums = pairs.map { a, b in a + b }
let typed = values.compactMap { (v: String) -> Int? in Int(v) }
let captured = { [weak self, count = items.count] value in
    self?.store(value, count)
}
let asyncClosure = { @MainActor (x: Int) async throws -> Void in }
let keyPaths = people.map(\.name.first)
let rooted = \Person.address.city
let sorted = items.sorted { $0.date > $1.date }
let effects = { () throws(MyError) -> Int in 0 }
Task { [unowned self] in await self.run() }
withLock { for x in xs { print(x) } }
let projected = $value.wrappedValue
let index = { (_ item: Int) in item }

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

let digits = /\d+/
let word = /(?<word>[a-z]+)\s/
let classes = /[/(]+/
let escaped = /a\/b\(c/
let extended = #/a/b/#
let lines = #/
    (\d+)   # a number
    \s*     # spaces
    /#
let deeper = ##/a/#b/##
let half = total / count / 2
let ratio = (a) / (b)
let slashes = x/y/z
if input.contains(/[A-Z]/) && n /2 > 1 { }
let parts = line.split(separator: /\s*,\s*/)
let notRegex = a / b
let unbalanced = (x /y) / z
let comment = 1 // not a regex /a/

infix operator <*>: AdditionPrecedence
prefix operator √
postfix operator ++
precedencegroup Composition { associativity: left higherThan: AdditionPrecedence }

func <*> (lhs: Int, rhs: Int) -> Int { lhs * rhs }
static func == (lhs: Self, rhs: Self) -> Bool { true }
prefix func - (x: Vector) -> Vector { x }

let r = a <*> b |> c ?? d
let s = x &+ y &<< 2
let t = !flag && a != b || c === d
let u = optional?.value ?? fallback!
let `class` = `default` + `self`
var v = 1; v += 2; v -= 1; v *= 3; v /= 2

let numbers = [0, 42, 1_000_000, -7, 3.14, 1e10, 2.5E-3, 1_0.0_1]
let hex = [0xFF, 0x1p3, 0x1.8p-2, 0xdead_BEEF, 0xFF.description]
let other = [0o17, 0b1010_0101, 1.description, 1..<2, 0...9]
let tuple = pair.0 + pair.1.0

// a line comment
/* a block /* with a nested */ comment */
/**/
/// Returns the plot that grows best.
///
/// - Parameters:
///   - plots: The plots to compare.
///   - season: When to compare them.
/// - Parameter limit: The most to look at.
/// - Returns: The best plot, or `nil`.
/// - Throws: `PlotError.full` when no row is free.
/// - Note: Runs in linear time.
func best(_ plots: [Plot], season: Season, limit: Int) throws -> Plot? { nil }

/**
 * A block doc comment.
 * - Parameter x: a value /* nested */ here
 * - Returns: twice `x`
 */
func twice(_ x: Int) -> Int { x * 2 }

// MARK: - Section
