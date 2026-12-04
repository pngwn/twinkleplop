---
"@twinkleplop/core": minor
"@twinkleplop/bash": patch
"@twinkleplop/css": patch
"@twinkleplop/go": patch
"@twinkleplop/javascript": patch
"@twinkleplop/typescript": patch
"@twinkleplop/tsx": patch
"@twinkleplop/svelte": patch
"@twinkleplop/json": patch
"@twinkleplop/python": patch
"@twinkleplop/toml": patch
"@twinkleplop/mdsvex": patch
"@twinkleplop/html": patch
"@twinkleplop/http": patch
"@twinkleplop/twoslash": patch
"@twinkleplop/twoslash-svelte": patch
"@twinkleplop/shellsession": patch
---

An escape now takes a whole astral char, such as an emoji. Before, `'\😀'` split the emoji in two: the backslash and the first half were `string_escape` and the second half was `string`. This is fixed in javascript (and so typescript, tsx and svelte scripts), json, css, python, go, toml and bash `$'...'` strings. Core exports `HIGH_SURROGATE` and `LOW_SURROGATE`, range tags for the two halves, for grammars that need the same.

mdsvex scripts and styles, HTML `<script>` and `<style>` blocks, HTTP bodies and shell commands, twoslash code and shell sessions get this through the languages they embed.
