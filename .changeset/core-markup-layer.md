---
"@twinkleplop/core": minor
---

A tokenize result can carry a `markup` layer of html wraps, points and after-line html, which `to_html`, `to_parts` and `to_lines` write around the tokens with the other render options applying as usual. `range` and `held_tail` refuse a result with a layer.
