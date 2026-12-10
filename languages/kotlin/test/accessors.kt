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
