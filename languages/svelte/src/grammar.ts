// Svelte grammar — HTML extended with `{expression}` interpolations,
// `{#if}` / `{#each}` / `{#await}` / `{#key}` / `{#snippet}` block syntax,
// and Svelte element directives (`bind:`, `on:`, `use:`, etc.).
//
// Token model:
//   - `{` and `}` that delimit a Svelte expression, block, or directive
//     emit the `expression` token type (distinct from `punctuation` used
//     for `<`, `>`, `=`, `|`, etc.).
//   - The sigil that introduces a block or at-directive (`#`, `:`, `/`,
//     `@`) emits as `punctuation`; the keyword that follows emits as
//     `svelte_block` — one token type covers every `{#if}`, `{:else}`,
//     `{/each}`, `{@html}`, `{@const}`, etc.
//   - The name `svelte_directive` is reserved for element directive
//     prefixes (`bind:`, `on:`, …); it never applies to `{@…}` forms.
//   - Element directive prefixes (`bind:`, `on:`, `use:`, `transition:`,
//     `in:`, `out:`, `animate:`, `class:`, `style:`, `let:`) emit the full
//     `prefix:` run as a single `svelte_directive` token; the property
//     name follows as a regular `attr_name` and `|` modifier separators
//     are `punctuation`.
//   - Attribute string values support interpolation: `class="foo {bar}"`
//     emits string / expression / expression-body / expression / string,
//     so the `{bar}` is surfaced for JS sub-tokenization.
//
// Scope:
//   - All of HTML's structural tokenization: tags, attrs, comments, doctype.
//   - `<script>` and `<style>` blocks → raw_script / raw_style, routed to
//     the JS / CSS sub-languages by the reclassifier.
//   - Generic `{expression}` interpolation in both text content and
//     attribute values. Body captured as `raw_svelte_expression` (coalesced)
//     and handed to the JS sub-language.
//   - Svelte special elements (`<svelte:component>`, etc.) are emitted as
//     a single `tag_name` span here; a reclassifier splits the `svelte:`
//     namespace in the post-pass.
//
// Known limitations:
//   - Inside a `raw_svelte_expression` body, strings (`"` / `'`), template
//     literals, regex literals and comments (`//…\n`, `/*…*/`) are skipped,
//     so a `}` in them does not close the expression, and `{ }` and `${ }`
//     nest. A `/` after a `)`, a `>` that follows a value, or `of` may start
//     a regex or divide. The stretch that holds one is read as before, from
//     where that stretch starts (the `{` or `${` it is in, or the last
//     `{ }` or template literal with a `${ }` hole before it) to the `}`
//     that closes its `{ }` or `${ }`. So text before the `/` is read the
//     old way too, as in `(x) => /[}]/.test(a) / /b/`. Read as before,
//     braces nest, strings are skipped (across lines too), and a backtick or
//     a regex is plain text, so a `}` or a quote in it can close the
//     expression early or hold it open. See expression_body.
//   - A `{` where an expression may start opens an object, and one after a
//     value a block, so a `/` after `else {}` or a bare `{}` block divides,
//     and one after `function () {}` in an expression starts a regex.
//   - A regex whose first `/` sits immediately after `{` is read as the
//     close-block sigil shared with `{/if}` / `{/each}`.
//   - Dangling sigils (e.g. `{#notARealBlock}`) emit `#` as punctuation
//     and treat the remainder as a JS expression — the grammar does not
//     validate that the keyword after the sigil is a known block.

import {
  ALNUM,
  enter,
  fallback,
  goto,
  keyword,
  leave,
  match,
  on,
  range,
  within,
} from "@twinkleplop/core";
import {
  CONTROL_HEAD_KEYWORDS,
  JS_SPACE,
  NON_ASCII_NAME,
  REGEX_PRECEDING_KEYWORDS,
} from "@twinkleplop/javascript";

import type { GrammarRule, GrammarState } from "@twinkleplop/core";
import * as TOKENS from "@twinkleplop/core/tokens";
import { define_grammar } from "@twinkleplop/core/compile";

