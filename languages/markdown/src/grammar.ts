// markdown grammar — pragmatic commonmark 0.31.2 + gfm highlighter.
//
// composition model
// -----------------
// markdown is unusual among twinkleplop targets because inline constructs
// compose arbitrarily: emphasis containing code, links containing bold,
// bold containing italic containing strike, and so on. a flat token stream
// cannot carry the "what contexts are active here" information from the
// grammar alone.
//
// the grammar solves this by emitting distinct open/close marker tokens
// for every composing construct (bold, italic, strike, code, link-text,
// autolink). a downstream reclassifier (src/reclassifiers.ts) walks the
// stream tracking a stack of active styles and rewrites every token's
// type to the space-separated list of active classes. the renderer
// already splits class-list strings at whitespace, so `"bold italic"`
// produces `<span class="bold italic">` at zero runtime cost.
//
// the grammar therefore stays flat: just 5 simple emphasis body states
// and one body state each for code, link-text, autolink. the reclassifier
// handles composition uniformly at unbounded depth.
//
// scope:
//   - block constructs: atx headings, blockquote markers, fenced code blocks
//     (backtick and tilde), thematic breaks, bullet list markers (- * +),
//     indented code blocks (4-space), yaml front matter at document start
//   - inline constructs: code span (single-backtick only), emphasis / strong
//     via * and _, gfm strikethrough (~~), links `[text](url)`, images
//     `![alt](url)`, reference link shapes, angle-bracket autolinks,
//     html-style entity references, backslash escapes, hard line breaks
//   - gfm task list markers `[ ]` / `[x]` / `[X]` at the start of a list item
//
// known limitations (deliberate, per RESEARCH.md and the design plan):
//   - the commonmark algorithm is two-pass (block then inline). this grammar
//     is single-pass. emphasis rule 9/10 pathological cases, link reference
//     resolution, list tightness, and lazy blockquote continuation are all
//     parser-level concerns this grammar does not handle.
//   - reference link label resolution is NOT performed. `[text][label]` emits
//     link-shape tokens; the `[label]: url` definition emits link-definition
//     shape tokens; the two are not connected lexically.
//   - setext heading promotion (paragraph reclassified as heading by a
//     following === / --- underline) is not done. `---` alone is always
//     thematic break.
//   - emphasis flanking is NOT checked. `5*6*7` mis-tokenizes `6` as italic.
//     the intraword `_` rule is not enforced. `foo_bar_baz` mis-tokenizes.
//   - emphasis does not cross a `\n` (soft line break). unclosed emphasis
//     terminates at end of line rather than at end of paragraph.
//   - a link title may run over line breaks, as in commonmark, and ends
//     before a blank line or a line that starts a fence, an atx heading, a
//     thematic break or a list item that can interrupt a paragraph. a setext
//     underline and a `>` line end it only in a paragraph known to be outside
//     any block quote or list item: one that starts at column 0 with no
//     marker. in any other paragraph they are read as lazy text, so a setext
//     underline inside the container, a `>` that opens a nested quote, and a
//     `>` line after a list item do not end it, though they end the paragraph
//     in commonmark. after a destination that holds a quote, such a
//     paragraph reads them, an empty list item and a list item from any
//     number as its end. an html block start does not end it either. a lone cr is
//     not a line break in a title, as in the other inline states. on a
//     title's next line a `>` after a tab is title text, though after a
//     marker and a tab commonmark may read it as a nested marker.
//   - a `(` title is one only when it closes on its line, before another
//     `(`. otherwise its `(` is url text, as before titles ran over lines.
//   - a link destination does not run over a line break, so a title on the
//     line after it is paragraph text.
//   - code span only recognises single backticks. multi-backtick runs like
//     ``` ``foo `bar` baz`` ``` fall back to normal inline parsing.
//   - angle-bracket raw html (`<div>`) is tokenized as autolink. no structural
//     distinction between `<http://x>` and `<div>`.
//   - leading-indent-1-3-space variants of block markers are not recognised
//     (`  - foo` is tokenized as a paragraph, not a list item).
//   - ordered list markers (`1.`, `1)`) are not recognised. treated as text.
//   - gfm tables are not specifically recognised. `|` appears as punctuation
//     inside paragraphs; no header/delimiter row promotion. so a link title
//     in a table row may run onto the next row.
//   - html block types 1-7 are not recognised as blocks. `<div>...</div>`
//     at column 0 begins with an autolink-shaped opening.
//   - bom stripping, tab expansion, unicode flanking category checks are
//     all not performed.
//   - block-level context (heading, blockquote) is not carried in the
//     composition stack. a bold span inside a heading is tagged `"bold"`,
//     not `"heading bold"`. extending the reclassifier to pick up
//     heading-marker / blockquote-marker as style pushes is possible but
//     deferred.

import { DIGIT, LETTER, enter, fallback, goto, leave, match, on } from "@twinkleplop/core";
import type { GrammarRule, GrammarState } from "@twinkleplop/core";
import * as TOKENS from "@twinkleplop/core/tokens";
import { define_grammar } from "@twinkleplop/core/compile";

