---
"@twinkleplop/mdsvex": patch
---

An inline `<!--` that does not close before its paragraph ends is now text instead of a comment that runs to the end of the file, `<!-->` and `<!--->` are whole comments, and a code span no longer runs over a blank line of spaces, a heading, a comment line or into the next list item.
