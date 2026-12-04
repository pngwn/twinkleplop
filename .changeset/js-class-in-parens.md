---
"@twinkleplop/javascript": patch
"@twinkleplop/typescript": patch
"@twinkleplop/tsx": patch
---

A class body inside parentheses, as in `f(class { m() {} })`, now takes its own `{`, so a later block no longer reads as a class body.
