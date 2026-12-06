---
"@twinkleplop/toml": patch
---

An unclosed table header or inline table, such as `["oops]` or `a = { b = 1`, now ends at the line break, so the next line reads fresh.
