// MDX grammar, markdown with JSX, expressions and ESM as MDX 2 and 3 read them.
//
// The markdown states come from @twinkleplop/markdown and are changed where
// MDX reads differently. The JSX, expression and ESM states follow
// micromark-extension-mdxjs, the parser inside @mdx-js/mdx.
//
// Scope:
//   - markdown: what the markdown grammar reads, with fenced code that closes
//     on an indented fence (in a list or under a JSX tag), blocks on the first
//     line of a list item, and code spans of one to three backticks that may
//     run over lines of a paragraph.
//   - ESM: a line that starts with `import ` or `export ` at column 1, outside
//     a paragraph, starts a block that runs to the first blank line where its
//     braces, brackets and template literals are closed. The body is
//     raw_script, embedded as TSX.
//   - JSX tags, in flow and in text: `<Name>`, `</Name>`, `<Name />`, `<>`,
//     `</>`, member names `<a.b>`, namespaces `<a:b>`, attributes with a
//     quoted value, a `{value}` or no value, and `{...spread}`. A tag may run
//     over lines. The children are markdown, as in MDX.
//   - `{expressions}` in flow, in text and in tags. The body is
//     raw_mdx_expression, embedded as a TSX expression. It ends at the `}`
//     that closes it, counting braces outside strings, template literals and
//     comments.
//   - front matter between `---` lines at the start, as raw_front_matter, when
//     the closing line is there.
//
// MDX turns some markdown off, and so does this grammar:
//   - indented code: four spaces are indentation.
//   - HTML: `<!-- -->` is not a comment, a tag is JSX.
//   - autolinks: `<https://a.b>` reads as a tag up to where MDX stops
//     reading it as one.
//   - a `<` before a space, a digit or other text that cannot start a name is
//     text, as in MDX.
//
// Where it ends:
//   - MDX stops at a character a tag cannot hold. Here the tag ends there and
//     the character is text again.
//   - a blank line ends an open tag, expression or ESM block unless the next
//     line starts with a space, a tab or a closing character (`/` or `>` in a
//     tag; `}`, `)`, `]` or `<` in an expression or ESM). MDX allows blank
//     lines in a flow tag or expression, and this keeps one unclosed `<` or
//     `{` from coloring the rest of the file.
//   - a string in an expression ends at its line end, as in JavaScript.
//
// Known limitations:
//   - flow and text are not told apart. A line after a tag or expression that
//     fills its own line is read as part of a paragraph, so `import` there is
//     text.
//   - a regular expression literal in an expression is not known, so a quote
//     or a brace in it counts.
//   - JSX text inside an expression is not known, so a quote in it opens a
//     string to the end of the line.
//   - a template literal or comment with a blank line followed by a line at
//     column 1 ends there, as any open expression does.
//   - braces nested deeper than EXPRESSION_DEPTH are not counted.
//   - container prefixes (`>` of a block quote) on the later lines of a tag or
//     expression are read as part of it, and a fence in a block quote or list
//     item does not end with the quote or item.
//   - a code span of four or more backticks is text, a fence of seven or more
//     backticks reads as six and an info string. After an escaped backtick
//     the rest of its run is text.
//   - the other markdown limits of @twinkleplop/markdown hold here too.

import { ALNUM, LETTER, enter, fallback, goto, leave, match, on, range } from "@twinkleplop/core";
import type { GrammarRule, GrammarState } from "@twinkleplop/core";
import * as TOKENS from "@twinkleplop/core/tokens";
import { define_grammar } from "@twinkleplop/core/compile";
import { raw_grammar as markdown } from "@twinkleplop/markdown";

export const raw_mdx_expression = "raw_mdx_expression";
const RAW_ESM = TOKENS.raw_script;

// how many braces, template literals and `${` an expression counts
export const EXPRESSION_DEPTH = 16;

const NON_ASCII = range([[0x80, 0xffff]]);
const ID_START = [LETTER, "$", "_", NON_ASCII];
const ID_CONTINUE = [ALNUM, "$", "_", "-", NON_ASCII];
const SPACE = [" ", "\t", "\r", "\f", "\v"];

const states: Record<string, GrammarState> = {};
const add = (name: string, rules: GrammarRule[], probe_fallback?: string) => {
  states[name] =
    probe_fallback === undefined ? { rules } : { mode: "probe", fallback: probe_fallback, rules };
};

