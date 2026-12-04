---
"@twinkleplop/svelte": patch
---

An unclosed string in a template expression, such as `{f('oops}`, now ends at the line break instead of holding the expression open to the end of the file. Template literals and regex literals in an expression are skipped whole, so a quote, a backtick or a `}` inside one no longer opens a string or closes the expression. `{:else if}` may have any spaces, tabs or line breaks between `else` and `if`.