// Token type names. Most match the HTML grammar so styles carry over.
// Svelte-specific:
// Distinct type for `{` / `}` that bound a Svelte expression or block.
// Tag name chars include `:` so `<svelte:component>` is a single token at
// this layer. A reclassifier splits `svelte:X` in the post-pass.
const TAG_NAME_CHARS = range([
  ["a", "z"],
  ["A", "Z"],
  ["0", "9"],
  ["-", "-"],
  ["_", "_"],
  [":", ":"],
]);

const ASCII_ALPHA = range([
  ["a", "z"],
  ["A", "Z"],
]);

// Attribute name chars do NOT include `:` or `|` — directive prefixes and
// modifier separators get their own tokens.
const ATTR_NAME_CHARS = range([
  ["a", "z"],
  ["A", "Z"],
  ["0", "9"],
  ["-", "-"],
  ["_", "_"],
]);

// Block keyword bodies (no sigil). Within a single match() the compiler
// sorts descending-length per first-char bucket, so `else if` beats `else`.
const BLOCK_KEYWORDS = [
  "if",
  "each",
  "await",
  "key",
  "snippet",
  "else if",
  "else",
  "then",
  "catch",
];

// At-directive keyword bodies (no sigil).
const AT_DIRECTIVES = ["html", "const", "debug", "render"];

// Element directive prefixes (attribute-level). Each includes the trailing
// `:` so the whole run is one token; the property name after is a regular
// attr-name.
const DIRECTIVE_PREFIXES = [
  "bind:",
  "on:",
  "use:",
  "transition:",
  "in:",
  "out:",
  "animate:",
  "class:",
  "style:",
  "let:",
];

// Rules shared by states that sit inside a tag's opening `<…>` (generic,
// script, style). Directive prefixes + `|` modifier splits + attribute
// string interpolation.
const insideTagRules = [
  on([" ", "\t", "\n", "\r"]),
  match("=", TOKENS.operator),
  match("{", TOKENS.expression, { seal: true, ...enter("expression_body") }),
  match('"', TOKENS.string, enter("attr_string_double")),
  match("'", TOKENS.string, enter("attr_string_single")),
  match(DIRECTIVE_PREFIXES, TOKENS.svelte_directive),
  match("|", TOKENS.punctuation),
  match(ATTR_NAME_CHARS, TOKENS.attr_name),
];

const RAW = TOKENS.raw_svelte_expression;

// a name may hold a non-ascii char, astral ones as their two halves, but not
// a space or line break
const IDENTIFIER_CHARS = [ALNUM, "_", "$", NON_ASCII_NAME];

// the keywords after which a `/` starts a regex. `of` is a keyword only in a
// `for` head, elsewhere it is a name, so a `/` after it may be either
const KEYWORDS_BEFORE_REGEX = [
  ...REGEX_PRECEDING_KEYWORDS.filter((word) => word !== "of"),
  "do",
  "extends",
];

// the spaces and line breaks of javascript
const WHITESPACE = JS_SPACE;

// after these a `/` starts a regex, as in the javascript grammar's
// regex_allow state. after a value a `!` is typescript's non-null assertion,
// so only a `!` that starts an expression leads to a regex
const BEFORE_REGEX = [..."(,=:[&|?;+-*%<>~^"];

const COMMENTS = [within("/*", "*/", RAW, { multiline: true }), within("//", "\n", RAW)];

const LINE_BREAK = ["\n", "\r"];

// the escapes that change how a string, regex or template literal reads. Any
// other `\x` reads as two plain chars. CRLF after a backslash is one break
const STRING_ESCAPES = ["\\\\", '\\"', "\\'", "\\\r\n", "\\\n", "\\\r"];
const REGEX_ESCAPES = ["\\\\", "\\/", "\\[", "\\]"];
const CLASS_ESCAPES = ["\\\\", "\\]"];
const TEMPLATE_ESCAPES = ["\\\\", "\\`", "\\$"];

