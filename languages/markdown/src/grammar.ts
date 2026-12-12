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
//   - emphasis does not cross a line end (soft line break). unclosed emphasis
//     terminates at end of line rather than at end of paragraph.
//   - a line ends at an lf, a crlf or a lone cr, as in commonmark (LINE_END),
//     except in yaml front matter, which is read only with lf line ends.
//   - a link title may run over line breaks, as in commonmark, and ends
//     before a blank line or a line that starts a fence, an atx heading, a
//     thematic break or a list item that can interrupt a paragraph. every
//     paragraph may be in a block quote or list item, so a setext underline,
//     a `>` line and an empty or other list item are lazy text in a title,
//     though at the top level or under a container some of them end the
//     paragraph in commonmark. after a destination that holds a quote, a
//     title ends at them too. an html block start does not end a title.
//     on a title's next line a `>` after a tab is title text, though after a
//     marker and a tab commonmark may read it as a nested marker.
//   - a `(` title is one only when it closes on its line, before another
//     `(`. otherwise its `(` is url text, as before titles ran over lines.
//   - a link destination does not run over a line break, so a title on the
//     line after it is paragraph text.
//   - a link reference definition (`[a]: /u "t"`) is read only when its probe
//     sees all of it: a label on one line, a destination whose parens nest at
//     most two deep, a `(` title on one line, and no line in it that starts
//     with `>`, with `<` or with what may end the paragraph. the 999 char
//     label limit is not checked. as in commonmark none starts on a line
//     that goes on a paragraph. none starts after a line read as indented
//     code either, which may be
//     paragraph text in a list item, and a `>` line after a paragraph is read
//     as going on it, though it may start a block quote that holds one.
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

// a line ends at an lf, a crlf or a lone cr, as in commonmark. the longest
// match wins, so a crlf is one line end
const LINE_END = ["\r\n", "\n", "\r"];
// a line end and another one right after it, a blank line
const BLANK_LINE = LINE_END.flatMap((a) => LINE_END.map((b) => a + b)).filter(
  (pair) => pair !== "\r\n",
);
// the chars a line end starts with. a one-char rule that moves to another
// state does not take its char, where a longer one does, so a rule that leaves
// the line end to the next state matches these. a token that takes its line
// end takes them one at a time, so they join the token, and after a cr, `cr`
// takes an lf that follows it
const LINE_END_CHARS = ["\n", "\r"];
const take_line_end = (token: string, next: string, cr: string): GrammarRule[] => [
  match("\n", token, goto(next)),
  match("\r", token, goto(cr)),
];
const after_cr = (token: string, next: string): GrammarState => ({
  rules: [match("\n", token, goto(next)), fallback(goto(next))],
});
// a backslash at the end of a line is a hard line break
const HARD_BREAK = LINE_END.map((end) => `\\${end}`);

// a tokenless pop never consumes, so a nested body unwinds and the line state emits the break
const HARD_BREAK_UNWIND = on(HARD_BREAK, leave());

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

const SPACE = [" ", "\t"];

// `next` reads the line after a line break, a title without one ends there
function title_body(close: string, next?: string): GrammarState {
  return {
    rules: [
      match(close, TOKENS.url_title, leave()),
      match("\\", TOKENS.url_title, enter("title_escape")),
      next === undefined ? on(LINE_END, leave()) : on(LINE_END, enter(next)),
      fallback({ token: TOKENS.url_title }),
    ],
  };
}