// custom token names. these are the base types — the reclassifier
// rewrites most of these into compound class lists. names that start
// with `open-` or `close-` are recognised by the reclassifier as style
// markers (push/pop on the active-style stack).
// backslash-escapes of any ascii punctuation (31 characters per commonmark §6.1).
// encoded as 2-char patterns so match() can pick them up atomically.
const ESCAPE_CHARS = [
  "\\!",
  '\\"',
  "\\#",
  "\\$",
  "\\%",
  "\\&",
  "\\'",
  "\\(",
  "\\)",
  "\\*",
  "\\+",
  "\\,",
  "\\-",
  "\\.",
  "\\/",
  "\\:",
  "\\;",
  "\\<",
  "\\=",
  "\\>",
  "\\?",
  "\\@",
  "\\[",
  "\\\\",
  "\\]",
  "\\^",
  "\\_",
  "\\`",
  "\\{",
  "\\|",
  "\\}",
  "\\~",
];

const ESCAPE_RULE = match(ESCAPE_CHARS, TOKENS.escape);

// a tokenless pop never consumes, so a nested body unwinds and the line state emits the break
const HARD_BREAK_UNWIND = on("\\\n", leave());

// opener rules shared across every state that accepts arbitrary inline
// content (inline_content, heading_body, link_text, every emphasis body
// state). ordering matters within the array — longer patterns first.
//
// emphasis delimiters emit *-open markers that the reclassifier picks up;
// the body states close with matching *-close markers. the same delimiter
// string appears as both open and close, but they're in DIFFERENT rules
// and DIFFERENT states, so they can carry different types.
//
// a heading is one line, so a link title in a heading ends at its line break
// while one in a paragraph may run on. the states a link can sit in come in
// two copies, one per prefix (see inline_states).
const link_openers = (prefix: string) => [
  match("![", TOKENS.link_text_open, enter(`${prefix}link_text`)),
  match("[", TOKENS.link_text_open, enter(`${prefix}link_text`)),
  match("<", TOKENS.autolink_open, enter("autolink_body")),
  match("&", TOKENS.entity, enter("entity_body")),
  match("`", TOKENS.code_open, enter("code_body")),
];

// delimiter, body state, open token, close token, body token
const EMPHASIS: readonly (readonly [string, string, string, string, string])[] = [
  ["**", "bold_star_body", TOKENS.bold_open, TOKENS.bold_close, TOKENS.bold],
  ["__", "bold_under_body", TOKENS.bold_open, TOKENS.bold_close, TOKENS.bold],
  ["~~", "strike_body", TOKENS.strike_open, TOKENS.strike_close, TOKENS.strike],
  ["*", "italic_star_body", TOKENS.italic_open, TOKENS.italic_close, TOKENS.italic],
  ["_", "italic_under_body", TOKENS.italic_open, TOKENS.italic_close, TOKENS.italic],
];

// every emphasis kind but `own`
const emph_openers = (prefix: string, own?: string) =>
  EMPHASIS.filter(([delimiter]) => delimiter !== own).map(([delimiter, body, open]) =>
    match(delimiter, open, enter(`${prefix}${body}`)),
  );

const EOL = ["\n", "\r"];
const LINE_BREAKS = ["\r\n", "\n"];
const SPACE = [" ", "\t"];
const DESTINATION_SPACE = [...SPACE, "\r"];

// `next` reads the line after a line break, a title without one ends at a
// line break or a lone cr. with `next` a lone cr is title text, as it is no
// line break for the inline states here
function title_body(close: string, next?: string): GrammarState {
  return {
    rules: [
      match(close, TOKENS.url_title, leave()),
      match("\\", TOKENS.url_title, enter("title_escape")),
      next === undefined ? on(EOL, leave()) : on(LINE_BREAKS, enter(next)),
      fallback({ token: TOKENS.url_title }),
    ],
  };
}

const HEADING_STARTS = ["#", "##", "###", "####", "#####", "######"].flatMap((hashes) =>
  [" ", "\t", "\n", "\r"].map((after) => hashes + after),
);

// the probe states that read the next line of a title end it (title_end) or
// let it go on (title_line_start). `char` is a thematic break char, a line of
// three or more of it, with spaces or tabs between, ends the paragraph
function break_states(name: string, char: string, ends_at_one: boolean) {
  const probe = (rules: GrammarState["rules"]): GrammarState => ({
    mode: "probe",
    fallback: "title_eof_end",
    rules,
  });
  const go_on = () => fallback(enter("title_line_start_q"));
  const end_at_eol = () => on(EOL, goto("title_end"));
  // a line of one or two `*` or `_` is text, an empty list item or emphasis
  const at_eol = () => (ends_at_one ? end_at_eol() : on(EOL, enter("title_line_start_q")));
  return {
    [`title_next_${name}_1`]: probe([
      on(char, enter(`title_next_${name}_2`)),
      at_eol(),
      on(SPACE),
      go_on(),
    ]),
    [`title_next_${name}_2`]: probe([
      on(char, enter(`title_next_${name}_3`)),
      at_eol(),
      on(SPACE),
      go_on(),
    ]),
    [`title_next_${name}_3`]: probe([on([char, ...SPACE]), end_at_eol(), go_on()]),
  };
}

