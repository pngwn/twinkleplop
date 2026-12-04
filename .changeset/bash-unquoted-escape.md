---
"@twinkleplop/bash": patch
"@twinkleplop/shellsession": patch
"@twinkleplop/http": patch
---

A backslash outside quotes now escapes a space, a tab or an ASCII punctuation char, so `\"` no longer opens a string, `\$` is no longer a variable, and a backslash before a CRLF is a line continuation. Inside double quotes a `$` that starts no expansion is string text, so `"a$"` and `"^foo$"` close where they should.