const HEADING_STARTS = ["#", "##", "###", "####", "#####", "######"].flatMap((hashes) =>
  [...SPACE, ...LINE_END].map((after) => hashes + after),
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
  const end_at_eol = () => on(LINE_END, goto("title_end"));
  // a line of one or two `*` or `_` is text, an empty list item or emphasis
  const at_eol = () => (ends_at_one ? end_at_eol() : on(LINE_END, enter("title_line_start_q")));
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
// that is not empty (an ordered one only from 1), and a lone `-`.
//
// a paragraph may be in a block quote or list item ("lazy"), and a line
// without the markers may be lazy, so a setext underline or an empty list
// item is title text and the title goes on, as it did before titles ended.
// after a destination that holds a quote ("strict") the title is one that
// did not run there before, so it ends at every line that may end the
// paragraph: a setext underline, a `>` line, any list item, empty or
// ordered from any number, and what may start an html block
type LineKind = "lazy" | "strict";
const line_interrupts = (kind: LineKind) => [
  on("```", goto("title_next_fence")),
  on("~~~", goto("title_end")),
  on(HEADING_STARTS, goto("title_end")),
  on(["######", "#####", "####", "###", "##", "#"], enter("title_next_hash")),
  on(
    [...SPACE, ...LINE_END].map((after) => `-${after}`),
    goto("title_end"),
  ),
  on("-", enter(kind === "lazy" ? "title_next_lazy_dash_1" : "title_next_dash_1")),
  kind === "strict"
    ? on(
        ["*", "+"].flatMap((marker) => [...SPACE, ...LINE_END].map((after) => marker + after)),
        goto("title_end"),
      )
    : on(["* ", "*\t", "+ ", "+\t", "1. ", "1.\t", "1) ", "1)\t"], goto("title_next_item")),
  ...(kind === "strict"
    ? [on(DIGIT, enter("title_next_ordered")), on("<", enter("title_next_html"))]
    : []),
  on("*", enter("title_next_star_1")),
  on("_", enter("title_next_under_1")),
  ...(kind === "lazy" ? [] : [on("=", enter("title_next_equals"))]),
];

const ANGLE_ESCAPES = ["\\<", "\\>", "\\\\"];

// reads a `<` destination up to its `>` and what follows it: spaces and
// then the `)` or a title. the probes take nothing. `gate` holds the `<`,
// at the end of input the probes enter angle_eof over it, which takes the
// `<` as url and leaves, and the gate goes on in the url, as at a line break
function angle_probes(
  gate: string,
  name: string,
  angle: string,
  url: string,
): Record<string, GrammarState> {
  return {
    [gate]: { rules: [on("<", enter(name)), fallback(goto(url))] },
    [name]: {
      mode: "probe",
      fallback: "angle_eof",
      rules: [on(ANGLE_ESCAPES), on(">", enter(`${name}_end`)), on(["<", ...LINE_END], goto(url))],
    },
    [`${name}_end`]: {
      mode: "probe",
      fallback: "angle_eof",
      rules: [on(SPACE), on([")", '"', "'", "("], goto(angle)), fallback(goto(url))],
    },
  };
}

// a `(` title stays on its line: it is one only when its `)` comes before
// the line break and before another `(`, and otherwise the `(` is url text,
// so a `(` title never runs over the lines after it. `open` opens the title
// at the `(`, the probe takes nothing. at the end of input it enters the
// url, as at a line break, the rest of the input has no `)` to leave it
function paren_title_probe(open: Partial<GrammarRule>, url: string): GrammarState {
  return {
    mode: "probe",
    fallback: url,
    rules: [on(["\\(", "\\)", "\\\\"]), on(")", open), on(["(", ...LINE_END], goto(url))],
  };
}

// the link title states, mdsvex takes them by name. a title is `"…"`, `'…'`
// or `(…)`. a quoted title in a paragraph runs over line breaks, as
// commonmark lets it, past the `>` markers of its next lines, and ends
// before a blank line or a line that starts a block. a title in a heading
// (the _line ones) and a `(` title end at the line break. the end is not
// taken: the destination state reads the line break and closes the link
// there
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
  title_double_x: title_body('"', "title_next_line_x"),
  title_single_x: title_body("'", "title_next_line_x"),
  title_double_line: title_body('"'),
  title_single_line: title_body("'"),
  title_paren_line: title_body(")"),

  // a backslash takes the next char, but never a line break, so a blank
  // line after it still ends the title
  title_escape: {
    rules: [on(LINE_END, leave()), fallback({ token: TOKENS.url_title, exit: true })],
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
      on(LINE_END, goto("title_end")),
      on(["    ", "\t"], goto("title_next_text")),
      on(" "),
      on(">", enter("title_next_quoted_line")),
      ...line_interrupts("lazy"),
      fallback(enter("title_line_start")),
    ],
  },
  title_next_line_x: {
    mode: "probe",
    fallback: "title_eof_end",
    rules: [
      on(LINE_END, goto("title_end")),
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
      on(LINE_END, goto("title_end")),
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
    rules: [on(LINE_END, goto("title_end")), on(SPACE), fallback(enter("title_line_start"))],
  },
  title_next_quoted_text: {
    mode: "probe",
    fallback: "title_eof_end",
    rules: [on(LINE_END, goto("title_end")), on(SPACE), fallback(enter("title_line_start_q"))],
  },
  // a backtick fence, unless its info string has a backtick
  title_next_fence: {
    mode: "probe",
    fallback: "title_eof_end",
    rules: [on("`"), on(LINE_END, goto("title_end")), fallback(goto("title_next_fence_info"))],
  },
  title_next_fence_info: {
    mode: "probe",
    fallback: "title_eof_end",
    rules: [on("`", enter("title_line_start_q")), on(LINE_END, goto("title_end"))],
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
      on(
        [".", ")"].flatMap((marker) => [...SPACE, ...LINE_END].map((after) => marker + after)),
        goto("title_end"),
      ),
      fallback(enter("title_line_start_q")),
    ],
  },
  // an empty list item does not interrupt a paragraph
  title_next_item: {
    mode: "probe",
    fallback: "title_eof_end",
    rules: [on(SPACE), on(LINE_END, enter("title_line_start_q")), fallback(goto("title_end"))],
  },
  // a setext underline, `=` or `-` and then only spaces or tabs
  title_next_equals: {
    mode: "probe",
    fallback: "title_eof_end",
    rules: [
      on("="),
      on(SPACE, goto("title_next_equals_tail")),
      on(LINE_END, goto("title_end")),
      fallback(enter("title_line_start_q")),
    ],
  },
  title_next_equals_tail: {
    mode: "probe",
    fallback: "title_eof_end",
    rules: [on(SPACE), on(LINE_END, goto("title_end")), fallback(enter("title_line_start_q"))],
  },
  // `-x` has gone past its first `-`; a run of `-` is a setext underline
  ...break_states("dash", "-", true),
  ...break_states("lazy_dash", "-", false),
  ...break_states("star", "*", false),
  ...break_states("under", "_", false),

  title_end: { rules: [fallback(leave())] },
  // the input ends in a blank line, it is read from block_start
  title_eof_end: { rules: [fallback(goto("block_start"))] },
  // a `<` destination at the end of input, see angle_probes
  angle_eof: { rules: [match("<", TOKENS.url, leave())] },

  // a line with no marker: the line break and the spaces before the text
  // are the title's, one char at a time so they join its token. the probe
  // saw text on the line, so only one line break comes
  title_line_start: {
    rules: [match([...LINE_END_CHARS, " ", "\t"], TOKENS.url_title), fallback(leave())],
  },
  // a line that may have markers: the line break joins the title token, the
  // markers are blockquote_marker, as in a block quote, and the spaces around
  // them get no token. the markers end as in title_next_quoted_line, the
  // probe checked that the first one comes after at most 3 spaces
  title_line_start_q: {
    rules: [
      match(LINE_END_CHARS, TOKENS.url_title),
      on(["     ", "\t"], leave()),
      on(" "),
      match(">", TOKENS.blockquote_marker),
      fallback(leave()),
    ],
  },
};

