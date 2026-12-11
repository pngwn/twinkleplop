---
"@twinkleplop/javascript": patch
"@twinkleplop/typescript": patch
"@twinkleplop/tsx": patch
---

A word that is a keyword only in some places, such as `get`, `static` or `type`, now reads as a name before `in`, `of`, `instanceof`, `as`, `satisfies` or an index, as in `x = get[0]` or `for (const type of xs)`, unless a class member or declaration starts at it.
