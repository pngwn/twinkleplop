---
"@twinkleplop/core": minor
---

Add `make_bracket_finder` and the `BracketFinder` type, which find where a bracket closes. A pass can step over a bracketed group instead of walking it, and many unclosed brackets no longer slow highlighting down more and more with each line.
