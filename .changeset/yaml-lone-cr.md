---
"@twinkleplop/yaml": patch
---

A lone CR now ends a line as LF and CRLF do, so it ends a comment and a block scalar line, and the next line is no longer read as part of the comment.
