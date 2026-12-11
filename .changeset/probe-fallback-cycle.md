---
"@twinkleplop/core": patch
---

Tokenizing no longer hangs on a grammar where probe fallbacks lead back to the same probe without reading any input; the first probe in such a chain now fails as if it had no fallback.
