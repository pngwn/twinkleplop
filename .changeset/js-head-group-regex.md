---
"@twinkleplop/javascript": patch
"@twinkleplop/typescript": patch
"@twinkleplop/tsx": patch
---

A regex right after the `(` of a call or a group inside an `if`, `while`, `for` or `switch` head, as in `if (f(/a;b/))`, now runs past a `;` as it does outside a head.
