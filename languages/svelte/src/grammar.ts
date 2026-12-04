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
//   - Inside a `raw_svelte_expression` body, `{` / `}` nesting is tracked
//     via the `expression_brace` state with string skipping (`"` / `'` /
//     `` ` ``, with `${…}` holes), regex skipping and comment skipping
//     (`//…\n`, `/*…*/`).
//   - A `/` is a regex after an operator, an opening bracket, the head of
//     an `if`, `while`, `for` or `with`, or a keyword such as `return` or
//     `typeof`, and a division after a value. After a `}`, a `>` that
//     follows a value, `++`, `--`, `+-`, `-+` or `of` it may be either, and
//     the rest of the expression is read as before regexes were told apart:
//     braces nest, a backtick is text, and a quote opens a string only when
//     the string closes on its line. So a regex there is not skipped, but it
//     does not hold the expression open either. In an `if`, `while`, `for`
//     or `with` head this lasts to the head's `)`, and such a regex may
//     still end the head early when a quote in it pairs with one around a
//     `)`, or a template literal in it holds a `)`. A regex whose first `/` sits
//     immediately after `{` is read as the close-block sigil shared with
//     `{/if}` / `{/each}`.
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
import { CONTROL_HEAD_KEYWORDS, REGEX_PRECEDING_KEYWORDS } from "@twinkleplop/javascript";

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

// Block keyword bodies (no sigil). The compiler sorts each first-char bucket
// by descending length, so `else if` beats the `else` of block_keyword.
const BLOCK_KEYWORDS = ["if", "each", "await", "key", "snippet", "else if", "then", "catch"];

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
  match("{", TOKENS.expression, enter("expression_body")),
  match('"', TOKENS.string, enter("attr_string_double")),
  match("'", TOKENS.string, enter("attr_string_single")),
  match(DIRECTIVE_PREFIXES, TOKENS.svelte_directive),
  match("|", TOKENS.punctuation),
  match(ATTR_NAME_CHARS, TOKENS.attr_name),
];

const RAW = TOKENS.raw_svelte_expression;

// a name may hold any non-ascii char, astral ones as their two halves
const IDENTIFIER_CHARS = [ALNUM, "_", "$", range([[0x80, 0xffff]])];

// the keywords after which a `/` starts a regex. `of` is a keyword only in a
// `for` head, elsewhere it is a name, so a `/` after it may be either
const KEYWORDS_BEFORE_REGEX = [
  ...REGEX_PRECEDING_KEYWORDS.filter((word) => word !== "of"),
  "do",
  "extends",
];

const WHITESPACE = [" ", "\t", "\n", "\r"];

// after these a `/` starts a regex, as in the javascript grammar's
// regex_allow state. after a value a `!` is typescript's non-null assertion,
// so only a `!` that starts an expression leads to a regex
const BEFORE_REGEX = [..."(,=:[&|?;+-*%<>~^"];

const COMMENTS = [within("/*", "*/", RAW, { multiline: true }), within("//", "\n", RAW)];

// the text after a `/` that may start a regex or divide (the `name_either`
// states and expression_either_brace) reads as it did before regexes were
// told apart: comments are skipped and braces nest, even across lines. Only
// a quote differs: it opens a string only when the string closes on its
// line, as in valid code, and is text otherwise
const EITHER_RULES = [
  ...COMMENTS,
  on('"', enter("expression_either_double")),
  on("'", enter("expression_either_single")),
  match("{", RAW, enter("expression_either_brace")),
];

