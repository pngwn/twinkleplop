---
"@twinkleplop/javascript": patch
"@twinkleplop/html": patch
"@twinkleplop/http": patch
"@twinkleplop/typescript": patch
"@twinkleplop/tsx": patch
"@twinkleplop/svelte": patch
"@twinkleplop/mdsvex": patch
"@twinkleplop/twoslash": patch
"@twinkleplop/twoslash-svelte": patch
---

An unclosed `'` or `"` string now ends at the end of its line, so a half-typed line no longer colors every line after it. A backslash before the line break still carries the string on, and template literals still cross lines.
