---
"@twinkleplop/core": patch
---

A watcher no longer copies the whole state stack on every character, so a watched run on deep nesting takes time in line with its length.
