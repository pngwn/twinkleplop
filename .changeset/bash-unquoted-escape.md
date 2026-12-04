---
"@twinkleplop/bash": patch
"@twinkleplop/shellsession": patch
"@twinkleplop/http": patch
---

A backslash outside quotes now escapes the next character, so `\"` and `\'` no longer open a string that runs to the end of the snippet, and `\$` is no longer a variable. The pair is tokenized as `string_escape`. A line continuation before a CRLF is now an `operator`, as it is before a LF. Inside a double-quoted string, `$"` and `$'` no longer open a new string, so `"a$"` and `"^foo$"` close where they should, and a `$` that starts no expansion there is string text, not an `operator`. Shell sessions and the shell commands in HTTP files get this through the bash grammar.
