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
