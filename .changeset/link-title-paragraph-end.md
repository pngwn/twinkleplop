---
"@twinkleplop/markdown": patch
"@twinkleplop/mdsvex": patch
---

A link title that runs over a line break is now one `url_title` with its line break in it, and an unclosed title ends before the next blank line instead of running on to the end of the document. Outside a block quote it also ends before a line that starts one, but a `>` after 4 or more columns of indent starts no block quote, so the title goes on over it. Inside a block quote, including in a list item and on a lazy continuation line without a `>`, a title goes on past the `>` markers of its next line, which are `blockquote_marker` again. A title in a heading, or in an mdsvex table row, ends at the end of its line. In mdsvex the destination of a link definition now ends at a CR as well as a LF, so in a CRLF file the `\r` is no longer colored as part of the url.
