---
"@twinkleplop/html": patch
---

A `</` inside a `<script>` or `<style>` body, such as in a string or comment, no longer ends the body early and drops its colors; only `</script` or `</style` followed by whitespace, `/` or `>` closes it, as in a browser.
