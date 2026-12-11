---
"@twinkleplop/javascript": patch
"@twinkleplop/typescript": patch
"@twinkleplop/tsx": patch
---

In a template `${ }` hole, a `{` at the start or after an operator, `(`, `[` or `,` is an object, so `${{} / 2}` divides.
