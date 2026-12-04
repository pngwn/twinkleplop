---
"@twinkleplop/javascript": patch
"@twinkleplop/css": patch
"@twinkleplop/json": patch
"@twinkleplop/python": patch
"@twinkleplop/go": patch
"@twinkleplop/toml": patch
"@twinkleplop/svelte": patch
"@twinkleplop/mdsvex": patch
---

An unclosed single-line string now ends at the end of its line, so a half-typed line no longer colors every line after it. Strings that can cross lines still do: template literals, triple-quoted Python strings, Go raw strings and TOML multi-line strings. A backslash before the line break still carries the string on where the language allows it, in LF and CRLF files alike. TypeScript, TSX and Svelte scripts get this through the JavaScript grammar, and Svelte (and mdsvex) template expressions such as `{f('oops}` no longer stay open to the end of the file. In mdsvex, a quoted directive value such as `:name[label](a="oops` also ends at the line break now.
