<!-- documented grammar-level limitations. the expression body skips `"` -->
<!-- and `'` strings, template literals, regex literals and comments only -->
<!-- for an expression with no nested `{`, no `${` hole and no `/` after a -->
<!-- `}`, a `)`, a `>` after a value, or `of`. any other expression tracks -->
<!-- nested `{...}` by counting and reads a backtick or regex as plain text. -->

<!-- 1. a regex whose first `/` sits immediately after `{` is read as the -->
<!-- close-block sigil (shared with `{/if}`, `{/each}`, etc). -->
<p>{/ab/.test(s)}</p>

<!-- 2. a regex literal containing `}` does not close the expression early -->
<!-- when the `/` is not at the start of the body. -->
<p>{x.match(/}/)}</p>
