---
"@twinkleplop/bash": patch
---

A backslash outside quotes now escapes a space, tab or ASCII punctuation char, so `\"` no longer opens a string and `\$` is no longer a variable, and before a CRLF it continues the line.
