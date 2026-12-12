---
"@twinkleplop/markdown": patch
---

A link reference definition, such as `[a]: https://example.com "title"`, now gives its label link_text tokens, its `:` a punctuation token, its destination url tokens and its title url_title tokens, at the start of a block and not inside a paragraph.