// a link reference definition, `[label]: destination "title"`. it starts a
// block, never a line that goes on a paragraph, so block_start probes for one
// and paragraph_line_start does not. the probe reads the whole definition
// first, as a line that only starts like one is a paragraph:
//
// - a label on one line, not blank, with no `[` or `]` but escaped ones, and
//   not a footnote's `^`, then `:`
// - spaces and at most one line break, then a destination: `<…>` on its line,
//   or a run with no spaces whose parens balance, two deep at most
// - then the end of the line, or spaces and a title that closes, and then
//   only spaces to the end of the line. a quoted title may run over lines,
//   not over a blank line or a line that starts a heading, a fence or a list
//   item; a `(` title stays on its line, as in a link
//
// a title may also come on the line after the destination. a second probe
// reads that line, and if it holds no title that closes, the definition ends
// with its destination and the line is read as a new block. the tokens are
// those of a link: link_text for the label, url and url_title. the title is
// read by the link title states, so it ends where a link's title ends
const DEFINITION_FAIL = goto("inline_content");
const DEFINITION_DONE = goto("definition_open");

// a line that may end the paragraph ends a definition that goes on over it:
// a blank line, a heading, a fence, a list item that may interrupt, a
// thematic break or setext underline, or a footnote definition. so does a
// `>`, the probe cannot tell a marker that goes on a block quote from one that
// starts one, and a `<`, which may start an html block on a lazy line
const DEFINITION_LINE_ENDS = [
  ...LINE_END,
  ">",
  "<",
  "[^",
  ...HEADING_STARTS,
  "```",
  "~~~",
  "---",
  "***",
  "___",
  ...["-", "*", "+"].flatMap((marker) => [...SPACE, ...LINE_END].map((after) => marker + after)),
  ...["1.", "1)"].flatMap((marker) => [`${marker} `, `${marker}\t`]),
];

