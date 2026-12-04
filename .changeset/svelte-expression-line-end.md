---
"@twinkleplop/svelte": patch
---

An unclosed string in a template expression, such as `{f('oops}`, now ends at the line break, and a quote, backtick or `}` in a template or regex literal no longer closes an expression without nested braces.
