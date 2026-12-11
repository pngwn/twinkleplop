---
"@twinkleplop/javascript": patch
"@twinkleplop/typescript": patch
"@twinkleplop/tsx": patch
---

A `}` right after a slash read as division, as in `/}/.test(s)` after a misread, no longer closes a block, so `.test` after it stays a call.
