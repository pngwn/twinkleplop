---
"@twinkleplop/javascript": patch
"@twinkleplop/typescript": patch
"@twinkleplop/tsx": patch
---

A `;` inside a regex no longer ends it, so `s.split(/;/)` reads `/;/` as one regex. An unclosed regex now ends only at the line end.
