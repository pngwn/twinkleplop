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
