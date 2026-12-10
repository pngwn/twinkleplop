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