// the title probes named with `name`: `done` when the title closes and only
// spaces follow it on its line, `fail` otherwise
function definition_title_probes(
  name: string,
  done: Partial<GrammarRule>,
  fail: Partial<GrammarRule>,
  fail_state: string,
): Record<string, GrammarState> {
  const probe = (rules: GrammarState["rules"], eof = fail_state): GrammarState => ({
    mode: "probe",
    fallback: eof,
    rules,
  });
  const states: Record<string, GrammarState> = {};
  for (const [kind, quote] of [
    ["double", '"'],
    ["single", "'"],
  ]) {
    states[`${name}_${kind}`] = probe([
      on([`\\${quote}`, "\\\\"]),
      on(quote, enter(`${name}_end`)),
      on(LINE_END, enter(`${name}_${kind}_next`)),
    ]);
    states[`${name}_${kind}_next`] = probe([
      on(SPACE),
      on(DEFINITION_LINE_ENDS, fail),
      fallback(goto(`${name}_${kind}`)),
    ]);
  }
  states[`${name}_paren`] = probe([
    on(["\\)", "\\\\"]),
    on(")", enter(`${name}_end`)),
    on(LINE_END, fail),
  ]);
  states[`${name}_end`] = probe([on(SPACE), on(LINE_END, done), fallback(fail)], "definition_open");
  return states;
}

const DESTINATION_ESCAPES = ["\\(", "\\)", "\\\\"];

