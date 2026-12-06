---
"@twinkleplop/core": patch
---

Compiling a grammar is about 8% faster: states share the char codes of a repeated pattern, and a state with no multi-char pattern makes no pattern table.
