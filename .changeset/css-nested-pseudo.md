---
"@twinkleplop/css": patch
---

A nested selector with a pseudo-class, such as `.bc:hover` or `:hover` inside a block, is now read as a selector, so its `{` opens a block instead of being lost in a declaration.
