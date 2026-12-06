---
"@twinkleplop/core": patch
---

For an open input, `stable_end` now stops before a nested emphasis of one kind whose closes have not arrived, since `compound_compose` may still change how it nests.
