---
"@twinkleplop/mdsvex": patch
---

A quoted directive value such as `:name[label](a="oops` now ends at the line break. Template expressions get the Svelte changes: an unclosed string ends at the line break, template literals and regex literals are skipped whole, and `{:else if}` may have any gap.
