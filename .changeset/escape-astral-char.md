---
"@twinkleplop/core": minor
"@twinkleplop/bash": patch
"@twinkleplop/css": patch
"@twinkleplop/go": patch
"@twinkleplop/javascript": patch
"@twinkleplop/json": patch
"@twinkleplop/python": patch
"@twinkleplop/toml": patch
---

An escape now takes a whole astral char, such as an emoji, in javascript, json, css, python, go, toml and bash `$'...'` strings; core exports `HIGH_SURROGATE`, `LOW_SURROGATE` and `astral_escape` so other grammars can do the same.
