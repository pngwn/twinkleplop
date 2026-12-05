---
"@twinkleplop/core": patch
"@twinkleplop/javascript": patch
"@twinkleplop/typescript": patch
"@twinkleplop/tsx": patch
---

A class body inside parentheses, as in `f(class { m() {} })`, now takes its own `{`, so the blocks after it no longer read as class bodies.
