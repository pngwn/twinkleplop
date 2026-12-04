---
"@twinkleplop/javascript": patch
"@twinkleplop/typescript": patch
"@twinkleplop/tsx": patch
---

Words that are keywords only in some places, such as `async`, `let`, `static`, `type` or `module`, now read as names before a `)`, `,`, `.`, `=` or most operators, as in `f(a, async)`.
