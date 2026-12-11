---
"@twinkleplop/css": patch
---

An escape in a selector name, such as `.sm\:p-4`, is now a `string_escape` inside the name instead of getting no token or breaking the name apart.
