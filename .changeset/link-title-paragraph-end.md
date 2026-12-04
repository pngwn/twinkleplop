---
"@twinkleplop/markdown": patch
"@twinkleplop/mdsvex": patch
---

A link title that runs over a line break is now one `url_title` with its line break in it, and an unclosed title ends before the next blank line instead of running on to the end of the document. The `>` markers at the start of a title's next line are `blockquote_marker`, and the title goes on after them. A title in a heading, or in an mdsvex table row, ends at the end of its line. In mdsvex the destination of a link definition now ends at a CR as well as a LF, so in a CRLF file the `\r` is no longer colored as part of the url.
