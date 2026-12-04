---
"@twinkleplop/javascript": patch
"@twinkleplop/typescript": patch
"@twinkleplop/tsx": patch
"@twinkleplop/svelte": patch
---

An unclosed `'` or `"` string now ends at the end of its line, so a half-typed line no longer colors every line after it, while a backslash before the break still carries it on.
