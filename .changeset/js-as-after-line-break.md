---
"@twinkleplop/javascript": patch
"@twinkleplop/typescript": patch
"@twinkleplop/tsx": patch
---

`as` and `satisfies` at the start of a line after a finished expression now read as names, as TypeScript reads them. In import and export lists, `export as namespace` and mapped types they stay keywords.
