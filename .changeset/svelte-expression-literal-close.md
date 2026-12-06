---
"@twinkleplop/svelte": patch
---

A quote, backtick or `}` inside a template literal or regex in a template expression without nested braces, such as `` {s.replace(/`/g, '')} ``, no longer closes the expression early.
