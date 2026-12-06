---
"@twinkleplop/core": patch
---

A watcher no longer copies the whole state stack on every character, so a watched run of deeply nested text takes time in proportion to its length.
