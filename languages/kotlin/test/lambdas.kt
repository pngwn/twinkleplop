val doubled = listOf(1, 2, 3).map { it * 2 }
val pairs = mapOf("a" to 1).map { (key, value) -> "$key=$value" }
val typed = listOf(1).fold(0) { acc: Int, n: Int -> acc + n }
val ignored = listOf(1 to 2).forEach { (_, b) -> println(b) }
val generic = { list: List<String>, map: Map<String, Int> -> list.size + map.size }
val noParams = { println("hi") }
val ref = String::length
val ctor = ::Greenhouse
val bound = "abc"::uppercase
val cls = Greenhouse::class.java
val safe = name?.length ?: 0
val sure = name!!.trim()
val chained = name?.let { it.trim() }?.takeIf { it.isNotEmpty() }
fun `waters the bed when dry`() {
    val `in` = 1
    `in`.plus(2)
}
val nestedLambdas = listOf(listOf(1)).flatMap { row -> row.map { cell -> cell + 1 } }
val trailing = run {
    val inner = 1
    inner
}