// The expression states.
//
// expression_body holds the `{` of an expression and emits its closing `}`.
// An expression is a run of text, broken by `{ }` objects and blocks and by
// template literals, whose `${ }` holes are expressions too. Before each run
// is read, a probe (the `expression_probe` states) reads it ahead the way
// the `expression_*` states would. When it reaches the `}` that ends the run,
// or a `{` or `${` that breaks it, with every `/` known to be a regex or a
// division, the run is read by the `expression_*` states: `'` and `"` strings
// end at their line, and template literals, regex literals and comments are
// skipped, so a `}`, quote or backtick in them does not close the
// expression. Otherwise, at a `/` after a `)`, a `>` that follows a value, or
// `of`, which may start a regex (`if (a) /re/`, `a > /re/`) or divide
// (`(a) / 2`, `f<T> / 2`), and at the end of the input, the whole run, from
// its start, and the rest of the `{ }` or `${ }` it is in are read by
// expression_plain, as it was before regexes and template literals were told
// apart: braces nest, `'` and `"` strings may cross lines, and a backtick or
// a `/` opens nothing.
//
// The probe cannot count nested braces, since a probe state cannot take one
// char and move on, so the states that read a run hold the nesting:
// expression_body_full, expression_level, expression_block and
// expression_hole take a `{ }` or `${ }` and its closing `}`. A nested
// `{ }` or template literal with a hole pops back to the one it is in, which
// reads the next run ahead again, so the stack does not grow with siblings.
//
// A `/` is a regex where an expression may start (`name`, as the javascript
// grammar's regex_allow), and a division after a value (`value`). A regex is
// a value, so after it and its flags a `/` divides. After a `.`, `?.` or `#`
// comes a member or private name, even past spaces, line breaks and comments,
// and it is never a keyword, so `a. return / 2` and `this.#if / 2` divide.

// the old reading of an expression, see expression_plain
const PLAIN_RULES = [
  within('"', '"', RAW, { escape: "\\", multiline: true }),
  within("'", "'", RAW, { escape: "\\", multiline: true }),
  ...COMMENTS,
  match("{", RAW, enter("expression_plain_brace")),
  fallback({ token: RAW }),
];

// after a value these lead to a regex. `>` may also close type arguments
// (`f<T> / 2`), see expression_probe_maybe
const BEFORE_REGEX_AFTER_VALUE = BEFORE_REGEX.filter((char) => char !== ">");

// after `of` (a name outside a `for` head) a `/` may divide or start a regex.
// After `if`, `while`, `for` or `with` comes their head, and a `/` right after
// one is a name divided
const MAYBE_KEYWORDS = ["of", ...CONTROL_HEAD_KEYWORDS];

const PROBE_COMMENTS = [
  on("/*", enter("expression_probe_block_comment")),
  on("//", enter("expression_probe_line_comment")),
];

function probe_states(states: Record<string, GrammarRule[]>): Record<string, GrammarState> {
  const out: Record<string, GrammarState> = {};
  for (const [name, rules] of Object.entries(states)) {
    out[name] = { mode: "probe", fallback: "expression_plain", rules };
  }
  return out;
}

