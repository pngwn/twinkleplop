---
"@twinkleplop/core": minor
---

Many unclosed `<` in a row no longer slow TypeScript type highlighting down more and more with each one; the new `angle_group_closes` export finds where every angle group closes in one pass.
