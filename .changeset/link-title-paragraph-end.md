---
"@twinkleplop/markdown": patch
"@twinkleplop/mdsvex": patch
---

A link title that runs over a line break is now one `url_title` with its line break in it, and an unclosed title ends before the next blank line instead of running on to the end of the document. In a block quote, the `>` markers that start the title's next line are `blockquote_marker` again. A title in a heading ends at the end of the heading's line. Markdown exports `link_title_states`, the title states mdsvex builds on.