/** @type {import("@twinkleplop/core").Grammar} */
export default define_grammar({
  name: "svelte",
  states: {
    // -------------------------------------------------------------------
    // content — top-level template
    // -------------------------------------------------------------------
    content: {
      rules: [
        within("<!--", "-->", TOKENS.comment),
        match(["<!DOCTYPE", "<!doctype"], TOKENS.doctype, enter("doctype")),
        match("</", TOKENS.punctuation, enter("close_tag_start")),
        on("<", enter("lt_probe")),
        // `{` always emits `expression`; brace_start dispatches on
        // the sigil that follows.
        // sealed, so a `}` right before it stays its own token
        match("{", TOKENS.expression, { seal: true, ...enter("brace_start") }),
        fallback({}),
      ],
    },

    // -------------------------------------------------------------------
    // brace_start — just consumed `{`, route on sigil
    // -------------------------------------------------------------------
    //
    // The sigil (`#`, `:`, `/`, `@`) emits as `punctuation`; the
    // keyword that follows emits as `svelte_block` (both block and
    // at-directive families share the same token type). goto() here
    // (not enter) because we're replacing brace_start on the stack —
    // the `{` already pushed the parent state.
    brace_start: {
      rules: [
        on("/", goto("brace_slash")),
        match(["#", ":"], TOKENS.punctuation, goto("block_keyword")),
        match("@", TOKENS.punctuation, goto("at_directive_keyword")),
        fallback(goto("expression_body")),
      ],
    },

    // a `/` after `{` closes a block, unless it opens a comment, as in
    // `{/* note */ value}`
    brace_slash: {
      mode: "probe",
      fallback: "expression_body",
      rules: [on(["//", "/*"], goto("expression_body")), on("/", goto("block_keyword"))],
    },

    // -------------------------------------------------------------------
    // block_keyword — just consumed `#`, `/`, or `:`; match a known
    // block keyword or fall through to expression body.
    // -------------------------------------------------------------------
    block_keyword: {
      rules: [
        // the `/` of a block close, handed over by brace_slash
        match("/", TOKENS.punctuation),
        match(BLOCK_KEYWORDS, TOKENS.svelte_block, goto("expression_body")),
        fallback(goto("expression_body")),
      ],
    },

    // -------------------------------------------------------------------
    // at_directive_keyword — just consumed `@`; the keyword emits as
    // `svelte_block` (same token type as block keywords — `svelte-
    // directive` is reserved for element directive prefixes like
    // `bind:`, `on:`).
    // -------------------------------------------------------------------
    at_directive_keyword: {
      rules: [
        match(AT_DIRECTIVES, TOKENS.svelte_block, goto("expression_body")),
        fallback(goto("expression_body")),
      ],
    },

    // a < only opens a tag when an ascii letter follows, so a < b and <3 stay text
    lt_probe: {
      mode: "probe",
      fallback: "lt_text",
      rules: [
        on(ASCII_ALPHA, enter("lt_tag")),
        on("<", enter("lt_text_before_lt")),
        fallback(enter("lt_text")),
      ],
    },

    lt_tag: {
      rules: [match("<", TOKENS.punctuation, goto("tag_start"))],
    },

    // never entered when the next char is <, so on("<") eats only the one
    lt_text: {
      rules: [on("<"), fallback(leave())],
    },

    // a tokenless pop cannot consume, so the text < of << is emitted as punctuation
    lt_text_before_lt: {
      rules: [match("<", TOKENS.punctuation, leave())],
    },

    // -------------------------------------------------------------------
    // tag_start — fires ONCE, just consumed `<`
    // -------------------------------------------------------------------
    //
    // Special-name rules (script, style, svelte:) live here so they
    // only match at the true start of a tag name. `boundary: true`
    // alone wouldn't be safe — it only checks the char AFTER the
    // pattern, so `<notsvelte:foo>` would match the `svelte` run at
    // position 3 and split the tag name incorrectly. After one name
    // char is consumed we `goto("tag_open")`, which has no keyword
    // rules and just extends the tag-name run.
    tag_start: {
      rules: [
        keyword(["script"], goto("script_attrs"), TOKENS.tag_name),
        keyword(["style"], goto("style_attrs"), TOKENS.tag_name),
        match("svelte", "keyword", {
          boundary: true,
          ...goto("tag_svelte_ns"),
        }),
        match(TAG_NAME_CHARS, TOKENS.tag_name, goto("tag_open")),
      ],
    },

    // -------------------------------------------------------------------
    // tag_svelte_ns — just emitted `svelte` as svelte-element; expect
    // the namespace separator `:`. If something else follows (e.g.
    // `<svelte-foo>`) the fallback routes to tag_open which extends
    // the tag-name run gracefully.
    // -------------------------------------------------------------------
    tag_svelte_ns: {
      rules: [match(":", TOKENS.punctuation, goto("tag_open")), fallback(goto("tag_open"))],
    },

    // -------------------------------------------------------------------
    // tag_open — continuation of a tag name after the first char has
    // been consumed. No keyword rules here so mid-name runs like
    // `<noscript>` don't spuriously match `script` at position 3.
    // -------------------------------------------------------------------
    tag_open: {
      rules: [
        match("/>", TOKENS.punctuation, leave()),
        match(">", TOKENS.punctuation, leave()),
        on([" ", "\t", "\n", "\r"], goto("tag_attrs")),
        match(TAG_NAME_CHARS, TOKENS.tag_name),
      ],
    },

    // -------------------------------------------------------------------
    // tag_attrs — attributes of a generic (or Svelte component) tag
    // -------------------------------------------------------------------
    tag_attrs: {
      rules: [
        match("/>", TOKENS.punctuation, leave()),
        match(">", TOKENS.punctuation, leave()),
        ...insideTagRules,
      ],
    },

    close_tag_start: {
      rules: [
        match("svelte", "keyword", { boundary: true, ...goto("close_tag_svelte_ns") }),
        fallback(goto("close_tag")),
      ],
    },

    close_tag_svelte_ns: {
      rules: [match(":", TOKENS.punctuation, goto("close_tag")), fallback(goto("close_tag"))],
    },

    // -------------------------------------------------------------------
    // close_tag — inside `</name>`
    // -------------------------------------------------------------------
    close_tag: {
      rules: [
        match(">", TOKENS.punctuation, leave()),
        on([" ", "\t", "\n", "\r"]),
        match(TAG_NAME_CHARS, TOKENS.tag_name),
      ],
    },

    // -------------------------------------------------------------------
    // doctype
    // -------------------------------------------------------------------
    doctype: {
      rules: [match(">", TOKENS.punctuation, leave()), fallback({ token: TOKENS.doctype })],
    },

    // -------------------------------------------------------------------
    // script_attrs / script_content — same as HTML
    // -------------------------------------------------------------------
    script_attrs: {
      rules: [
        match("/>", TOKENS.punctuation, leave()),
        match(">", TOKENS.punctuation, goto("script_content")),
        ...insideTagRules,
      ],
    },

    // See the comment on script_content in the HTML grammar — the
    // closer is split via a probe chain so `</script>` emits three
    // tokens (`</` tag-boundary · `script` tag-name · `>` tag-
    // boundary) instead of one atomic tag-name span.
    script_content: {
      rules: [on("</", enter("script_close_probe")), fallback({ token: TOKENS.raw_script })],
    },

    script_close_probe: {
      mode: "probe",
      fallback: "script_close_fail",
      rules: [on("script>", goto("script_close_emit"))],
    },

    script_close_fail: {
      rules: [match("<", TOKENS.raw_script, leave())],
    },

    script_close_emit: {
      rules: [match("</", TOKENS.punctuation, goto("script_close_name"))],
    },

    script_close_name: {
      rules: [match("script", TOKENS.tag_name, goto("script_close_gt"))],
    },

    script_close_gt: {
      rules: [match(">", TOKENS.punctuation, leave())],
    },

    // -------------------------------------------------------------------
    // style_attrs / style_content — same as HTML
    // -------------------------------------------------------------------
    style_attrs: {
      rules: [
        match("/>", TOKENS.punctuation, leave()),
        match(">", TOKENS.punctuation, goto("style_content")),
        ...insideTagRules,
      ],
    },

    style_content: {
      rules: [on("</", enter("style_close_probe")), fallback({ token: TOKENS.raw_style })],
    },

    style_close_probe: {
      mode: "probe",
      fallback: "style_close_fail",
      rules: [on("style>", goto("style_close_emit"))],
    },

    style_close_fail: {
      rules: [match("<", TOKENS.raw_style, leave())],
    },

    style_close_emit: {
      rules: [match("</", TOKENS.punctuation, goto("style_close_name"))],
    },

    style_close_name: {
      rules: [match("style", TOKENS.tag_name, goto("style_close_gt"))],
    },

    style_close_gt: {
      rules: [match(">", TOKENS.punctuation, leave())],
    },

    // -------------------------------------------------------------------
    // attr_string_double / attr_string_single — quoted attr values
    // -------------------------------------------------------------------
    //
    // Svelte interpolates `{…}` inside quoted attribute strings, so a
    // dedicated state is needed (within() would swallow the whole
    // string). Literal string chunks emit `string` and coalesce with
    // the opening / closing quote tokens.
    attr_string_double: {
      rules: [
        match('"', TOKENS.string, leave()),
        match("{", TOKENS.expression, { seal: true, ...enter("expression_body") }),
        fallback({ token: TOKENS.string }),
      ],
    },

    attr_string_single: {
      rules: [
        match("'", TOKENS.string, leave()),
        match("{", TOKENS.expression, { seal: true, ...enter("expression_body") }),
        fallback({ token: TOKENS.string }),
      ],
    },

    // -------------------------------------------------------------------
    // expression_body — the `{…}` of an expression
    // -------------------------------------------------------------------
    //
    // It is pushed from wherever the `{` was read (content, tag_attrs, an
    // attr_string_*, a block or directive keyword) and emits the closing
    // `}`. The probe below picks how the body between reads; the body states
    // pop back here before the `}`.
    expression_body: {
      rules: [match("}", TOKENS.expression, leave()), fallback(goto("expression_probe_quick"))],
    },

    // an expression with no `/`, backtick or nested `{`, whose strings close
    // on their line, reads the same both ways, and the old reading is the
    // cheap one. Anything else starts the probe below over from the `{`
    ...probe_states({
      expression_probe_quick: [
        on("}", enter("expression_plain")),
        on('"', enter("expression_probe_quick_double")),
        on("'", enter("expression_probe_quick_single")),
        on(["/", "`", "{"], goto("expression_body_full")),
        fallback({}),
      ],
      expression_probe_quick_double: [
        on(STRING_ESCAPES),
        on('"', goto("expression_probe_end_string")),
        on(LINE_BREAK, goto("expression_body_full")),
        fallback({}),
      ],
      expression_probe_quick_single: [
        on(STRING_ESCAPES),
        on("'", goto("expression_probe_end_string")),
        on(LINE_BREAK, goto("expression_body_full")),
        fallback({}),
      ],
    }),
    expression_body_full: {
      rules: [match("}", TOKENS.expression, leave()), fallback(goto("expression_probe"))],
    },

    // -------------------------------------------------------------------
    // expression_plain, expression_plain_brace — the old reading
    // -------------------------------------------------------------------
    expression_plain: {
      rules: [on("}", leave()), ...PLAIN_RULES],
    },

    expression_plain_brace: {
      rules: [match("}", RAW, leave()), ...PLAIN_RULES],
    },

    // -------------------------------------------------------------------
    // expression_name … expression_string_single — the new reading
    // -------------------------------------------------------------------
    expression_name: {
      rules: [
        on("}", leave()),
        ...COMMENTS,
        match("/", RAW, goto("expression_regex")),
        match("{", RAW, goto("expression_level")),
        keyword(KEYWORDS_BEFORE_REGEX, {}, RAW),
        match(IDENTIFIER_CHARS, RAW, goto("expression_word")),
        match("#", RAW, goto("expression_member")),
        match([...BEFORE_REGEX, "!", ...WHITESPACE], RAW),
        fallback(goto("expression_value")),
      ],
    },

    // a `>` or `)` here is followed by no `/`, or the probe would have
    // picked the old reading, so it stays a value
    expression_value: {
      rules: [
        on("}", leave()),
        ...COMMENTS,
        match("/", RAW, goto("expression_name")),
        match("{", RAW, goto("expression_block")),
        keyword(KEYWORDS_BEFORE_REGEX, goto("expression_name"), RAW),
        match("...", RAW, goto("expression_name")),
        match(IDENTIFIER_CHARS, RAW, goto("expression_word")),
        match([".", "#"], RAW, goto("expression_member")),
        match(["++", "--"], RAW),
        match(BEFORE_REGEX_AFTER_VALUE, RAW, goto("expression_name")),
        match("`", RAW, goto("expression_template")),
        match('"', RAW, enter("expression_string_double")),
        match("'", RAW, enter("expression_string_single")),
        fallback({ token: RAW }),
      ],
    },

    expression_word: {
      rules: [match(IDENTIFIER_CHARS, RAW), fallback(goto("expression_value"))],
    },

    expression_member: {
      rules: [
        ...COMMENTS,
        match([...WHITESPACE, "#"], RAW),
        match(IDENTIFIER_CHARS, RAW, goto("expression_word")),
        fallback(goto("expression_value")),
      ],
    },

    // a regex literal ends at its closing unescaped `/` outside a `[…]`
    // class, then its flags are a word, or before the line break
    expression_regex: {
      rules: [
        match(REGEX_ESCAPES, RAW),
        match("/", RAW, goto("expression_word")),
        match("[", RAW, enter("expression_regex_class")),
        on(LINE_BREAK, goto("expression_name")),
        fallback({ token: RAW }),
      ],
    },

    expression_regex_class: {
      rules: [
        match(CLASS_ESCAPES, RAW),
        match("]", RAW, leave()),
        on(LINE_BREAK, leave()),
        fallback({ token: RAW }),
      ],
    },

    // a template literal may cross lines. The read ahead that picked this
    // reading read past one with no `${ }` hole, so after it comes a value
    expression_template: {
      rules: [
        match(TEMPLATE_ESCAPES, RAW),
        match("`", RAW, goto("expression_value")),
        match("${", RAW, goto("expression_hole")),
        fallback({ token: RAW }),
      ],
    },

    // the rest of a template literal after a `${ }` hole. The read ahead
    // stopped at the hole, so after the closing backtick the rest of the
    // level is read ahead again
    expression_template_tail: {
      rules: [
        match(TEMPLATE_ESCAPES, RAW),
        match("`", RAW, goto("expression_after_value")),
        match("${", RAW, goto("expression_hole")),
        fallback({ token: RAW }),
      ],
    },

    // a `{ }` or `${ }` inside an expression. It holds the frame its body
    // pops back to, takes the closing `}`, and goes on after it. Its body is
    // read ahead like a whole expression, and each run of it again when a
    // nested `{ }` or template literal in it pops back here, so siblings take
    // no more stack than one. A `{` where an expression may start opens an
    // object, so a `/` after it divides. One after a value (`if (a) {`,
    // `try {`) opens a block, so a `/` after it starts a regex
    expression_level: {
      rules: [match("}", RAW, goto("expression_after_value")), fallback(goto("expression_probe"))],
    },

    expression_block: {
      rules: [match("}", RAW, leave()), fallback(goto("expression_probe"))],
    },

    expression_hole: {
      rules: [
        match("}", RAW, goto("expression_template_tail")),
        fallback(goto("expression_probe")),
      ],
    },

    // after an object or a template literal, a value. It reads what a value
    // reads apart from a name: a `/` divides, `++` and `--` follow it, and a
    // `/` after a `>` may divide or start a regex. Then it pops back to the
    // enclosing level, which reads the rest ahead again from a name
    expression_after_value: {
      rules: [
        ...COMMENTS,
        match(WHITESPACE, RAW),
        match("/", RAW, leave()),
        match(["++", "--"], RAW),
        match(">", RAW, goto("expression_after_maybe")),
        fallback(leave()),
      ],
    },

    // as expression_probe_maybe: the rest of the level from such a `/` is
    // read the old way
    expression_after_maybe: {
      rules: [
        ...COMMENTS,
        match([">", ")", ...WHITESPACE], RAW),
        match("/", RAW, goto("expression_plain")),
        fallback(goto("expression_after_value")),
      ],
    },

    // a `"` or `'` string ends at its quote or before a raw line break, and a
    // backslash carries it over a break, CRLF included
    expression_string_double: {
      rules: [
        match(STRING_ESCAPES, RAW),
        match('"', RAW, leave()),
        on(LINE_BREAK, leave()),
        fallback({ token: RAW }),
      ],
    },

    expression_string_single: {
      rules: [
        match(STRING_ESCAPES, RAW),
        match("'", RAW, leave()),
        on(LINE_BREAK, leave()),
        fallback({ token: RAW }),
      ],
    },

    // -------------------------------------------------------------------
    // expression_probe … — read the expression ahead, emitting nothing
    // -------------------------------------------------------------------
    //
    // They mirror the states above. A probe state cannot take one char and
    // move to another state, so a char that ends one is taken by the next:
    // expression_probe_slash takes the `/` of a division,
    // expression_probe_end the closing backtick or `]`, and
    // expression_probe_end_string the closing quote. A `}`, `{` or `${`
    // picks the new reading, and a `/` in expression_probe_maybe the old
    // one, and so does the end of the input.
    ...probe_states({
      expression_probe: [
        on(["}", "{"], enter("expression_name")),
        ...PROBE_COMMENTS,
        on("/", goto("expression_probe_regex_open")),
        keyword(KEYWORDS_BEFORE_REGEX, {}, RAW),
        keyword(MAYBE_KEYWORDS, goto("expression_probe_maybe"), RAW),
        on([...BEFORE_REGEX, "!", ...WHITESPACE]),
        fallback(goto("expression_probe_value")),
      ],
      expression_probe_value: [
        on(["}", "{"], enter("expression_name")),
        ...PROBE_COMMENTS,
        on("/", goto("expression_probe_slash")),
        keyword(KEYWORDS_BEFORE_REGEX, goto("expression_probe"), RAW),
        on("...", goto("expression_probe")),
        keyword(MAYBE_KEYWORDS, goto("expression_probe_maybe"), RAW),
        on(IDENTIFIER_CHARS, enter("expression_probe_word")),
        on([".", "#"], enter("expression_probe_member")),
        on(["++", "--"]),
        on([">", ")"], goto("expression_probe_maybe")),
        on(BEFORE_REGEX_AFTER_VALUE, goto("expression_probe")),
        on("`", enter("expression_probe_template")),
        on('"', enter("expression_probe_double")),
        on("'", enter("expression_probe_single")),
        fallback({}),
      ],
      // after a `}`, a `)`, a `>` that follows a value, or `of`, a `/` may
      // start a regex or divide
      expression_probe_maybe: [
        on(["}", "{"], enter("expression_name")),
        ...PROBE_COMMENTS,
        on("/", enter("expression_plain")),
        on([">", ")", ...WHITESPACE]),
        fallback(goto("expression_probe_value")),
      ],
      // after a division, and after the opening `/` of a regex, the next char
      // is never a `/`, since `//` starts a comment
      expression_probe_slash: [on("/"), fallback(goto("expression_probe"))],
      expression_probe_regex_open: [on("/"), fallback(goto("expression_probe_regex"))],
      expression_probe_regex: [
        on(REGEX_ESCAPES),
        on("/", goto("expression_probe_regex_close")),
        on("[", enter("expression_probe_class")),
        on(LINE_BREAK, goto("expression_probe")),
        fallback({}),
      ],
      // the closing `/`, then a comment, a division or the flags
      expression_probe_regex_close: [
        on("///", goto("expression_probe_regex_line_comment")),
        on("//*", goto("expression_probe_regex_block_comment")),
        on("//", goto("expression_probe")),
        on("/"),
        fallback(goto("expression_probe_value")),
      ],
      expression_probe_regex_line_comment: [on("\n", goto("expression_probe_value")), fallback({})],
      expression_probe_regex_block_comment: [
        on("*/", goto("expression_probe_value")),
        fallback({}),
      ],
      expression_probe_class: [
        on(CLASS_ESCAPES),
        on("]", goto("expression_probe_end")),
        on(LINE_BREAK, leave()),
        fallback({}),
      ],
      // two backticks close a template literal and open one it tags
      expression_probe_template: [
        on(TEMPLATE_ESCAPES),
        on("``"),
        on("${", enter("expression_name")),
        on("`", goto("expression_probe_end")),
        fallback({}),
      ],
      expression_probe_double: [
        on(STRING_ESCAPES),
        on('"', goto("expression_probe_end_string")),
        on(LINE_BREAK, leave()),
        fallback({}),
      ],
      expression_probe_single: [
        on(STRING_ESCAPES),
        on("'", goto("expression_probe_end_string")),
        on(LINE_BREAK, leave()),
        fallback({}),
      ],
      // a quote, backtick or `]` that follows the closing one is not valid
      // code, or regex text, so it may be taken too
      expression_probe_end: [on(['"', "'", "`", "]"]), fallback(leave())],
      // a backtick after a string opens a template literal the string tags
      expression_probe_end_string: [on(['"', "'"]), fallback(leave())],
      expression_probe_word: [on(IDENTIFIER_CHARS), fallback(leave())],
      expression_probe_member: [
        ...PROBE_COMMENTS,
        on([...WHITESPACE, "#"]),
        on(IDENTIFIER_CHARS, goto("expression_probe_word")),
        fallback(leave()),
      ],
      expression_probe_block_comment: [on("*/", goto("expression_probe_pop")), fallback({})],
      // `//` in the new reading takes the line break too, which is a space
      // to every state a comment is pushed from
      expression_probe_line_comment: [on("\n", leave()), fallback({})],
      expression_probe_pop: [fallback(leave())],
    }),
  },
});