// -------------------------------------------------------------------------
// blank lines inside a tag, an expression or ESM
// -------------------------------------------------------------------------

add("unwind", [fallback(leave())]);

// a `\n` enters the probe, which reads on to the next line with text. It goes
// on in the state that saw the `\n` (through `next`, which reads the `\n`)
// unless a blank line is followed by a line that starts with neither a space
// nor one of `closers`. Then `unwind` pops back, and the `\n` is read again by
// each state below until one that is not inside the construct.
function blank_line_probe(name: string, next: string, closers: string[]) {
  add(name, [on(SPACE), on("\n", goto(`${name}_blank`)), fallback(enter(next))], next);
  add(
    `${name}_blank`,
    [
      on(["\n", "\r"]),
      on([" ", "\t"], goto(`${name}_indent`)),
      on(closers, enter(next)),
      fallback(goto("unwind")),
    ],
    next,
  );
  add(`${name}_indent`, [on(SPACE), on("\n", goto(`${name}_blank`)), fallback(enter(next))], next);
}

// -------------------------------------------------------------------------
// JavaScript in an expression or in ESM: only what decides where it ends
// -------------------------------------------------------------------------

function javascript(family: string, raw: string, first_template: number) {
  const name = (state: string) => `${family}_${state}`;
  const probe = name("line");
  const next = name("next");
  // the line ends and spaces the probe read past
  add(next, [match(["\n", ...SPACE], raw), fallback(leave())]);
  blank_line_probe(probe, next, ["}", ")", "]", "<"]);
  const newline = on("\n", enter(probe));

  const escapes = match(["\\\\", '\\"', "\\'", "\\`", "\\$", "\\{", "\\}"], raw);
  for (const [kind, quote] of [
    ["double", '"'],
    ["single", "'"],
  ]) {
    add(name(kind), [
      escapes,
      match(quote, raw, leave()),
      on("\n", leave()),
      fallback({ token: raw }),
    ]);
  }
  add(name("line_comment"), [on("\n", leave()), fallback({ token: raw })]);
  add(name("block_comment"), [match("*/", raw, leave()), newline, fallback({ token: raw })]);

  const deeper = (depth: number, state: string) =>
    depth < EXPRESSION_DEPTH ? enter(name(`${state}_${depth + 1}`)) : {};

  // the rules of code at `depth`, before its closing `}`
  const code = (depth: number): GrammarRule[] => [
    newline,
    match('"', raw, enter(name("double"))),
    match("'", raw, enter(name("single"))),
    match("//", raw, enter(name("line_comment"))),
    match("/*", raw, enter(name("block_comment"))),
    match("`", raw, deeper(depth, "template")),
    match("{", raw, deeper(depth, "code")),
  ];

  for (let depth = 1; depth <= EXPRESSION_DEPTH; depth++) {
    if (depth > 1) {
      add(name(`code_${depth}`), [
        ...code(depth),
        match("}", raw, leave()),
        fallback({ token: raw }),
      ]);
    }
    if (depth < first_template) continue;
    add(name(`template_${depth}`), [
      newline,
      escapes,
      match("`", raw, leave()),
      match("${", raw, deeper(depth, "code")),
      fallback({ token: raw }),
    ]);
  }
  return code;
}

// an expression: `{`, a body that ends at its own `}`, and `}`
const expression = javascript("expression", raw_mdx_expression, 2);
const EXPRESSION = match("{", TOKENS.expression, enter("expression_code_1"));
add("expression_code_1", [
  ...expression(1),
  match("}", TOKENS.expression, leave()),
  fallback({ token: raw_mdx_expression }),
]);

// ESM: `import ` or `export ` at column 1, up to a blank line at depth 0
const esm = javascript("esm", RAW_ESM, 1);
add("esm", [
  on("\n", enter("esm_end")),
  ...esm(0).slice(1),
  match("}", RAW_ESM),
  fallback({ token: RAW_ESM }),
]);
add("esm_end", [on(SPACE), on("\n", goto("block_start")), fallback(enter("esm_next"))], "esm_next");
add("esm_code_1", [...esm(1), match("}", RAW_ESM, leave()), fallback({ token: RAW_ESM })]);

// -------------------------------------------------------------------------
// JSX tags
// -------------------------------------------------------------------------

