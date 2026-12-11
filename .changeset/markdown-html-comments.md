---
"@twinkleplop/markdown": patch
---

An html comment that starts a line (also after `>` or a list marker) is now a comment token that runs to its `-->`, so a marker such as `<!-- [!hl] -->` inside it is found and hidden. A comment in the middle of a paragraph is still read as before.
Markers inside comments in code fences are now hidden too.
