---
"@twinkleplop/bash": patch
---

A bash word is now a function only when `(` follows it directly or after spaces, so `git:(main)`, `foo:(bar)` and `a@(b)` no longer colour the word as a function.