// the `\n` read in a tag, without a token
// the line ends and spaces the probe read past, without a token
add("tag_next", [on(["\n", ...SPACE]), fallback(leave())]);
blank_line_probe("tag_line", "tag_next", ["/", ">"]);
const TAG_SPACE = [on(SPACE), on("\n", enter("tag_line"))];
const P = TOKENS.punctuation;
// MDX stops at a character it does not expect, the tag ends there
const STOP = fallback(leave());

add("tag_open", [match("<", P, goto("tag_start"))]);
add("tag_start", [
  match("/", P, goto("tag_close")),
  match(">", P, leave()),
  match(ID_START, TOKENS.tag_name, goto("tag_name")),
  STOP,
]);
add("tag_close", [
  ...TAG_SPACE,
  match(">", P, leave()),
  match(ID_START, TOKENS.tag_name, goto("tag_name")),
  STOP,
]);
add("tag_name", [
  match(ID_CONTINUE, TOKENS.tag_name),
  match([".", ":"], P, goto("tag_name_part")),
  fallback(goto("tag_name_after")),
]);
add("tag_name_after", [
  ...TAG_SPACE,
  match([".", ":"], P, goto("tag_name_part")),
  fallback(goto("tag_attributes")),
]);
add("tag_name_part", [...TAG_SPACE, match(ID_START, TOKENS.tag_name, goto("tag_name")), STOP]);

add("tag_attributes", [
  ...TAG_SPACE,
  match("/", P, goto("tag_self_closing")),
  match(">", P, leave()),
  match("{", TOKENS.expression, goto("attribute_expression")),
  match(ID_START, TOKENS.attr_name, goto("attribute_name")),
  STOP,
]);
add("attribute_name", [
  match(ID_CONTINUE, TOKENS.attr_name),
  match(":", P, goto("attribute_local")),
  match("=", TOKENS.operator, goto("attribute_value")),
  fallback(goto("attribute_name_after")),
]);
add("attribute_name_after", [
  ...TAG_SPACE,
  match(":", P, goto("attribute_local")),
  match("=", TOKENS.operator, goto("attribute_value")),
  fallback(goto("tag_attributes")),
]);
add("attribute_local", [
  ...TAG_SPACE,
  match(ID_START, TOKENS.attr_name, goto("attribute_name")),
  STOP,
]);
add("attribute_value", [
  ...TAG_SPACE,
  match('"', TOKENS.string, goto("attribute_double")),
  match("'", TOKENS.string, goto("attribute_single")),
  match("{", TOKENS.expression, goto("attribute_expression")),
  STOP,
]);
for (const [kind, quote] of [
  ["double", '"'],
  ["single", "'"],
]) {
  add(`attribute_${kind}`, [
    match(quote, TOKENS.string, goto("tag_attributes")),
    on("\n", enter("tag_line")),
    fallback({ token: TOKENS.string }),
  ]);
}
add("attribute_expression", [
  ...expression(1),
  match("}", TOKENS.expression, goto("tag_attributes")),
  fallback({ token: raw_mdx_expression }),
]);
add("tag_self_closing", [...TAG_SPACE, match(">", P, leave()), STOP]);

// -------------------------------------------------------------------------
// `<` in text: a tag when a name, `/` or `>` follows, else text
// -------------------------------------------------------------------------

// the token text gets in each inline state of the markdown grammar
const TEXT_TOKENS: Record<string, string | undefined> = {
  inline_content: undefined,
  heading_body: TOKENS.heading,
  bold_star_body: TOKENS.bold,
  bold_under_body: TOKENS.bold,
  italic_star_body: TOKENS.italic,
  italic_under_body: TOKENS.italic,
  strike_body: TOKENS.strike,
  link_text: TOKENS.link_text,
};

// a code span can open with up to three backticks, a longer run is text
const CODE_SIZES = [1, 2, 3];
const TICK_RUNS = [1, 2, 3, 4, 5, 6, 7, 8].map((size) => "`".repeat(size));
const LONG_TICKS = TICK_RUNS.slice(3);

// where a paragraph ends, for a code span: a blank line or a block that
// interrupts it
const PARAGRAPH_ENDS = [
  "\n\n",
  ...["\r", " ", "\t", "  ", "   ", "    "].map((space) => `\n${space}\n`),
  ...["", " ", "  ", "   "].flatMap((space) => [`\n${space}\`\`\``, `\n${space}~~~`]),
  "\n>",
  "\n- ",
  "\n* ",
  "\n+ ",
  ...[1, 2, 3, 4, 5, 6].map((size) => `\n${"#".repeat(size)} `),
];

