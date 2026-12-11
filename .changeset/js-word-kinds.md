---
"@twinkleplop/javascript": patch
"@twinkleplop/typescript": patch
"@twinkleplop/tsx": patch
---

Words keep their kind in more places: `extends` and `implements` after a class with no name are keywords and name the base class, `class of {}` names a class `of`, `typeof` in a template call argument is a keyword, `enum` and `type` after a case label start a declaration, `let` before `as` is a name, and a type alias in a block names a type. A regex after a block in a function inside a template hole or a `for` head is a regex, and a misread regex in a head no longer turns the block after the head into a regex.
