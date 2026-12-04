---
"@twinkleplop/core": patch
---

`within(start, end, token, { multiline: false })` now ends at a line break (`\n`, `\r\n` or `\r`) without taking it, and the next line starts fresh. Before, the line break was skipped and the match carried on into the next line. An escaped line break, CRLF included, still carries the match on.
