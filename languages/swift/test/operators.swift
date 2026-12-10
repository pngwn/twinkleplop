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