const definition_states: Readonly<Record<string, GrammarState>> = {
  // the probe, entered at the `[`
  definition_label_start: {
    mode: "probe",
    fallback: "inline_content",
    rules: [
      on(SPACE),
      on(["[", "]", "^", ...LINE_END], DEFINITION_FAIL),
      fallback(goto("definition_label")),
    ],
  },
  definition_label: {
    mode: "probe",
    fallback: "inline_content",
    rules: [
      on(["\\[", "\\]", "\\\\"]),
      on("]:", enter("definition_marker")),
      on(["[", "]", ...LINE_END], DEFINITION_FAIL),
    ],
  },
  definition_marker: {
    mode: "probe",
    fallback: "inline_content",
    rules: [
      on(SPACE),
      on(LINE_END, enter("definition_marker_line")),
      on("<", enter("definition_angle")),
      fallback(goto("definition_raw")),
    ],
  },
  // the line after the `:`, past its indent
  definition_marker_line: {
    mode: "probe",
    fallback: "inline_content",
    rules: [
      on(SPACE),
      on(DEFINITION_LINE_ENDS, DEFINITION_FAIL),
      on("<", enter("definition_angle")),
      fallback(goto("definition_raw")),
    ],
  },
  definition_angle: {
    mode: "probe",
    fallback: "inline_content",
    rules: [
      on(ANGLE_ESCAPES),
      on(">", enter("definition_angle_end")),
      on(["<", ...LINE_END], DEFINITION_FAIL),
    ],
  },
  definition_angle_end: {
    mode: "probe",
    fallback: "definition_open",
    rules: [
      on(SPACE, enter("definition_after")),
      on(LINE_END, DEFINITION_DONE),
      fallback(DEFINITION_FAIL),
    ],
  },
  definition_raw: {
    mode: "probe",
    fallback: "definition_open",
    rules: [
      on(DESTINATION_ESCAPES),
      on("(", enter("definition_raw_1")),
      on(")", DEFINITION_FAIL),
      on(SPACE, enter("definition_after")),
      on(LINE_END, DEFINITION_DONE),
    ],
  },
  definition_raw_1: {
    mode: "probe",
    fallback: "inline_content",
    rules: [
      on(DESTINATION_ESCAPES),
      on("(", enter("definition_raw_2")),
      on(")", enter("definition_raw")),
      on([...SPACE, ...LINE_END], DEFINITION_FAIL),
    ],
  },
  definition_raw_2: {
    mode: "probe",
    fallback: "inline_content",
    rules: [
      on(DESTINATION_ESCAPES),
      on(")", enter("definition_raw_1")),
      on(["(", ...SPACE, ...LINE_END], DEFINITION_FAIL),
    ],
  },
  // spaces after the destination, then the line end or a title
  definition_after: {
    mode: "probe",
    fallback: "definition_open",
    rules: [
      on(SPACE),
      on(LINE_END, DEFINITION_DONE),
      on('"', enter("definition_title_double")),
      on("'", enter("definition_title_single")),
      on("(", enter("definition_title_paren")),
      fallback(DEFINITION_FAIL),
    ],
  },
  ...definition_title_probes(
    "definition_title",
    DEFINITION_DONE,
    DEFINITION_FAIL,
    "inline_content",
  ),

  // the definition, as the probe read it
  definition_open: {
    rules: [match("[", TOKENS.link_text_open, goto("definition_label_text"))],
  },
  definition_label_text: {
    rules: [
      match("]", TOKENS.link_text_close, goto("definition_colon")),
      ESCAPE_RULE,
      fallback({ token: TOKENS.link_text }),
    ],
  },
  definition_colon: {
    rules: [match(":", TOKENS.punctuation, goto("definition_destination"))],
  },
  definition_destination: {
    rules: [
      on(SPACE),
      on(LINE_END_CHARS, goto("definition_destination_line")),
      match("<", TOKENS.url, goto("definition_destination_angle")),
      fallback(goto("definition_destination_raw")),
    ],
  },
  definition_destination_line: {
    rules: [
      on([...SPACE, ...LINE_END]),
      match("<", TOKENS.url, goto("definition_destination_angle")),
      fallback(goto("definition_destination_raw")),
    ],
  },
  definition_destination_angle: {
    rules: [
      match(ANGLE_ESCAPES, TOKENS.url),
      match(">", TOKENS.url, goto("definition_after_destination")),
      fallback({ token: TOKENS.url }),
    ],
  },
  definition_destination_raw: {
    rules: [
      on(SPACE, goto("definition_after_destination")),
      on(LINE_END_CHARS, goto("definition_next_line")),
      fallback({ token: TOKENS.url }),
    ],
  },
  definition_after_destination: {
    rules: [
      on(SPACE),
      on(LINE_END_CHARS, goto("definition_next_line")),
      on(['"', "'", "("], goto("definition_title")),
      fallback(goto("block_start")),
    ],
  },
  // at the line break after the destination, the probe reads the next line
  // for a title. the end of input, a blank line and every other line are read
  // from block_start
  definition_next_line: {
    rules: [on(LINE_END, enter("definition_next_probe")), fallback(goto("block_start"))],
  },
  definition_next_probe: {
    mode: "probe",
    fallback: "block_start",
    rules: [
      on(SPACE),
      on(DEFINITION_LINE_ENDS, goto("block_start")),
      on('"', enter("definition_next_title_double")),
      on("'", enter("definition_next_title_single")),
      on("(", enter("definition_next_title_paren")),
      fallback(goto("block_start")),
    ],
  },
  ...definition_title_probes(
    "definition_next_title",
    goto("definition_title_line"),
    goto("block_start"),
    "block_start",
  ),
  definition_title_line: {
    rules: [on([...SPACE, ...LINE_END]), fallback(goto("definition_title"))],
  },
  definition_title: {
    rules: [
      on(SPACE),
      match('"', TOKENS.url_title, enter("title_double")),
      match("'", TOKENS.url_title, enter("title_single")),
      match("(", TOKENS.url_title, enter("title_paren_line")),
      fallback(goto("block_start")),
    ],
  },
};

