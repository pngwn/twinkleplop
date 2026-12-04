---
"@twinkleplop/javascript": patch
"@twinkleplop/typescript": patch
"@twinkleplop/tsx": patch
"@twinkleplop/css": patch
"@twinkleplop/json": patch
"@twinkleplop/python": patch
"@twinkleplop/go": patch
"@twinkleplop/toml": patch
"@twinkleplop/svelte": patch
"@twinkleplop/mdsvex": patch
"@twinkleplop/html": patch
"@twinkleplop/http": patch
"@twinkleplop/twoslash": patch
"@twinkleplop/twoslash-svelte": patch
---

An unclosed single-line string now ends at the end of its line, so a half-typed line no longer colors every line after it. Strings that can cross lines still do: template literals, triple-quoted Python strings, Go raw strings and TOML multi-line strings. A backslash before the line break still carries the string on where the language allows it, in LF and CRLF files alike. In Go a raw CR is string text, as the spec allows, and only a newline ends the string.

TypeScript, TSX and Svelte scripts get this through the JavaScript grammar. HTML `<script>` and `<style>` blocks, HTTP bodies and twoslash code get it through the languages they embed. Svelte (and mdsvex) template expressions such as `{f('oops}` no longer stay open to the end of the file, and a template literal in one is now skipped as a whole, `${…}` holes included: quotes inside it may pair across its lines, and a nested one such as ``{`a ${`b}`} c`}`` closes at the right `}`. A regex literal in one is skipped too, so a quote, a backtick or a `}` inside it (``{s.replace(/`/g, '')}``) no longer opens a string or closes the expression; a `/` is a regex after an operator, an opening bracket or a keyword such as `return`, and a division after a value. In mdsvex, a quoted directive value such as `:name[label](a="oops` also ends at the line break now.