// The states of an outermost `{…}` (expression_body) and a nested one
// (expression_brace), named from `name`. They skip strings, template
// literals, regex literals and comments, so a `}` in them does not close the
// expression and a quote in a regex opens nothing.
//
// A `/` is a regex where an expression may start (`name`, as the javascript
// grammar's regex_allow), and a division after a value (`name_value`) or in a
// word (`name_word`). Only the operators and keywords that come before an
// expression lead back to `name`, so when it is unclear the `/` is a
// division, as it was before regexes were skipped. A regex (`name_regex`) is
// a value, so after it and its flags a `/` divides. The `>` of `=>` and `>=`
// comes after `=`, in `name`.
//
// A `'` or `"` string ends at a raw line break, as in JavaScript, so an
// unclosed quote cannot hold the expression open to the end of the file, and
// so does a regex. A template literal may cross lines and holds `${…}`
// holes, so it gets its own state.
//
// A statement follows the `)` of an `if`, `while`, `for` (also
// `for await`) or `with` head, so a `/` there is a regex. The head's parens
// are an expression_paren, which
// tracks nested parens, and it pops back to `name`. In `name_value` a word
// that starts with `i`, `w` or `f` is read from `name`, which reads it the
// same way but also knows these heads.
//
// After a `.`, `?.` or `#` comes a member or private name (`name_member`),
// even past spaces, line breaks and comments, and it is never a keyword, so
// `a. return / 2` and `this.#if(a) / 2` divide.
//
// After a `}`, a `>` that follows a value, `++`, `--`, `+-`, `-+` or `of`, a
// `/` may start a regex (`if (a) {} /re/`, `a > /re/`) or divide
// (`{ a: 1 }.a / 2`, `f<T> / 2`, `a++ / 2`). These lead to `name_maybe`, and
// a `/` there leads to `name_either`, which reads the rest of the expression
// (in parens, the rest of the parens) as the grammar did before it told
// regexes apart (see EITHER_RULES): a backtick and a `/` open nothing. A
// template literal after a division may cross lines, so the rest of the line
// would not do.
function expression_states(name: string, close: string, closer = "}") {
  const value = `${name}_value`;
  const word = `${name}_word`;
  const member = `${name}_member`;
  const sign = `${name}_sign`;
  const regex = `${name}_regex`;
  const maybe = `${name}_maybe`;
  const either = `${name}_either`;
  const close_rule = match(closer, close, leave());
  // in parens, a nested `(` is pushed from `value`, so after its `)` a `/`
  // divides, as after any value
  const parens = closer === ")";
  return {
    [name]: {
      rules: [
        close_rule,
        ...COMMENTS,
        match("/", RAW, goto(regex)),
        keyword(CONTROL_HEAD_KEYWORDS, enter("expression_head"), RAW),
        keyword(KEYWORDS_BEFORE_REGEX, {}, RAW),
        keyword(["of"], goto(maybe), RAW),
        match(IDENTIFIER_CHARS, RAW, goto(word)),
        match("#", RAW, goto(member)),
        ...(parens ? [on("(", goto(value))] : []),
        match([...BEFORE_REGEX, "!", ...WHITESPACE], RAW),
        fallback(goto(value)),
      ],
    },
    [value]: {
      rules: [
        close_rule,
        ...COMMENTS,
        match("/", RAW, goto(name)),
        keyword(KEYWORDS_BEFORE_REGEX, goto(name), RAW),
        keyword(["of"], goto(maybe), RAW),
        on(["i", "w", "f"], goto(name)),
        ...(parens ? [match("(", RAW, enter(name))] : []),
        match(IDENTIFIER_CHARS, RAW, goto(word)),
        match([".", "#"], RAW, goto(member)),
        match(["+", "-"], RAW, goto(sign)),
        match(">", RAW, goto(maybe)),
        match(
          BEFORE_REGEX.filter((char) => char !== "+" && char !== "-" && char !== ">"),
          RAW,
          goto(name),
        ),
        match("`", RAW, enter("expression_template")),
        match('"', RAW, enter("expression_string_double")),
        match("'", RAW, enter("expression_string_single")),
        on("{", goto(maybe)),
        fallback({ token: RAW }),
      ],
    },
    [word]: {
      rules: [match(IDENTIFIER_CHARS, RAW), fallback(goto(value))],
    },
    [member]: {
      rules: [
        ...COMMENTS,
        match([...WHITESPACE, "#"], RAW),
        match(IDENTIFIER_CHARS, RAW, goto(word)),
        fallback(goto(value)),
      ],
    },
    // a `+` or `-` after a value: a second one makes `++`, `--`, `+-` or
    // `-+`, and a `/` after those may start a regex or divide. anything else
    // starts an expression. one char at a time, so the expression stays one
    // token
    [sign]: {
      rules: [match(["+", "-"], RAW, goto(maybe)), fallback(goto(name))],
    },
    // a nested `{…}` is pushed from here, so after its `}` this state reads
    // the `/`, as after a `>` and the others above
    [maybe]: {
      rules: [
        close_rule,
        ...COMMENTS,
        match("/", RAW, goto(either)),
        match("{", RAW, enter("expression_brace")),
        match(WHITESPACE, RAW),
        fallback(goto(value)),
      ],
    },
    // in parens, a `(` or `)` in a regex would end the head in the wrong
    // place, so here parens nest and a regex escape and class are skipped
    [either]: {
      rules: [
        close_rule,
        ...(parens
          ? [
              match("(", RAW, enter(either)),
              match("\\", RAW, enter("expression_regex_escape")),
              match("[", RAW, enter("expression_regex_class")),
            ]
          : []),
        ...EITHER_RULES,
        fallback({ token: RAW }),
      ],
    },
    // a regex literal. it ends at its closing unescaped `/` outside a `[…]`
    // class, then its flags are a word, or before the line break
    [regex]: {
      rules: [
        match("/", RAW, goto(word)),
        match("\\", RAW, enter("expression_regex_escape")),
        match("[", RAW, enter("expression_regex_class")),
        on(["\n", "\r"], goto(name)),
        fallback({ token: RAW }),
      ],
    },
  };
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
        match("{", TOKENS.expression, enter("brace_start")),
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
        match(["#", "/", ":"], TOKENS.punctuation, goto("block_keyword")),
        match("@", TOKENS.punctuation, goto("at_directive_keyword")),
        fallback(goto("expression_body")),
      ],
    },

    // -------------------------------------------------------------------
    // block_keyword — just consumed `#`, `/`, or `:`; match a known
    // block keyword or fall through to expression body.
    // -------------------------------------------------------------------
    block_keyword: {
      rules: [
        match(BLOCK_KEYWORDS, TOKENS.svelte_block, goto("expression_body")),
        match("else", TOKENS.svelte_block, goto("block_else")),
        fallback(goto("expression_body")),
      ],
    },

    // -------------------------------------------------------------------
    // block_else, block_else_gap, block_else_if — `else` then a gap of any
    // spaces, tabs and line breaks then `if` is one `else if` keyword, as
    // Svelte reads it. The probe looks past the gap for the `if`, and
    // block_else_if takes the gap and the `if` one char at a time, so the
    // keyword stays one token
    // -------------------------------------------------------------------
    block_else: {
      rules: [on(WHITESPACE, goto("block_else_gap")), fallback(goto("expression_body"))],
    },

    block_else_gap: {
      mode: "probe",
      fallback: "expression_body",
      rules: [on(WHITESPACE), on("if", goto("block_else_if")), fallback(goto("expression_body"))],
    },

    block_else_if: {
      rules: [
        match("f", TOKENS.svelte_block, goto("expression_body")),
        match([...WHITESPACE, "i"], TOKENS.svelte_block),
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
        match("{", TOKENS.expression, enter("expression_body")),
        fallback({ token: TOKENS.string }),
      ],
    },

    attr_string_single: {
      rules: [
        match("'", TOKENS.string, leave()),
        match("{", TOKENS.expression, enter("expression_body")),
        fallback({ token: TOKENS.string }),
      ],
    },

    // -------------------------------------------------------------------
    // expression_body — inside `{…}` at the outermost level
    // -------------------------------------------------------------------
    //
    // A single `}` closes this state and pops back to wherever the `{`
    // was pushed from (content, tag_attrs, or an attr_string_*).
    // Nested `{…}` pushes an expression_brace which only pops one
    // level on its `}`.
    ...expression_states("expression_body", TOKENS.expression),

    // -------------------------------------------------------------------
    // expression_brace — nested `{…}` inside an expression
    // -------------------------------------------------------------------
    ...expression_states("expression_brace", RAW),

    // -------------------------------------------------------------------
    // expression_head — after `if`, `while`, `for` or `with`, up to `(`
    // -------------------------------------------------------------------
    //
    // It is pushed from an expression's `name` state and becomes the
    // expression_paren of the head, whose `)` pops back there.
    expression_head: {
      rules: [
        match(WHITESPACE, RAW),
        // `for await (…)`
        keyword(["await"], {}, RAW),
        match("(", RAW, goto("expression_paren")),
        fallback(leave()),
      ],
    },

    // the parens of a head, and the parens nested in them
    ...expression_states("expression_paren", RAW, ")"),

    // -------------------------------------------------------------------
    // expression_regex_class, expression_regex_escape — the `[…]` class and
    // the escapes of a regex literal, pushed from each expression's
    // `name_regex` state
    // -------------------------------------------------------------------
    expression_regex_class: {
      rules: [
        match("]", RAW, leave()),
        match("\\", RAW, enter("expression_regex_escape")),
        on(["\n", "\r"], leave()),
        fallback({ token: RAW }),
      ],
    },

    expression_regex_escape: {
      rules: [on(["\n", "\r"], leave()), fallback({ token: RAW, exit: true })],
    },

    // -------------------------------------------------------------------
    // expression_template — a template literal inside an expression
    // -------------------------------------------------------------------
    //
    // It may cross lines, so a quote in it may pair with one on a later
    // line. A `${` hole is an expression_brace, so its strings, braces and
    // nested template literals are skipped the same way.
    expression_template: {
      rules: [
        match("`", TOKENS.raw_svelte_expression, leave()),
        // one char at a time, so the hole stays in one token with its text
        match("$", TOKENS.raw_svelte_expression, enter("expression_template_dollar")),
        match("\\", TOKENS.raw_svelte_expression, enter("expression_template_escape")),
        fallback({ token: TOKENS.raw_svelte_expression }),
      ],
    },

    expression_template_dollar: {
      rules: [
        match("{", TOKENS.raw_svelte_expression, goto("expression_brace")),
        fallback(leave()),
      ],
    },

    expression_template_escape: {
      rules: [fallback({ token: TOKENS.raw_svelte_expression, exit: true })],
    },

    // -------------------------------------------------------------------
    // expression_string_double, expression_string_single — a `"` or `'`
    // string in an expression. It ends at its quote or before a raw line
    // break, and a backslash carries it over a break, CRLF included
    // -------------------------------------------------------------------
    expression_string_double: {
      rules: [
        match("\\", RAW, enter("expression_string_escape")),
        match('"', RAW, leave()),
        on(["\n", "\r"], leave()),
        fallback({ token: RAW }),
      ],
    },

    expression_string_single: {
      rules: [
        match("\\", RAW, enter("expression_string_escape")),
        match("'", RAW, leave()),
        on(["\n", "\r"], leave()),
        fallback({ token: RAW }),
      ],
    },

    expression_string_escape: {
      rules: [
        match("\r", RAW, goto("expression_string_escape_cr")),
        fallback({ token: RAW, exit: true }),
      ],
    },

    expression_string_escape_cr: {
      rules: [match("\n", RAW, leave()), fallback(leave())],
    },

    // -------------------------------------------------------------------
    // expression_either_double, expression_either_single,
    // expression_either_quote — a quote in a `name_either` state. It may be
    // text in a regex, so it opens a string only when the string closes on
    // its line. The probes look for the closing quote, then
    // expression_either_quote takes the opening one. Otherwise
    // expression_template_escape takes the quote as text
    // -------------------------------------------------------------------
    expression_either_double: {
      mode: "probe",
      fallback: "expression_template_escape",
      rules: [
        on(["\\\\", '\\"', "\\\r\n", "\\\n", "\\\r"]),
        on('"', enter("expression_either_quote")),
        on(["\n", "\r"], enter("expression_template_escape")),
        fallback({}),
      ],
    },

    expression_either_single: {
      mode: "probe",
      fallback: "expression_template_escape",
      rules: [
        on(["\\\\", "\\'", "\\\r\n", "\\\n", "\\\r"]),
        on("'", enter("expression_either_quote")),
        on(["\n", "\r"], enter("expression_template_escape")),
        fallback({}),
      ],
    },

    expression_either_brace: {
      rules: [match("}", RAW, leave()), ...EITHER_RULES, fallback({ token: RAW })],
    },

    expression_either_quote: {
      rules: [
        match('"', RAW, goto("expression_string_double")),
        match("'", RAW, goto("expression_string_single")),
      ],
    },
  },
});