// hard line break via `\<newline>`. must come before the escape rule so
// the `\` + `\n` pair wins over the literal escape patterns. `next` reads
// the next line
const line_sub_rules = (next: string) => [
  match(HARD_BREAK, TOKENS.hard_break, goto(next)),
  ESCAPE_RULE,
];

const NESTED_SUB_RULES = [HARD_BREAK_UNWIND, ESCAPE_RULE];

// the rules at the start of a line. block_start reads a line after a blank
// line or a block that is no paragraph, where a link reference definition may
// start. a paragraph line ends in paragraph_line_start, which reads its line
// break and the next line, where a definition may not start, and goes on in
// paragraph_line after an indent or a `>` marker (a tokenless goto does not
// take its char, so the line break is read here). a blank line goes back to
// block_start. ordering matters, longer and more specific block prefixes come
// first
type LineStart = "block" | "paragraph_start" | "paragraph";
function line_start_rules(kind: LineStart): GrammarRule[] {
  const next = kind === "paragraph_start" ? goto("paragraph_line") : undefined;
  return [
    // blank lines / line endings consumed without emitting.
    ...(kind === "block"
      ? [on(LINE_END)]
      : kind === "paragraph_start"
        ? [on(BLANK_LINE, goto("block_start")), on(LINE_END)]
        : [on(LINE_END_CHARS, goto("block_start"))]),

    // indented code block: exactly 4 leading spaces (or tab).
    match(["    ", "\t"], TOKENS.code_block, goto("indented_code")),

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

    // blockquote marker. stays in this state so `> > foo` dispatches
    // recursively: two markers, then the inner content is dispatched as a
    // fresh line.
    match(">", TOKENS.blockquote_marker, next),

    // bullet list marker. `- `, `* `, `+ ` (marker + space).
    match(["- ", "* ", "+ "], TOKENS.list_marker, goto("list_body_probe")),

    // a link reference definition, see definition_states
    ...(kind === "block" ? [on("[", enter("definition_label_start"))] : []),

    // leading whitespace (1-3 spaces or a tab) — consume without
    // emitting so the block dispatch continues correctly for
    // indented lists and compositions like `> # heading`.
    on([" ", "\t"], next),

    // fallback: anything else on this line is a paragraph.
    fallback(goto("inline_content")),
  ];
}

type Prefix = "" | "h_";

