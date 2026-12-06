---
"@twinkleplop/core": minor
"@twinkleplop/toml": patch
---

A TOML escape now takes a whole astral char, such as `"\😀"`, instead of splitting it. Core exports `HIGH_SURROGATE` and `LOW_SURROGATE` range tags for the two halves.
