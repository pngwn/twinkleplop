---
"@twinkleplop/core": patch
---

Markers are now found in comments from an embedded language even when the host grammar has no comments of its own, such as `# [!hl]` after a command in a shell session. Markers inside comments in markdown code fences are now hidden too.