// how a line after a line break in a title starts, after its indent and
// `>` markers. a one-char move to another probe state is an enter, which
// takes the char, a tokenless goto would read it again. a line that starts
// a block which can interrupt a paragraph ends the title: a fence, an atx
// heading (`#` alone at the end of input too), a thematic break, a list item
// that is not empty (an ordered one only from 1), and a lone `-`, a setext
// underline or an empty list item.
//
// in a paragraph outside any block quote or list item ("top") a setext
// underline of `=` or `--` ends it. in one that may be inside ("lazy"), a line
// without the markers may be lazy, and then a setext underline or an empty
// list item is title text, so the title goes on, as it did before titles
// ended. after a destination that holds a quote ("strict") the title is one
// that did not run there before, so it ends at every line that ends the
// paragraph in either reading: a setext underline, a `>` line, any list
// item, empty or ordered from any number, and what may start an html block
type LineKind = "top" | "lazy" | "strict";
const line_interrupts = (kind: LineKind) => [
  on("```", goto("title_next_fence")),
  on("~~~", goto("title_end")),
  on(HEADING_STARTS, goto("title_end")),
  on(["######", "#####", "####", "###", "##", "#"], enter("title_next_hash")),
  on(["- ", "-\t", "-\n", "-\r"], goto("title_end")),
  on("-", enter(kind === "lazy" ? "title_next_lazy_dash_1" : "title_next_dash_1")),
  kind === "strict"
    ? on(["* ", "*\t", "*\n", "*\r", "+ ", "+\t", "+\n", "+\r"], goto("title_end"))
    : on(["* ", "*\t", "+ ", "+\t", "1. ", "1.\t", "1) ", "1)\t"], goto("title_next_item")),
  ...(kind === "strict"
    ? [on(DIGIT, enter("title_next_ordered")), on("<", enter("title_next_html"))]
    : []),
  on("*", enter("title_next_star_1")),
  on("_", enter("title_next_under_1")),
  ...(kind === "lazy" ? [] : [on("=", enter("title_next_equals"))]),
];

// in a paragraph that starts after a block quote or list marker ("m"), a
// line at column 0 or 1 that starts a `*`, `+` or ordered list item, empty
// or not, is outside every container, so it starts a list and ends the
// paragraph. in one that may be at the top level, an empty one is lazy text
const container_item_ends = () => [
  on(["* ", "*\t", "*\n", "*\r", "+ ", "+\t", "+\n", "+\r"], goto("title_end")),
  on(DIGIT, enter("title_next_ordered_m")),
];

const ANGLE_ESCAPES = ["\\<", "\\>", "\\\\"];

// reads a `<` destination up to its `>` and what follows it: spaces and
// then the `)` or a title. the probes take nothing
function angle_probes(name: string, angle: string, url: string): Record<string, GrammarState> {
  return {
    [name]: {
      mode: "probe",
      rules: [on(ANGLE_ESCAPES), on(">", enter(`${name}_end`)), on(["<", "\n", "\r"], goto(url))],
    },
    [`${name}_end`]: {
      mode: "probe",
      rules: [on(DESTINATION_SPACE), on([")", '"', "'", "("], goto(angle)), fallback(goto(url))],
    },
  };
}

// a `(` title stays on its line: it is one only when its `)` comes before
// the line break and before another `(`, and otherwise the `(` is url text,
// so a `(` title never runs over the lines after it. `open` opens the title
// at the `(`, the probe takes nothing
function paren_title_probe(open: Partial<GrammarRule>, url: string): GrammarState {
  return {
    mode: "probe",
    rules: [on(["\\(", "\\)", "\\\\"]), on(")", open), on(["(", "\n", "\r"], goto(url))],
  };
}

