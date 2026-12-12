<!-- documented grammar-level limitations. the expression body skips `"` -->
<!-- and `'` strings, template literals, regex literals and comments, and -->
<!-- nests `{ }` and `${ }`. from a `/` after a `)`, a `>` after a value, -->
<!-- or `of` to the `}` that closes its `{ }` or `${ }`, it tracks nested -->
<!-- `{...}` by counting and reads a backtick or regex as plain text. -->

<!-- 1. a regex whose first `/` sits immediately after `{` is read as the -->
<!-- close-block sigil (shared with `{/if}`, `{/each}`, etc). -->
<p>{/ab/.test(s)}</p>

<!-- 2. a regex literal containing `}` does not close the expression early -->
<!-- when the `/` is not at the start of the body. -->
<p>{x.match(/}/)}</p>
