// ---- accessors.kt ----
class Counter {
    var count: Int = 0
        private set

    val isEmpty: Boolean
        get() = count == 0

    var label: String = ""
        get() = field.ifEmpty { "none" }
        set(value) {
            field = value.trim()
        }

    var limit = 10
        set(v) { if (v > 0) field = v }

    val doubled get() = count * 2

    var named: String = ""
        @Inject set

    fun field() = "a name"
    fun get(index: Int): Int = index
    operator fun set(index: Int, value: Int) {}
    fun call() = get(0) + map.get(1)
}


// ---- annotations.kt ----
@file:JvmName("Garden")
@file:Suppress("UNUSED")

package sample

@Target(AnnotationTarget.CLASS)
annotation class Tag(val name: String)

@Tag("plot") @Deprecated("old", level = DeprecationLevel.WARNING)
class Plot(
    @field:Volatile var size: Int,
    @get:JvmName("label") val name: String,
    @param:Named("x") @property:Fresh val x: Int,
    @set:[Inject Named("y")] var y: Int,
)

class Holder {
    var count = 0
        @Synchronized get
        @Deprecated("no") set

    @delegate:Transient
    val cached by lazy { 1 }

    @JvmStatic
    @kotlin.jvm.JvmOverloads
    fun make(a: Int = 0) = a
}

fun loops() {
    outer@ for (i in 0..3) {
        inner@ while (true) {
            if (i > 1) break@outer
            continue@inner
        }
    }
    listOf(1).forEach lit@{
        if (it == 0) return@lit
    }
    run outer@{ this@Holder; return@outer }
}


// ---- basics.kt ----
package sample.garden

import kotlin.math.max
import sample.garden.plots.Plot as Bed

typealias Rows = List<Bed>

class Greenhouse(private val name: String, var capacity: Int = 12) : Building(), AutoCloseable {
    private val beds = mutableListOf<Bed>()
    internal var opened = false

    fun plant(bed: Bed): Boolean {
        if (beds.size >= capacity) return false
        beds += bed
        return true
    }

    fun water(amount: Double) {
        for (bed in beds) {
            if (bed.isDry && amount > 0.5) bed.water(amount) else continue
        }
        var tries = 0
        while (tries < 3) tries++
        do {
            tries--
        } while (tries > 0)
    }

    fun describe(bed: Bed?): String = when (bed) {
        null -> "empty"
        is RaisedBed -> "raised, ${bed.height} cm"
        !is Bed -> throw IllegalStateException()
        else -> bed.label ?: "unnamed"
    }

    override fun close() {
        try {
            beds.clear()
        } catch (e: IllegalStateException) {
            println(e.message!!)
        } finally {
            opened = false
        }
    }

    companion object {
        const val MAX_BEDS = 40
        fun empty() = Greenhouse("none", capacity = 0)
    }
}

object Registry {
    val all = HashMap<String, Greenhouse>()
}

fun main(args: Array<String>) {
    val house = Greenhouse("north")
    val size = max(args.size, 1)
    val inRange = size in 1..10 && size !in 20..<30
    val ok = house as? AutoCloseable
    println(if (inRange) "fits $size" else "too many")
}


// ---- comments.kt ----
// a line comment
/* a block comment */
/**/
/* outer /* inner */ still outer */
/*
 * spans lines
 */
/**
 * Waters a bed.
 *
 * Uses [Bed.water] with a `default` amount.
 * @param bed the bed to water
 * @param[amount] litres
 * @property capacity how much it holds
 * @return true when watered
 * @throws IllegalStateException when the bed is closed
 * @see Greenhouse
 * /* nested in KDoc */ still KDoc
 */
fun water(bed: Bed, amount: Double = 1.0): Boolean = true // trailing
val x = 1 /* inline */ + 2


// ---- generics.kt ----
class Box<out T : Any>(val item: T)
class Sink<in T>
interface Repo<K, V> where V : Comparable<V>
fun <T : Comparable<T>> sort(list: MutableList<T>): List<T> = list
inline fun <reified T> typeName(): String = T::class.simpleName ?: ""
val map: Map<String, List<Int>> = emptyMap()
val star: List<*> = listOf<Any>()
val fn: (Int, String) -> Unit = { _, _ -> }
val suspending: suspend CoroutineScope.() -> Unit = {}
val handlers: Map<String, (Event) -> Boolean> = mapOf()
val nullable: Box<String?>? = null
val nested: Array<out Array<in Number>> = arrayOf()
val definite: (T & Any)? = null
val made = mutableListOf<Pair<String, Int>>()
val call = typeName<List<String>>()

fun compare(a: Int, b: Int, c: Int, d: Int) {
    val lt = a < b
    val both = a < b && c > d
    val chain = if (a < b) c else d
    val sum = a < b + 1
    when {
        a < 0 -> println("negative")
        a > b -> println("bigger")
    }
    val shifted = a < (b shl 2)
}


// ---- lambdas.kt ----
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


// ---- numbers.kt ----
val ints = listOf(0, 7, 1_000_000, 0x1F, 0XFF_EC_DE, 0b1010, 0B1111_0000)
val longs = listOf(1L, 0xFFL, 0b1L)
val unsigned = listOf(1u, 2U, 3uL, 0xFFUL, 0b1u)
val doubles = listOf(1.5, .5, 3.14e10, 1e-3, 2E+5, 1_000.000_1)
val floats = listOf(1f, 1.5F, .5f, 1e3f)
val member = 1.toString() + 2.5.toInt()
val ranges = (1..10) + (0..<5) + (10 downTo 1 step 2)
val shifts = 1 shl 4 or (8 ushr 1)


// ---- script.kts ----
#!/usr/bin/env kotlin

plugins {
    kotlin("jvm") version "2.1.0"
    application
}

val greeting: String by extra
dependencies {
    implementation("org.example:garden:1.0")
    testImplementation(kotlin("test"))
}

tasks.register("hello") {
    doLast { println("Hello, ${project.name}!") }
}


// ---- soft-keywords.kt ----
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


// ---- strings.kt ----
val plain = "seed packet"
val escapes = "tab\there \"quoted\" \\ back \$5 é \n"
val char = 'a'
val chars = listOf('\'', '\\', '\n', 'A', '$')
val name = "Ada"
val short = "hello $name and $this, not $5 or $ alone"
val long = "sum is ${1 + 2} and ${name.length} letters"
val nested = "outer ${if (name.isEmpty()) "none" else "inner ${name.uppercase()}"} done"
val braces = "count ${listOf(1, 2).map { it * 2 }.sum()} items"
val map = "${mapOf("a" to 1)["a"]}"
val raw = """
    |Dear $name,
    |total: ${3 * 4}
    |a "quote" and \n stays as is
    """.trimMargin()
val trailingQuotes = """ends with quotes"""""
val emptyRaw = """"""
val dollars = $$"""
    {"$schema": "$$name", "id": "$${name.length}"}
    """
val oneLine = $$"price: $5, real: $$name"
val three = $$$"keep $$it but read $$$name"
val backtick = "${`class`} and $`class`"


// ---- unfinished-comment.kt ----
val a = 1
/* outer /* inner */
val b = 2


// ---- unfinished-raw-string.kt ----
val raw = """
  line $name
  ${size


// ---- unfinished-string.kt ----
val name = "Ada"
val open = "hello ${name.length
val after = 1
val s = "unclosed
fun next() = 2


// ---- unfinished-template.kt ----
val a = "x ${ listOf(1).map { it }
val b = 2
val c = "${ d
val e = 3
