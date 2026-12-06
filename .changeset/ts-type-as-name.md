---
"@twinkleplop/javascript": patch
"@twinkleplop/typescript": patch
"@twinkleplop/tsx": patch
---

A name such as `type` or `module` no longer acts as its keyword, so `const type = result.x` keeps `result` and `x` as values and `module.exports = { a: 1 }` reads `a` as a property.
