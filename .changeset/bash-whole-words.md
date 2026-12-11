---
"@twinkleplop/bash": patch
---

A bash keyword, builtin, boolean, `[[`, `]]`, `:` or heredoc delimiter now matches only as a whole shell word, so `for-each`, `done.sh`, `x=true`, `https:` and `EOF-x` no longer get keyword colours.
