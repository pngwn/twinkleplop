---
"@twinkleplop/javascript": patch
"@twinkleplop/typescript": patch
"@twinkleplop/tsx": patch
---

A `/` after the `}` of a block, or of a function or class declaration, now opens a regex, as in `if (a) {}` followed by `/b/.test(s)` on the next line, and after an object or a function expression it still divides.
