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
