---
"@twinkleplop/mdsvex": patch
---

A `<!--` that does not close before its paragraph ends is now text instead of a comment that runs to the end of the file, a `<!--` that starts a line still runs to its `-->` over blank lines, and `<!-->` and `<!--->` are whole comments.
