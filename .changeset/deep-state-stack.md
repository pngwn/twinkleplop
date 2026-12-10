---
"@twinkleplop/core": patch
---

Keep every state when a grammar nests more than 256 deep. The state stack used to drop states past 256, so input nested that deep could read as the top level from there on, and some grammars then re-read the rest of the input at every step.