// the link title states, mdsvex takes them by name. a title is `"…"`, `'…'`
// or `(…)`. a quoted title in a paragraph runs over line breaks, as
// commonmark lets it, and ends before a blank line or a line that starts a
// block. in a paragraph outside any block quote or list item (title_double,
// title_single) a `>` line starts a block quote, so it ends the title. in one
// that may be inside (the _c ones) the title goes on past the `>` markers of
// its next lines. a title in a heading (the _line ones) and a `(` title end
// at the line break. the end is not taken: the destination state reads the
// line break and closes the link there
//
// a `>` is a block quote marker after at most 3 columns of indent, from the
// line start or from the previous marker and its one optional space. after 4
// or more it is title text, and so is one after a tab (a tab after a marker
// may leave less, it is read as more). the states count with a pattern: at
// each space they check for 4 spaces (5 after a marker), which can match
// only at the first space of a run, so a `>` they reach came after fewer
const link_title_states: Readonly<Record<string, GrammarState>> = {
  title_double: title_body('"', "title_next_line"),
  title_single: title_body("'", "title_next_line"),
  title_double_c: title_body('"', "title_next_line_c"),
  title_single_c: title_body("'", "title_next_line_c"),
  title_double_m: title_body('"', "title_next_line_m"),
  title_single_m: title_body("'", "title_next_line_m"),
  title_double_x: title_body('"', "title_next_line_x"),
  title_single_x: title_body("'", "title_next_line_x"),
  title_double_line: title_body('"'),
  title_single_line: title_body("'"),
  title_paren_line: title_body(")"),

  // a backslash takes the next char, but never a line break, so a blank
  // line after it still ends the title
  title_escape: {
    rules: [on(EOL, leave()), fallback({ token: TOKENS.url_title, exit: true })],
  },

  // at a line break in a title, reads the next line's indent, `>` markers
  // and first chars. the title ends before the break (title_end) when the
  // line is blank or starts a block, and otherwise goes on over the break
  // (title_line_start). an enter takes the `>`, a tokenless goto would not,
  // and the probe drops what it pushed when it resolves
  title_next_line: {
    mode: "probe",
    fallback: "title_eof_end",
    rules: [
      on(EOL, goto("title_end")),
      on(["    ", "\t"], goto("title_next_text")),
      on(" "),
      on(">", goto("title_end")),
      ...line_interrupts("top"),
      fallback(enter("title_line_start")),
    ],
  },
  title_next_line_c: {
    mode: "probe",
    fallback: "title_eof_end",
    rules: [
      on(EOL, goto("title_end")),
      on(["    ", "\t"], goto("title_next_text")),
      on(" "),
      on(">", enter("title_next_quoted_line")),
      ...line_interrupts("lazy"),
      fallback(enter("title_line_start")),
    ],
  },
  title_next_line_m: {
    mode: "probe",
    fallback: "title_eof_end",
    rules: [
      on(EOL, goto("title_end")),
      on(["    ", "\t"], goto("title_next_text")),
      on(" ", enter("title_next_line_m1")),
      on(">", enter("title_next_quoted_line")),
      ...container_item_ends(),
      ...line_interrupts("lazy"),
      fallback(enter("title_line_start")),
    ],
  },
  // after one space, the rest reads as in a paragraph that may be inside
  title_next_line_m1: {
    mode: "probe",
    fallback: "title_eof_end",
    rules: [...container_item_ends(), fallback(goto("title_next_line_c"))],
  },
  title_next_line_x: {
    mode: "probe",
    fallback: "title_eof_end",
    rules: [
      on(EOL, goto("title_end")),
      on(["    ", "\t"], goto("title_next_text")),
      on(" "),
      on(">", goto("title_end")),
      ...line_interrupts("strict"),
      fallback(enter("title_line_start")),
    ],
  },
  title_next_quoted_line: {
    mode: "probe",
    fallback: "title_eof_end",
    rules: [
      on(EOL, goto("title_end")),
      on(["     ", "\t"], goto("title_next_quoted_text")),
      on([" ", ">"]),
      ...line_interrupts("lazy"),
      fallback(enter("title_line_start_q")),
    ],
  },
  // the rest of the line is indented code if it were a block, so it is
  // blank or title text
  title_next_text: {
    mode: "probe",
    fallback: "title_eof_end",
    rules: [on(EOL, goto("title_end")), on(SPACE), fallback(enter("title_line_start"))],
  },
  title_next_quoted_text: {
    mode: "probe",
    fallback: "title_eof_end",
    rules: [on(EOL, goto("title_end")), on(SPACE), fallback(enter("title_line_start_q"))],
  },
  // a backtick fence, unless its info string has a backtick
  title_next_fence: {
    mode: "probe",
    fallback: "title_eof_end",
    rules: [on("`"), on(EOL, goto("title_end")), fallback(goto("title_next_fence_info"))],
  },
  title_next_fence_info: {
    mode: "probe",
    fallback: "title_eof_end",
    rules: [on("`", enter("title_line_start_q")), on(EOL, goto("title_end"))],
  },
  // `#` to `######` and then the end of input is an empty heading
  title_next_hash: {
    mode: "probe",
    fallback: "title_eof_end",
    rules: [fallback(enter("title_line_start_q"))],
  },
  // `<` and a letter, `/`, `!` or `?` may start an html block
  title_next_html: {
    mode: "probe",
    fallback: "title_eof_end",
    rules: [on([LETTER, "/", "!", "?"], goto("title_end")), fallback(enter("title_line_start_q"))],
  },
  // the digits of an ordered list marker
  title_next_ordered: {
    mode: "probe",
    fallback: "title_eof_end",
    rules: [
      on(DIGIT),
      on([". ", ".\t", ".\n", ".\r", ") ", ")\t", ")\n", ")\r"], goto("title_end")),
      fallback(enter("title_line_start_q")),
    ],
  },
  // the same after no `>`, the line's spaces join the title
  title_next_ordered_m: {
    mode: "probe",
    fallback: "title_eof_end",
    rules: [
      on(DIGIT),
      on([". ", ".\t", ".\n", ".\r", ") ", ")\t", ")\n", ")\r"], goto("title_end")),
      fallback(enter("title_line_start")),
    ],
  },
  // an empty list item does not interrupt a paragraph
  title_next_item: {
    mode: "probe",
    fallback: "title_eof_end",
    rules: [on(SPACE), on(EOL, enter("title_line_start_q")), fallback(goto("title_end"))],
  },
  // a setext underline, `=` or `-` and then only spaces or tabs
  title_next_equals: {
    mode: "probe",
    fallback: "title_eof_end",
    rules: [
      on("="),
      on(SPACE, goto("title_next_equals_tail")),
      on(EOL, goto("title_end")),
      fallback(enter("title_line_start_q")),
    ],
  },
  title_next_equals_tail: {
    mode: "probe",
    fallback: "title_eof_end",
    rules: [on(SPACE), on(EOL, goto("title_end")), fallback(enter("title_line_start_q"))],
  },
  // `-x` has gone past its first `-`; a run of `-` is a setext underline
  ...break_states("dash", "-", true),
  ...break_states("lazy_dash", "-", false),
  ...break_states("star", "*", false),
  ...break_states("under", "_", false),

  title_end: { rules: [fallback(leave())] },
  // the input ends in a blank line, it is read from block_start
  title_eof_end: { rules: [fallback(goto("block_start"))] },

  // a line with no marker: the line break and the spaces before the text
  // are the title's, one char at a time so they join its token. the probe
  // saw text on the line, so only one line break comes
  title_line_start: {
    rules: [match([...EOL, " ", "\t"], TOKENS.url_title), fallback(leave())],
  },
  // a line that may have markers: the line break joins the title token, the
  // markers are blockquote_marker, as in a block quote, and the spaces around
  // them get no token. the markers end as in title_next_quoted_line, the
  // probe checked that the first one comes after at most 3 spaces
  title_line_start_q: {
    rules: [
      match(EOL, TOKENS.url_title),
      on(["     ", "\t"], leave()),
      on(" "),
      match(">", TOKENS.blockquote_marker),
      fallback(leave()),
    ],
  },
};

