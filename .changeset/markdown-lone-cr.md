---
"@twinkleplop/markdown": patch
---

A lone CR now ends a line as LF and CRLF do, so a heading, list item, fence or link definition after one starts a new block, and a backslash at the end of a heading is heading text. With CRLF, a thematic break now takes its line end, a backslash before the line end is a hard break, and the `\r` is no longer part of a fence info string, heading, or unclosed bold, italic, code or link text token, as with LF.
