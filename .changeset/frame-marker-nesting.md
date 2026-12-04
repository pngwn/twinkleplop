---
"@twinkleplop/core": patch
---

Brace kinds now stay right when a class body sits inside parentheses, as in `f(class { m() {} })`, so the blocks after it are no longer read as class bodies.