// hard line break via `\<newline>`. must come before the escape rule so
// the `\` + `\n` pair wins over the literal escape patterns. the line
// states of a paragraph pick the block_start that reads the next line
const line_sub_rules = (next: string) => [
  match("\\\n", TOKENS.hard_break, goto(next)),
  ESCAPE_RULE,
];

const NESTED_SUB_RULES = [HARD_BREAK_UNWIND, ESCAPE_RULE];

type Prefix = "" | "c_" | "m_" | "h_";
const TITLE_SUFFIX: Readonly<Record<Prefix, string>> = {
  "": "",
  c_: "_c",
  m_: "_m",
  h_: "_line",
};

// the emphasis bodies and link states, named with `prefix`: "" in a
// paragraph outside any block quote or list item, "c_" in one that may be
// inside, "m_" in one that starts after a block quote or list marker, "h_"
// in a heading. only the link title differs between them.
//
// an emphasis body closes on its own delimiter, takes any other inline
// content (nesting is composed by the reclassifier), and at a newline pops
// without consuming so open spans unwind. its fallback emits the body's own
// class, which the reclassifier dedups against the open marker's.
//
// `[text]` and `![alt]` enter link_text. on `]`, link_after_close reads the
// next char: `(` is an inline link, `[` a reference link, anything else a
// shortcut reference or plain `[text]`, back to the parent.
function inline_states(prefix: Prefix): Record<string, GrammarState> {
  const states: Record<string, GrammarState> = {};
  for (const [delimiter, body, , close, token] of EMPHASIS) {
    states[`${prefix}${body}`] = {
      rules: [
        match(delimiter, close, leave()),
        on("\n", leave()),
        ...NESTED_SUB_RULES,
        ...link_openers(prefix),
        ...emph_openers(prefix, delimiter),
        fallback({ token }),
      ],
    };
  }

  states[`${prefix}link_text`] = {
    rules: [
      match("]", TOKENS.link_text_close, goto(`${prefix}link_after_close`)),
      on("\n", leave()),
      ...NESTED_SUB_RULES,
      match("<", TOKENS.autolink_open, enter("autolink_body")),
      match("&", TOKENS.entity, enter("entity_body")),
      match("`", TOKENS.code_open, enter("code_body")),
      ...emph_openers(prefix),
      fallback({ token: TOKENS.link_text }),
    ],
  };

  states[`${prefix}link_after_close`] = {
    rules: [
      match("(", TOKENS.url_link, goto(`${prefix}link_destination`)),
      match("[", TOKENS.url_link, goto("link_reference_label")),
      fallback(leave()),
    ],
  };

  // the destination states exit with leave() instead of
  // goto("inline_content") so we pop back to whatever state was wrapping the
  // link — could be inline_content at the root, or an emphasis body state if
  // the link was inside `*...*` / `**...**` / etc. using goto would replace
  // the current frame and leak the intervening emphasis frames, breaking the
  // reclassifier's style stack.
  //
  // a title only follows the destination after a space or tab, so a quote or
  // paren in the destination (`(http://x/it's)`), or first after the `(`
  // (`("t")`, the destination is `"t"`), is url text. a lone cr is url text
  // that may come before a title, as a space
  const close_rules = [match(")", TOKENS.url_link, leave()), on("\n", leave())];
  // in a paragraph, a quote in the destination moves to the _x states. the
  // title after them ends at every line that may end the paragraph (see
  // line_interrupts). m_ uses the c_ ones, its title there ends the same way
  const quoted =
    prefix === "h_" ? undefined : `${prefix === "m_" ? "c_" : prefix}link_destination_body_x`;
  const quote_rules = quoted === undefined ? [] : [match(['"', "'"], TOKENS.url, goto(quoted))];
  states[`${prefix}link_destination`] = {
    rules: [
      ...close_rules,
      match(DESTINATION_SPACE, TOKENS.url),
      on("<", enter(`${prefix}angle_probe`)),
      ...quote_rules,
      fallback(goto(`${prefix}link_destination_body`)),
    ],
  };
  // a destination in `<…>` may hold spaces, quotes and parens. it is one when
  // its `>` comes on its line before another `<`, and then spaces and the `)`
  // or a title. otherwise the `<` is url text as before
  Object.assign(
    states,
    angle_probes(
      `${prefix}angle_probe`,
      `${prefix}link_destination_angle`,
      `${prefix}link_destination_body`,
    ),
  );
  states[`${prefix}link_destination_angle`] = {
    rules: [
      match(ANGLE_ESCAPES, TOKENS.url),
      match(">", TOKENS.url, goto(`${prefix}link_destination_body`)),
      fallback({ token: TOKENS.url }),
    ],
  };
  for (const x of quoted === undefined || prefix === "m_" ? [""] : ["", "_x"]) {
    const name = (state: string) => `${prefix}${state}${x}`;
    const title = x === "_x" ? "_x" : TITLE_SUFFIX[prefix];
    states[name("link_destination_body")] = {
      rules: [
        ...close_rules,
        match(DESTINATION_SPACE, TOKENS.url, goto(name("link_destination_space"))),
        ...(x === "" ? quote_rules : []),
        fallback({ token: TOKENS.url }),
      ],
    };
    states[name("link_destination_space")] = {
      rules: [
        ...close_rules,
        match(DESTINATION_SPACE, TOKENS.url),
        on(['"', "'"], goto(name("link_title"))),
        on("(", enter(name("paren_title_probe"))),
        fallback(goto(name("link_destination_body"))),
      ],
    };
    states[name("paren_title_probe")] = paren_title_probe(
      goto(name("link_title")),
      name("link_destination_body"),
    );
    // opens the title and reads what follows it: spaces and the `)`. any other
    // text after a title makes the link no link, so the link ends there
    states[name("link_title")] = {
      rules: [
        ...close_rules,
        match(DESTINATION_SPACE, TOKENS.url),
        match('"', TOKENS.url_title, enter(`title_double${title}`)),
        match("'", TOKENS.url_title, enter(`title_single${title}`)),
        match("(", TOKENS.url_title, enter("title_paren_line")),
        fallback(leave()),
      ],
    };
  }
  return states;
}

