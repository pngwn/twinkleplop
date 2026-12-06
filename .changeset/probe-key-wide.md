---
"@twinkleplop/core": patch
---

A failed probe now skips only its own rule, so grammars with over 256 states or inputs over 65536 characters no longer skip an unrelated rule; a state with over 255 rules is a compile error.
