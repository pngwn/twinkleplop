---
"@twinkleplop/go": patch
---

An unclosed string or rune now ends at the end of its line, and a raw CR in one is string text, as the spec allows. Raw strings still cross lines.
