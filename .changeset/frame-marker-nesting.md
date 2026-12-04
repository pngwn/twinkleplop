---
"@twinkleplop/core": patch
---

In `frame_track`, a body marker armed inside brackets is taken by the first `{` at its own nesting, and a brace kind rule can test what the `}` before it closed with `closed_kinds`.
