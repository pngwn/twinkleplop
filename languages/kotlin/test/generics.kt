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
