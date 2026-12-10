data class Seed(val kind: String, val data: ByteArray)
sealed interface Weather
enum class Season { SPRING, SUMMER }
annotation class Fresh
value class Grams(val value: Int)
inner class Ignored
open class Pot
abstract class Tool {
    protected abstract fun use()
    public open val handle: Int = 1
    lateinit var owner: String
    internal inline fun <reified T> find(): T? = null
    private suspend fun dig() {}
    override fun toString() = "tool"
    operator fun plus(other: Tool) = this
    infix fun and(other: Tool) = other
    tailrec fun count(n: Int): Int = if (n == 0) 0 else count(n - 1)
    external fun native()
}
expect class Clock
actual typealias Instant = Long
fun interface Sorter { fun sort(xs: IntArray) }

// the same words as names
val data = listOf(1, 2)
val value = data.size
var open = true
val inner = open && value > 1
fun use(sealed: Int, enum: String, out: Int) = sealed + out
val by = 3
val where = by + 1
val get = where
val field = get
val import = 1
fun catch(block: () -> Unit) = block()
val finally = 2

class Delegates<out T, in R>(vararg items: T) where T : Any {
    val lazyName by lazy { "seed" }
    val mapped: String by map
    private val name by ::lazyName

    constructor() : this()
    init {
        println(data)
    }

    fun run(noinline a: () -> Unit, crossinline b: suspend () -> Unit) {}
}

class Base(impl: Runnable) : Runnable by impl
fun <T> pick(xs: List<T>): T where T : Comparable<T> = xs.first()
context(scope: Scope)
fun inScope() = scope.name
val js: dynamic = null
