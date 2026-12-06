---
"@twinkleplop/javascript": patch
"@twinkleplop/typescript": patch
"@twinkleplop/tsx": patch
---

A vertical tab, form feed, or a space or line break outside ASCII (such as U+3000 or U+2028) now reads like a space between tokens, so `for (const x of y)` keeps `of` a keyword with any of them.
