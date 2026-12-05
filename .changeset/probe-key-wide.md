---
"@twinkleplop/core": patch
---

A failed probe now skips only its own rule in grammars with more than 256 states and in inputs longer than 65536 characters. Before, its key could match another state's rule or a rule 65536 characters later, and that rule was skipped. A state with more than 255 rules is now a compile error.