// a paragraph outside any block quote or list item reads a setext underline
// or a `>` line in a link title as its end, one that may be inside reads them
// as lazy text (see line_interrupts). a paragraph line is outside when it
// starts at column 0 with no marker, after a blank line or a block that is
// not a paragraph ("fresh"), or after such a paragraph line ("p"). after
// indent, a digit (an ordered list marker is not read), or a line of a
// paragraph that may be inside ("c"), it may be inside. a paragraph that
// starts after a `>` ("mq", block_start_q reads past the `>`) or a list
// marker is inside, and so are its next lines ("m") until a blank line or a
// line with indent, which may start one that is not ("c"). a list item that
// starts with what may be another block, or is empty, is read as "c"
type BlockKind = "fresh" | "p" | "c" | "m" | "mq";
function block_start_rules(kind: BlockKind): GrammarState["rules"] {
  const inside = kind === "c" || kind === "m" || kind === "mq";
  return [
    // blank lines / line endings consumed without emitting. a paragraph
    // line's state goes here at its line break without taking it, so the
    // first one is that break. one that may be inside a block quote or list
    // item ends at an empty line, after which a line at column 0 is outside.
    // after one outside, every line is outside until a marker
    ...(kind === "c" || kind === "m" ? [on(["\n\n", "\n\r\n"], goto("block_start"))] : []),
    // mq after a hard break reads a line start, it may be blank
    ...(kind === "mq" ? [on(EOL, goto("block_start"))] : []),
    on(["\n", "\r"]),

    // a line with indent may come before a paragraph outside the container
    ...(kind === "m" ? [on(SPACE, goto("block_start_c"))] : []),

    // indented code block: exactly 4 leading spaces (or tab).
    match(["    ", "\t"], TOKENS.code_block, enter("indented_code")),

    // fenced code blocks. backtick and tilde fences are separate
    // states so the close must match the open character.
    match(["``````", "`````", "````", "```"], TOKENS.code_fence, goto("fence_info_btick")),
    match(["~~~~~~", "~~~~~", "~~~~", "~~~"], TOKENS.code_fence, goto("fence_info_tilde")),

    // atx heading markers — 1 to 6 hashes followed by space/eol.
    match(
      ["######", "#####", "####", "###", "##", "#"],
      TOKENS.heading_marker,
      goto("heading_space"),
    ),

    // thematic break: ---, ***, ___. three or more chars.
    match(["---", "***", "___"], TOKENS.hr, goto("thematic_break_tail")),

    // blockquote marker. block_start_q reads the rest of the line, so
    // `> > foo` dispatches recursively: two markers, then the inner content
    // is block-start dispatched.
    match(">", TOKENS.blockquote_marker, goto("block_start_q")),

    // bullet list marker. `- `, `* `, `+ ` (marker + space).
    match(["- ", "* ", "+ "], TOKENS.list_marker, goto("list_body_probe")),

    // a list marker with a tab, or an ordered one, is paragraph text here,
    // but the paragraph may be in a list item
    ...(inside ? [] : [on(["-", "*", "+", DIGIT], enter("list_marker_probe"))]),

    // leading whitespace (1-3 spaces or a tab) — consume without
    // emitting so the block dispatch continues correctly for
    // indented lists and compositions like `> # heading`.
    kind === "fresh" ? on(SPACE, goto("block_start_c")) : on(SPACE),

    // fallback: anything else on this line is a paragraph.
    fallback(
      goto(kind === "c" ? "c_inline_content" : inside ? "m_inline_content" : "inline_content"),
    ),
  ];
}

