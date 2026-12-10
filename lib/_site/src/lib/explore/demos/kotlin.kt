package garden.plots

import kotlin.time.Duration.Companion.days

/**
 * A plot of [Plant]s with a watering schedule.
 *
 * @param name shown on the label
 * @property rows planted rows, oldest first
 * @throws IllegalArgumentException when [name] is blank
 */
@JvmInline
value class PlotId(val value: Int)

sealed interface Event {
    data class Watered(val litres: Double) : Event
    data object Harvested : Event
}

class Plot<out P : Plant>(
    @get:JvmName("label") val name: String,
    private val rows: MutableList<@UnsafeVariance P> = mutableListOf(),
) {
    var lastWatered: Long = 0L
        private set

    val isDry: Boolean
        get() = System.currentTimeMillis() - lastWatered > 3.days.inWholeMilliseconds

    var note: String = ""
        set(value) {
            field = value.trim()
        }

    suspend fun water(litres: Double = 1.5, onDone: (Event) -> Unit = {}) {
        require(litres > 0 && rows.size < MAX_ROWS) { "nothing to water in $name" }
        lastWatered = System.currentTimeMillis()
        onDone(Event.Watered(litres))
    }

    fun describe(event: Event?): String = when (event) {
        null -> "quiet"
        is Event.Watered -> "watered ${event.litres}L at ${lastWatered / 1_000}s"
        Event.Harvested -> """
            |harvested $name
            |rows: ${rows.joinToString { it.kind }}
            """.trimMargin()
    }

    companion object {
        const val MAX_ROWS = 0x20
        private val cache by lazy { HashMap<PlotId, Plot<*>>() }
    }
}

fun <T : Comparable<T>> List<T>.middle(): T? = sortedBy { it }.getOrNull(size / 2)

fun main() {
    val plot = Plot<Plant>("north")
    val json = $$"""{"$schema": "plot", "name": "$${plot.name}"}"""
    outer@ for (i in 0..<10) {
        if (i % 2 == 0 && i < 8) continue@outer
        listOf(1, 2).forEach { n -> if (n > i) return@forEach }
    }
    val sizes = mapOf("a" to 1u, "b" to 2UL).map { (key, size) -> "$key=$size" }
    println(plot.note.ifEmpty { "no note" } + json.length + sizes)
    /* /* nested */ comments */ val `backtick name` = 'A'
}
