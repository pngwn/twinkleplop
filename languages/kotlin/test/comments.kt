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