for (const size of CODE_SIZES) {
  const ticks = "`".repeat(size);
  const others = TICK_RUNS.filter((run) => run !== ticks);
  add(`code_${size}`, [match(ticks, TOKENS.code_open, goto(`code_${size}_body`))]);
  add(`code_${size}_body`, [
    match(others, TOKENS.code),
    match(ticks, TOKENS.code_close, leave()),
    fallback({ token: TOKENS.code }),
  ]);
}

const text_names = new Map<string | undefined, string>();
for (const token of new Set(Object.values(TEXT_TOKENS))) {
  const name = token ?? "text";
  text_names.set(token, name);
  add(
    `lt_${name}`,
    [on([...ID_START, "/", ">"], enter("tag_open")), fallback(enter(`lt_${name}_text`))],
    `lt_${name}_text`,
  );
  if (token === undefined) {
    add(`lt_${name}_text`, [on("<"), fallback(leave())]);
  } else {
    add(`lt_${name}_text`, [match("<", token, leave())]);
  }
  // a code span closes on a run of as many backticks, before the paragraph
  // ends, or the run is text
  const ends = token === TOKENS.heading ? ["\n"] : PARAGRAPH_ENDS;
  for (const size of CODE_SIZES) {
    const ticks = "`".repeat(size);
    const others = TICK_RUNS.filter((run) => run !== ticks);
    const literal = `code_${size}_${name}_text`;
    add(
      `code_${size}_${name}`,
      [on(others), on(ticks, enter(`code_${size}`)), on(ends, enter(literal))],
      literal,
    );
    add(
      literal,
      token === undefined ? [on(ticks), fallback(leave())] : [match(ticks, token, leave())],
    );
  }
  // after an escaped backtick the rest of its run is text, so every run that
  // opens a code span is a run a code span can close on
  add(`escaped_ticks_${name}`, [
    token === undefined ? on("`") : match("`", token),
    fallback(leave()),
  ]);
}

// -------------------------------------------------------------------------
// fenced code, closed by a fence after any indentation
// -------------------------------------------------------------------------

const FENCE_SIZES = [6, 5, 4, 3];
const FENCE_OPEN: GrammarRule[] = [];
for (const [kind, char] of [
  ["backtick", "`"],
  ["tilde", "~"],
]) {
  for (const size of FENCE_SIZES) {
    const name = (state: string) => `fence_${kind}_${size}_${state}`;
    if (char === "~") {
      FENCE_OPEN.push(match(char.repeat(size), TOKENS.code_fence, goto(name("info"))));
    } else {
      // a backtick in the info string makes the line a paragraph
      FENCE_OPEN.push(on(char.repeat(size), enter(name("open_probe"))));
      add(
        name("open_probe"),
        [on("`", goto("inline_content")), on("\n", goto(name("open")))],
        name("open"),
      );
      add(name("open"), [match(char.repeat(size), TOKENS.code_fence, goto(name("info")))]);
    }
    add(name("info"), [on("\n", goto(name("body"))), fallback({ token: TOKENS.code_language })]);
    add(name("body"), [
      match("\n", TOKENS.raw_code_block, goto(name("line"))),
      fallback({ token: TOKENS.raw_code_block }),
    ]);
    add(name("line"), [
      match([" ", "\t", ">"], TOKENS.raw_code_block),
      on(char.repeat(size), enter(name("probe"))),
      fallback(goto(name("body"))),
    ]);
    add(
      name("probe"),
      [on([char, ...SPACE]), on("\n", goto(`fence_${kind}_close`)), fallback(goto(name("body")))],
      `fence_${kind}_close`,
    );
  }
  add(`fence_${kind}_close`, [
    match([char, ...SPACE], TOKENS.code_fence),
    fallback(goto("block_start")),
  ]);
}

// -------------------------------------------------------------------------
// front matter: `---` lines at the start, when the second one is there
// -------------------------------------------------------------------------

