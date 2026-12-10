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
