---
"@twinkleplop/css": patch
---

A selector name now keeps non-ASCII letters, such as the `é` in `.café`, and a name that starts with an escape, such as `\31 23`, gets an escape token instead of being read as numbers or an at-rule.
