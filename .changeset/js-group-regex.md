---
"@twinkleplop/javascript": patch
"@twinkleplop/typescript": patch
"@twinkleplop/tsx": patch
---

In a group inside call arguments, as in `f(((x) => /re/.test(x)))`, a `/` where an expression starts now opens a regex, and a `;` inside it stays in the regex.
