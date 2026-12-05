---
"@twinkleplop/core": patch
---

`compound_compose` takes a `pairs` style check: an open of a style already open nests, instead of closing that style, when the check says both opens surely pair with their closes.
