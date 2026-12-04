---
"@twinkleplop/bash": patch
---

Inside double quotes a `$` that starts no expansion is now string text, so `"a$"` and `"^foo$"` close where they should.
