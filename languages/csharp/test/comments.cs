// a line comment
/* a block
   comment */
/** not a doc block in this grammar */
//// four slashes: a plain comment
/// <summary>
/// Adds <paramref name="a"/> to <c>b</c> &amp; returns the sum.
/// </summary>
/// <param name="a">The first value.</param>
/// <param name='b'>The second value.</param>
/// <returns>a + b, as in <see cref="M:Math.Add(int, int)"/>.</returns>
/// <exception cref="OverflowException">When a &lt; b.</exception>
/// <remarks>Compare a < b by hand.</remarks>
public int Add(int a, int b) => a + b; // trailing
int x = 1 /* inline */ + 2;
