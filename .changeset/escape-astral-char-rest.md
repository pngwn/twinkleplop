---
"@twinkleplop/c": patch
"@twinkleplop/cpp": patch
"@twinkleplop/dockerfile": patch
"@twinkleplop/ini": patch
"@twinkleplop/jsonc": patch
"@twinkleplop/rust": patch
"@twinkleplop/sql": patch
"@twinkleplop/yaml": patch
---

An escape now takes a whole astral char, such as an emoji, in c, cpp, dockerfile, ini, jsonc, rust, sql and yaml strings, so `"\😀"` is one escape instead of being split in two.
