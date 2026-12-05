---
"@twinkleplop/core": patch
---

A marker inside a line is now removed with the whitespace around it, so `// keep [!add] this` shows `// keep this` and `f(a /* [!hl] */, 2)` shows `f(a , 2)`, not a marker-wide run of spaces.
