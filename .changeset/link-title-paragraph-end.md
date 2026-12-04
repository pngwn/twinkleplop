---
"@twinkleplop/markdown": patch
"@twinkleplop/mdsvex": patch
---

A link title may run over line breaks and now ends before the next blank line instead of at the end of the document, or at the end of its line in a heading or an mdsvex table row. On its next lines a `>` after at most 3 columns of indent is a `blockquote_marker`, and any other `>` is title text.
