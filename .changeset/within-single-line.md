---
"@twinkleplop/core": patch
---

`within(start, end, token, { multiline: false })` now ends before a line break (`\n`, `\r\n` or `\r`) instead of skipping it and carrying on, while an escaped line break, CRLF included, still carries the match on.
