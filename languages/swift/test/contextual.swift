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
