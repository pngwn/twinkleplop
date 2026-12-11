---
"@twinkleplop/core": patch
"@twinkleplop/toml": patch
"@twinkleplop/html": patch
"@twinkleplop/svelte": patch
"@twinkleplop/dockerfile": patch
"@twinkleplop/http": patch
---

A keyword followed by `-` no longer matches where names can hold dashes, such as `true-x` in toml or a `<script-x>` custom element in html and svelte.
