---
"@twinkleplop/core": patch
---

A read-ahead that runs to the end of the input is no longer read again by every later read-ahead that reaches the same text, so one long line of unclosed Svelte expressions stays linear.
