---
"@twinkleplop/markdown": patch
---

An html comment like `<!-- note -->` is now a comment token instead of an autolink, so a marker such as `<!-- [!hl] -->` inside it is found and hidden.
Markers inside comments in code fences are now hidden too.
