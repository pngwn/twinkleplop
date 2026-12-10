// a line comment with "quotes" and /* an opener
/* a block comment
   over lines, with // inside */
/**/ int empty;
/***/ int stars;
/**
 * Returns the sum of two values, as in {@code add(1, 2) == 3} or
 * {@link Math#addExact(int, int)}. An email someone@example.com is text.
 *
 * <p>Nested braces {@code new int[] {1, {2}}} stay inside the tag.
 *
 * @param a the first value
 * @param <T> a type parameter
 * @return the sum
 * @throws java.lang.ArithmeticException when it overflows
 * @exception IllegalStateException never
 * @see Math
 * @deprecated use {@link Math#addExact}
 */
int add(int a, int b) { return a + b; }

/** @return one line */ int one() { return 1; }

/// A Markdown doc comment.
/// @param x a value, with `code`
/// {@inheritDoc}
void markdown(int x) {}