// the emphasis bodies and link states, named with `prefix`: "" in a
// paragraph, "h_" in a heading. only the link title differs between them.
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
        on(LINE_END, leave()),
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
      on(LINE_END, leave()),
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
  // (`("t")`, the destination is `"t"`), is url text
  const close_rules = [match(")", TOKENS.url_link, leave()), on(LINE_END, leave())];
  // in a paragraph, a quote in the destination moves to the _x states. the
  // title after them ends at every line that may end the paragraph (see
  // line_interrupts)
  const quoted = prefix === "h_" ? undefined : "link_destination_body_x";
  const quote_rules = quoted === undefined ? [] : [match(['"', "'"], TOKENS.url, goto(quoted))];
  states[`${prefix}link_destination`] = {
    rules: [
      ...close_rules,
      match(SPACE, TOKENS.url),
      on("<", goto(`${prefix}angle_gate`)),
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
      `${prefix}angle_gate`,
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
  for (const x of quoted === undefined ? [""] : ["", "_x"]) {
    const name = (state: string) => `${prefix}${state}${x}`;
    const title = x === "_x" ? "_x" : prefix === "h_" ? "_line" : "";
    states[name("link_destination_body")] = {
      rules: [
        ...close_rules,
        match(SPACE, TOKENS.url, goto(name("link_destination_space"))),
        ...(x === "" ? quote_rules : []),
        fallback({ token: TOKENS.url }),
      ],
    };
    states[name("link_destination_space")] = {
      rules: [
        ...close_rules,
        match(SPACE, TOKENS.url),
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
        match(SPACE, TOKENS.url),
        match('"', TOKENS.url_title, enter(`title_double${title}`)),
        match("'", TOKENS.url_title, enter(`title_single${title}`)),
        match("(", TOKENS.url_title, enter("title_paren_line")),
        fallback(leave()),
      ],
    };
  }
  return states;
}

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
    // blank lines) that does not go on a paragraph, paragraph_line_start at
    // the beginning of one that may. the state machine "resets" here between
    // blocks. both stay at stack depth 0, line states that pick the next
    // state are reached with goto
    // -------------------------------------------------------------------
    block_start: { rules: line_start_rules("block") },
    paragraph_line_start: { rules: line_start_rules("paragraph_start") },
    paragraph_line: { rules: line_start_rules("paragraph") },

    // heading_space — between the `#` prefix and the heading text.
    // commonmark requires a space (or eol) after the hashes; without
    // one, the line is a paragraph, not a heading.
    heading_space: {
      rules: [
        on(LINE_END_CHARS, goto("block_start")),
        on([" ", "\t"], goto("heading_body")),
        fallback(goto("inline_content")),
      ],
    },

    // heading_body — inline content inside an atx heading. ends at \n.
    // the reclassifier does NOT push heading onto the style stack, so
    // nested emphasis inside a heading is tagged just `"bold"` etc.,
    // not `"heading bold"`. the heading's own class comes from the
    // heading-marker token at the line start.
    heading_body: {
      rules: [
        on(LINE_END_CHARS, goto("block_start")),
        // a heading ends at its line end, so a backslash before it is text
        ESCAPE_RULE,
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
        on(LINE_END_CHARS, goto("paragraph_line_start")),
        ...line_sub_rules("paragraph_line"),
        ...link_openers(""),
        ...emph_openers(""),
        // paragraph text is untokenized — the generator copies it verbatim.
        fallback({}),
      ],
    },

    // emphasis bodies and links, for paragraphs and headings
    ...inline_states(""),
    ...inline_states("h_"),

    // -------------------------------------------------------------------
    // code span body. single-backtick runs only. newline inside an
    // unclosed code span terminates the block (unlike commonmark, which
    // allows multi-line code spans); this keeps state machine simple.
    // -------------------------------------------------------------------
    code_body: {
      rules: [
        match("`", TOKENS.code_close, leave()),
        on(LINE_END, leave()),
        fallback({ token: TOKENS.code }),
      ],
    },

    // link title, see link_title_states
    ...link_title_states,

    // link reference definitions, see definition_states
    ...definition_states,

    link_reference_label: {
      rules: [
        // leave() for the same reason as link_destination above.
        match("]", TOKENS.url_link, leave()),
        on(LINE_END, leave()),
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
        on(LINE_END, leave()),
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

    // -------------------------------------------------------------------
    // list body dispatch.
    //
    // after a `- `, `* `, or `+ ` marker, we might see a gfm task marker
    // (`[ ]`, `[x]`, `[X]`) or normal inline content.
    // -------------------------------------------------------------------
    list_body_probe: {
      rules: [
        match(["[ ] ", "[x] ", "[X] "], TOKENS.task_marker, goto("inline_content")),
        // an item's first line starts a block, so it may hold a definition
        on("[", enter("definition_label_start")),
        fallback(goto("inline_content")),
      ],
    },

    // indented_code — 4-space-indented code line. stays on its own line;
    // the next line re-enters paragraph_line for fresh dispatch: the line may
    // be paragraph text in a list item, so no definition starts after it. the
    // \n is emitted as code-block so the token span is contiguous with the
    // previous line's content if another indented_code line follows
    // (same token type = coalesced).
    indented_code: {
      rules: [
        ...take_line_end(TOKENS.code_block, "paragraph_line", "indented_code_cr"),
        fallback({ token: TOKENS.code_block }),
      ],
    },
    indented_code_cr: after_cr(TOKENS.code_block, "paragraph_line"),

    // thematic_break_tail — consumes any trailing `-` / `*` / `_` / space
    // characters on the same line, then returns to block_start.
    thematic_break_tail: {
      rules: [
        ...take_line_end(TOKENS.hr, "block_start", "thematic_break_cr"),
        match(["-", "*", "_", " ", "\t"], TOKENS.hr),
        fallback(goto("inline_content")),
      ],
    },
    thematic_break_cr: after_cr(TOKENS.hr, "block_start"),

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
      rules: [
        on(LINE_END_CHARS, goto("fence_body_btick")),
        fallback({ token: TOKENS.code_language }),
      ],
    },

    fence_body_btick: {
      rules: [
        ...take_line_end(TOKENS.raw_code_block, "fence_maybe_close_btick", "fence_body_btick_cr"),
        fallback({ token: TOKENS.raw_code_block }),
      ],
    },
    fence_body_btick_cr: after_cr(TOKENS.raw_code_block, "fence_maybe_close_btick"),

    fence_maybe_close_btick: {
      rules: [
        match(["``````", "`````", "````", "```"], TOKENS.code_fence, goto("fence_close_tail")),
        fallback(goto("fence_body_btick")),
      ],
    },

    fence_info_tilde: {
      rules: [
        on(LINE_END_CHARS, goto("fence_body_tilde")),
        fallback({ token: TOKENS.code_language }),
      ],
    },

    fence_body_tilde: {
      rules: [
        ...take_line_end(TOKENS.raw_code_block, "fence_maybe_close_tilde", "fence_body_tilde_cr"),
        fallback({ token: TOKENS.raw_code_block }),
      ],
    },
    fence_body_tilde_cr: after_cr(TOKENS.raw_code_block, "fence_maybe_close_tilde"),

    fence_maybe_close_tilde: {
      rules: [
        match(["~~~~~~", "~~~~~", "~~~~", "~~~"], TOKENS.code_fence, goto("fence_close_tail")),
        fallback(goto("fence_body_tilde")),
      ],
    },

    fence_close_tail: {
      rules: [
        ...take_line_end(TOKENS.code_fence, "block_start", "fence_close_cr"),
        fallback({ token: TOKENS.code_fence }),
      ],
    },
    fence_close_cr: after_cr(TOKENS.code_fence, "block_start"),
  },
});
