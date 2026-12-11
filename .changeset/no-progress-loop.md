---
"@twinkleplop/core": patch
---

Tokenizing no longer hangs on a grammar whose moves return to the same place without reading any input; a rule that would repeat such a move is skipped there instead.
