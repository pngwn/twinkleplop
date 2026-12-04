---
"@twinkleplop/markdown": patch
"@twinkleplop/mdsvex": patch
---

A link title that runs over a line break is now one `url_title` with its line break in it, and an unclosed title ends before the next blank line instead of running on to the end of the document. It also ends before a line that starts a block quote, and in markdown a title inside a block quote goes on past the `>` markers of its next line, which are `blockquote_marker` again. A title in a heading, or in an mdsvex table row, ends at the end of its line.