// after a list marker and its space, what may start another block
const ITEM_BLOCK_STARTS = ["    ", "\t", "#", "`", "~", "<", "*", "-", "_", "+", DIGIT];

export default define_grammar({
  name: "markdown",
  states: {
    // -------------------------------------------------------------------
    // main — document entry. runs exactly once at position 0.
    //
    // the only reason this state exists is to catch yaml front matter,
    // which is only valid at the very start of the document. after that
    // decision is made, we never return to main.
    // -------------------------------------------------------------------
    main: {
      rules: [
        match("---\n", TOKENS.front_matter_marker, goto("front_matter_body")),
        fallback(goto("block_start")),
      ],
    },

    // front_matter_body — yaml content between `---` markers at document
    // start. terminates on a line that is exactly `---` or `...`. since
    // we have no line-start lookahead outside probes, we match the
    // newline+marker pair atomically.
    front_matter_body: {
      rules: [
        match(["\n---\n", "\n...\n"], TOKENS.front_matter_marker, goto("block_start")),
        match(["\n---", "\n..."], TOKENS.front_matter_marker, goto("block_start")),
        fallback({ token: TOKENS.raw_front_matter }),
      ],
    },

    // -------------------------------------------------------------------
    // block_start — entered at the beginning of every line (including
    // blank lines). the state machine "resets" here between blocks.
    // block_start stays at stack depth 0, line states that pick the next state are reached with goto
    //
    // block_start reads a line after a blank line or a block that is not a
    // paragraph, block_start_p one after a paragraph line outside any block
    // quote or list item, block_start_c one in a paragraph that may be inside
    // one (see block_start_rules)
    // -------------------------------------------------------------------
    block_start: { rules: block_start_rules("fresh") },
    block_start_p: { rules: block_start_rules("p") },
    block_start_c: { rules: block_start_rules("c") },
    block_start_m: { rules: block_start_rules("m") },
    block_start_mq: { rules: block_start_rules("mq") },
    // after a `>`, a line with nothing more is blank
    // a probe rereads what took it there, so the `>` goes first
    block_start_q: { rules: [fallback(goto("block_start_q_probe"))] },
    block_start_q_probe: {
      mode: "probe",
      fallback: "block_start",
      rules: [
        // indented code or an html start may come before a paragraph outside
        on(["    ", "\t"], goto("block_start_c")),
        on(SPACE),
        on(EOL, goto("block_start_blank")),
        on("<", goto("block_start_c")),
        fallback(goto("block_start_mq")),
      ],
    },
    block_start_blank: { rules: [on(SPACE), fallback(goto("block_start"))] },

    // heading_space — between the `#` prefix and the heading text.
    // commonmark requires a space (or eol) after the hashes; without
    // one, the line is a paragraph, not a heading.
    heading_space: {
      rules: [
        on("\n", goto("block_start")),
        on([" ", "\t"], goto("heading_body")),
        fallback(goto("c_inline_content")),
      ],
    },

    // heading_body — inline content inside an atx heading. ends at \n.
    // the reclassifier does NOT push heading onto the style stack, so
    // nested emphasis inside a heading is tagged just `"bold"` etc.,
    // not `"heading bold"`. the heading's own class comes from the
    // heading-marker token at the line start.
    heading_body: {
      rules: [
        on("\n", goto("block_start")),
        ...line_sub_rules("block_start"),
        ...link_openers("h_"),
        ...emph_openers("h_"),
        fallback({ token: TOKENS.heading }),
      ],
    },

    // -------------------------------------------------------------------
    // inline_content — default paragraph state. ends at \n (soft break
    // terminates paragraph for tokenization purposes; multi-line
    // paragraphs re-enter inline_content via block_start + fallback).
    // -------------------------------------------------------------------
    inline_content: {
      rules: [
        on("\n", goto("block_start_p")),
        ...line_sub_rules("block_start_p"),
        ...link_openers(""),
        ...emph_openers(""),
        // paragraph text is untokenized — the generator copies it verbatim.
        fallback({}),
      ],
    },

    // a paragraph line that may be in a block quote or list item
    c_inline_content: {
      rules: [
        on("\n", goto("block_start_c")),
        ...line_sub_rules("block_start_c"),
        ...link_openers("c_"),
        ...emph_openers("c_"),
        fallback({}),
      ],
    },

    // a paragraph line inside a block quote or list item
    m_inline_content: {
      rules: [
        on("\n", goto("block_start_m")),
        ...line_sub_rules("block_start_mq"),
        ...link_openers("m_"),
        ...emph_openers("m_"),
        fallback({}),
      ],
    },

    // emphasis bodies and links, for paragraphs and headings
    ...inline_states(""),
    ...inline_states("c_"),
    ...inline_states("m_"),
    ...inline_states("h_"),

    // -------------------------------------------------------------------
    // code span body. single-backtick runs only. newline inside an
    // unclosed code span terminates the block (unlike commonmark, which
    // allows multi-line code spans); this keeps state machine simple.
    // -------------------------------------------------------------------
    code_body: {
      rules: [
        match("`", TOKENS.code_close, leave()),
        on("\n", leave()),
        fallback({ token: TOKENS.code }),
      ],
    },

    // link title, see link_title_states
    ...link_title_states,

    link_reference_label: {
      rules: [
        // leave() for the same reason as link_destination above.
        match("]", TOKENS.url_link, leave()),
        on("\n", leave()),
        fallback({ token: TOKENS.property }),
      ],
    },

    // -------------------------------------------------------------------
    // autolink — anything between `<` and `>` on a line. raw html in
    // angle brackets gets the same treatment.
    // -------------------------------------------------------------------
    autolink_body: {
      rules: [
        match(">", TOKENS.autolink_close, leave()),
        on("\n", leave()),
        fallback({ token: TOKENS.autolink }),
      ],
    },

    // entity_body — after `&`, scan ascii alnum / `#` / `x` until `;`.
    entity_body: {
      rules: [
        match(";", TOKENS.entity, leave()),
        match([LETTER, DIGIT, "#", "x"], TOKENS.entity),
        fallback(leave()),
      ],
    },

    // after a `-`, `*`, `+` or digit at the start of a paragraph line, a tab
    // or an ordered list marker's `.` or `)` and a space make the line a
    // list item, so the paragraph may be in one. the probe takes nothing
    list_marker_probe: {
      mode: "probe",
      fallback: "inline_content",
      rules: [
        on(DIGIT),
        on([".\n", ".\r", ")\n", ")\r"], goto("block_start_c")),
        on(["\t", ". ", ".\t", ") ", ")\t"], enter("list_marker_tail")),
        fallback(goto("inline_content")),
      ],
    },
    // a list item with text after its marker, unless that text may start
    // another block (`*\t*\t*` is a thematic break)
    list_marker_tail: {
      mode: "probe",
      fallback: "block_start_c",
      rules: [
        on(SPACE),
        on(EOL, goto("block_start_c")),
        on(ITEM_BLOCK_STARTS, goto("block_start_c")),
        fallback(goto("block_start_mq")),
      ],
    },

    // -------------------------------------------------------------------
    // list body dispatch.
    //
    // after a `- `, `* `, or `+ ` marker, we might see a gfm task marker
    // (`[ ]`, `[x]`, `[X]`) or normal inline content.
    // -------------------------------------------------------------------
    list_body_probe: {
      rules: [
        match(["[ ] ", "[x] ", "[X] "], TOKENS.task_marker, goto("m_inline_content")),
        fallback(goto("list_body_check")),
      ],
    },
    // an empty list item, or one that starts with what may be another
    // block, may come before a paragraph outside it
    list_body_check: {
      mode: "probe",
      fallback: "c_inline_content",
      rules: [
        // a lone cr is no line break for the inline states
        on("\n", goto("block_start_c")),
        on("\r", goto("c_inline_content")),
        on(ITEM_BLOCK_STARTS, goto("c_inline_content")),
        on(" "),
        fallback(goto("m_inline_content")),
      ],
    },

    // indented_code — 4-space-indented code line. stays on its own line;
    // the next line re-enters block_start for fresh dispatch. the \n is
    // emitted as code-block so the token span is contiguous with the
    // previous line's content if another indented_code line follows
    // (same token type = coalesced).
    indented_code: {
      rules: [match("\n", TOKENS.code_block, leave()), fallback({ token: TOKENS.code_block })],
    },

    // thematic_break_tail — consumes any trailing `-` / `*` / `_` / space
    // characters on the same line, then returns to block_start.
    thematic_break_tail: {
      rules: [
        match("\n", TOKENS.hr, goto("block_start")),
        match(["-", "*", "_", " ", "\t"], TOKENS.hr),
        fallback(goto("c_inline_content")),
      ],
    },

    // -------------------------------------------------------------------
    // fenced code blocks.
    //
    // fence_info_*: the info string (language + metadata) on the open
    // line. terminates at \n, then we enter the body state.
    //
    // fence_body_*: raw code body. on \n, try to match the close fence
    // (fence_maybe_close_*). if it fails, go back to body.
    // -------------------------------------------------------------------
    fence_info_btick: {
      rules: [on("\n", goto("fence_body_btick")), fallback({ token: TOKENS.code_language })],
    },

    fence_body_btick: {
      rules: [
        match("\n", TOKENS.raw_code_block, goto("fence_maybe_close_btick")),
        fallback({ token: TOKENS.raw_code_block }),
      ],
    },

    fence_maybe_close_btick: {
      rules: [
        match(["``````", "`````", "````", "```"], TOKENS.code_fence, goto("fence_close_tail")),
        fallback(goto("fence_body_btick")),
      ],
    },

    fence_info_tilde: {
      rules: [on("\n", goto("fence_body_tilde")), fallback({ token: TOKENS.code_language })],
    },

    fence_body_tilde: {
      rules: [
        match("\n", TOKENS.raw_code_block, goto("fence_maybe_close_tilde")),
        fallback({ token: TOKENS.raw_code_block }),
      ],
    },

    fence_maybe_close_tilde: {
      rules: [
        match(["~~~~~~", "~~~~~", "~~~~", "~~~"], TOKENS.code_fence, goto("fence_close_tail")),
        fallback(goto("fence_body_tilde")),
      ],
    },

    fence_close_tail: {
      rules: [
        match("\n", TOKENS.code_fence, goto("block_start")),
        fallback({ token: TOKENS.code_fence }),
      ],
    },
  },
});
