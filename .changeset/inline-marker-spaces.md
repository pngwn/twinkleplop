---
"@twinkleplop/core": patch
---

A marker inside a line is now removed with the whitespace around it, so `// keep [!add] this` shows `// keep this` and `a(/*[!hl]*/)` shows `a()`, not a marker-wide run of spaces.
