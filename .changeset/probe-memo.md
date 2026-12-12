---
"@twinkleplop/core": patch
---

A long line of unclosed openers (such as `[`, `*` or `_` in mdsvex) now tokenizes in linear time: a look-ahead that reaches a place an earlier one already read from, in the same state, reuses where that one ended.
