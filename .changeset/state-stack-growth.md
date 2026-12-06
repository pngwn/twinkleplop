---
"@twinkleplop/core": patch
---

The state stack grows past 256 nested states, so text after deep nesting returns to the right state instead of reading as if at the top level.
