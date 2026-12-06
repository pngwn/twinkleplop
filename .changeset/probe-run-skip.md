---
"@twinkleplop/core": patch
---

A read-ahead now skips a run of chars that keep it in the same state in one step, as other states already did, so grammars that read ahead tokenize faster.
