---
"@twinkleplop/svelte": patch
---

An unclosed string in a template expression, such as `{f('oops` with no closing quote on its line, now ends at the line break, and a quote, backtick or `}` in a template or regex literal no longer closes an expression without nested braces.