const FRONT_MATTER_FENCE = on(["---\n", "---\r\n"], enter("front_matter_probe"));
add(
  "front_matter_probe",
  [on("---", goto("front_matter_probe_end")), fallback(goto("front_matter_probe_line"))],
  "line_start",
);
add("front_matter_probe_line", [on("\n---", goto("front_matter_probe_end"))], "line_start");
add(
  "front_matter_probe_end",
  [on(SPACE), on("\n", goto("front_matter_open")), fallback(goto("front_matter_probe_line"))],
  "front_matter_open",
);
add("front_matter_open", [match("---", TOKENS.front_matter_marker, goto("front_matter_head"))]);
add("front_matter_head", [
  match(SPACE, TOKENS.front_matter_marker),
  fallback(goto("front_matter_body")),
]);
add("front_matter_body", [
  match("\n---", TOKENS.front_matter_marker, goto("front_matter_close")),
  fallback({ token: TOKENS.raw_front_matter }),
]);
add("front_matter_close", [
  match(SPACE, TOKENS.front_matter_marker),
  fallback(goto("block_start")),
]);

// -------------------------------------------------------------------------
// the markdown states, changed where MDX reads differently
// -------------------------------------------------------------------------

const markdown_states = markdown.states as Record<string, GrammarState>;
const DROPPED = new Set([
  "autolink_body",
  "indented_code",
  "code_body",
  "main",
  "front_matter_body",
]);

for (const [state_name, state] of Object.entries(markdown_states)) {
  if (state_name === "main") {
    // ESM is read at the start of a line, before markdown
    add("line_start", [
      match(["import ", "export "], RAW_ESM, goto("esm")),
      fallback(goto("block_start")),
    ]);
    // a blank line ends the paragraph, ESM may start after it
    add("para_line", [
      on(["\n\n", "\n\r\n"], goto("line_start")),
      on("\n"),
      fallback(goto("block_start")),
    ]);
  }
  if (DROPPED.has(state_name) || state_name.startsWith("fence_")) continue;
  const rules: GrammarRule[] = [];
  if (state.rules?.some((rule) => rule.state === "code_body")) {
    const text = text_names.get(TEXT_TOKENS[state_name]);
    rules.push(match("\\`", TOKENS.escape, enter(`escaped_ticks_${text}`)));
  }
  for (const rule of state.rules ?? []) {
    if (rule.state === "indented_code") continue;
    if (rule.state === "autolink_body") {
      const text = text_names.get(TEXT_TOKENS[state_name]);
      if (!(state_name in TEXT_TOKENS) || text === undefined) {
        throw new Error(`mdx: no text token for markdown state ${state_name}`);
      }
      rules.push(EXPRESSION, on("<", enter(`lt_${text}`)));
      continue;
    }
    if (rule.state === "code_body") {
      const text = text_names.get(TEXT_TOKENS[state_name]);
      const token = TEXT_TOKENS[state_name];
      rules.push(
        token === undefined ? on(LONG_TICKS) : match(LONG_TICKS, token),
        ...CODE_SIZES.map((size) => on("`".repeat(size), enter(`code_${size}_${text}`))),
      );
      continue;
    }
    if (state_name === "list_body_probe" && rule.any && rule.state === "inline_content") {
      // a list item holds blocks from its first line, as a fence or a quote
      rules.push(fallback(goto("block_start")));
      continue;
    }
    if (rule.match_within && state_name === "link_destination") {
      // a title starts after a space, `(a'b)` is a destination
      for (const space of [" ", "\t", "\n"]) {
        const start = space + rule.match_within.start;
        rules.push({ ...rule, match_within: { ...rule.match_within, start } });
      }
      continue;
    }
    if (rule.state?.startsWith("fence_")) {
      if (rule.state.endsWith("tilde")) rules.push(...FENCE_OPEN);
      continue;
    }
    if (rule.state === "block_start" && rule.exit) {
      // a paragraph line goes on to the next line, where ESM cannot start
      const target = state_name === "inline_content" ? "para_line" : "line_start";
      rules.push({ ...rule, state: target });
      continue;
    }
    if (state_name === "block_start" && Array.isArray(rule.match) && rule.match.includes("\n")) {
      // the line end of a block that is not a paragraph, ESM may start after it
      rules.push(match(["\nimport ", "\nexport "], RAW_ESM, goto("esm")));
    }
    rules.push(rule);
  }
  states[state_name] = { ...state, rules };
}

for (const state of Object.keys(TEXT_TOKENS)) {
  if (!(state in states)) throw new Error(`mdx: markdown has no state ${state}`);
}

// main first, it is the entry state
export default define_grammar({
  name: "mdx",
  states: { main: { rules: [FRONT_MATTER_FENCE, fallback(goto("line_start"))] }, ...states },
});
