---
"@twinkleplop/css": patch
"@twinkleplop/html": patch
"@twinkleplop/http": patch
"@twinkleplop/javascript": patch
"@twinkleplop/typescript": patch
"@twinkleplop/tsx": patch
"@twinkleplop/svelte": patch
"@twinkleplop/mdsvex": patch
"@twinkleplop/twoslash": patch
"@twinkleplop/twoslash-svelte": patch
---

An unclosed string now ends at the end of its line, or at a form feed, so the rules after it are no longer colored as string. An escaped line break still carries the string on.
