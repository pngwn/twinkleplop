// mdsvex grammar, penguin flavoured markdown as mdsvex@next reads it
// markdown blocks and inlines with svelte tags, blocks and expressions anywhere
//
// inline styles compose as in the markdown grammar and tags reuse the svelte grammar states
// a rejected probe ends in a literal state that cannot see its parent
// so paragraphs and headings each get a copy of the probe states
//
// known limitations
//   link text, subscript and superscript stop at a line end
//   a link title ends before a blank line, and outside a quote before a quote marker line
//   a title in emphasis, or in a paragraph that starts after a thematic break, directive or
//   table probe, cannot tell a quoted paragraph from a new quote, so it goes on past a quote marker
//   the paragraph lines after such a paragraph read as in a quote until an empty line
//   a line that starts another block does not end a link title
//   a link inside emphasis in a heading or a table row has a title that may run onto the next line
//   a link title in a table row ends at the row's end, a `|` inside it does not end the cell
//   emphasis over a line end stops at a block quote marker and at an indented block start
//   a delimiter opens after anything that is not an ascii letter or digit
//   a delimiter other than `:` rejected inside emphasis, link text or a label has no token
//   subscript and superscript read as italic
//   a table needs a leading `|`, its header row and merge markers are not told apart
//   text after the label or arguments of a block directive does not make it a paragraph
//   reference links are not checked against definitions
//   `pre` and `textarea` content is read as markdown
//   a fence in a block quote keeps the `>` markers in its code
//   an unclosed `{` or tag runs on where pfm makes it text

import {
  ALNUM,
  DIGIT,
  LETTER,
  enter,
  fallback,
  goto,
  keyword,
  leave,
  match,
  on,
  within,
} from "@twinkleplop/core";
import type { GrammarRule, GrammarState } from "@twinkleplop/core";
import * as TOKENS from "@twinkleplop/core/tokens";
import { define_grammar } from "@twinkleplop/core/compile";
import { raw_grammar as markdown } from "@twinkleplop/markdown";
import { raw_grammar as svelte } from "@twinkleplop/svelte";

const SVELTE_STATES = [
  "brace_start",
  "block_keyword",
  "at_directive_keyword",
  "lt_tag",
  "tag_start",
  "tag_svelte_ns",
  "tag_open",
  "tag_attrs",
  "close_tag",
  "script_attrs",
  "script_content",
  "script_close_probe",
  "script_close_fail",
  "script_close_emit",
  "script_close_name",
  "script_close_gt",
  "style_attrs",
  "style_content",
  "style_close_probe",
  "style_close_fail",
  "style_close_emit",
  "style_close_name",
  "style_close_gt",
  "attr_string_double",
  "attr_string_single",
  "expression_body",
  "expression_body_value",
  "expression_body_word",
  "expression_body_sign",
  "expression_brace",
  "expression_brace_value",
  "expression_brace_word",
  "expression_brace_sign",
  "expression_regex",
  "expression_regex_class",
  "expression_regex_escape",
  "expression_template",
  "expression_template_dollar",
  "expression_template_escape",
];

function borrow(
  from: { states: object },
  pkg: string,
  names: readonly string[],
): Record<string, GrammarState> {
  const states: Record<string, GrammarState> = {};
  for (const name of names) {
    const state = (from.states as Record<string, GrammarState>)[name];
    if (state === undefined) throw new Error(`${pkg} has no state ${name}`);
    states[name] = state;
  }
  return states;
}

const svelte_states = borrow(svelte, "@twinkleplop/svelte", SVELTE_STATES);

// link titles, so markdown and mdsvex end them the same way
const MARKDOWN_STATES = [
  "title_double",
  "title_single",
  "title_double_line",
  "title_single_line",
  "title_escape",
  "title_next_line",
  "title_next_line_1",
  "title_next_line_2",
  "title_next_line_3",
  "title_next_line_4",
  "title_end",
  "title_eof_end",
  "title_break",
  "title_break_cr",
  "title_line_start",
  "title_double_q",
  "title_single_q",
  "title_next_quoted_line",
  "title_break_q",
  "title_break_cr_q",
  "title_line_start_q",
];

const link_title_states = borrow(markdown, "@twinkleplop/markdown", MARKDOWN_STATES);

const WS = [" ", "\t"];
const WS_EOL = [" ", "\t", "\n", "\r"];
const NAME_CHARS = [ALNUM, "_", "-"];

const WORD_CHARS = [..."abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"];

// the tokenizer cannot look behind, so a word run gets a state where a delimiter is text
const before_word = (delimiter: string) => WORD_CHARS.map((char) => delimiter + char);

function word_state(
  back: string,
  token: string | undefined,
  delimiters: string[],
  own?: string,
): GrammarState {
  if (token === undefined) {
    return { rules: [on(ALNUM), on(delimiters), fallback(goto(back))] };
  }
  const rules = [match(ALNUM, token), match(delimiters, token)];
  if (own !== undefined) rules.push(match(before_word(own), token));
  return { rules: [...rules, fallback(goto(back))] };
}

const ESCAPE_RULE = match(
  [..."!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~"].map((char) => `\\${char}`),
  TOKENS.escape,
);

const HARD_BREAK = match("\\\n", TOKENS.hard_break, goto("block_start"));
// a nested body pops without consuming so the line state emits the break
const HARD_BREAK_UNWIND = on("\\\n", leave());

// emphasis runs over a line end until a blank line or a line that starts another block
// a quote marker ends it too, a body cannot tell a quoted paragraph from a new quote
const PARAGRAPH_ENDS = [
  "\n\n",
  "\n\r",
  "\n#",
  "\n>",
  "\n```",
  "\n- ",
  "\n* ",
  "\n+ ",
  "\n::",
  "\n|",
  "\n---",
  "\n***",
  "\n___",
  "\n{#",
  "\n{:",
  "\n{/",
];

const EOL = ["\n", "\r"];

// a link title in a paragraph runs over a line break until a blank line, one
// in a heading ends at the line break. the title states come from markdown:
// "" ends before a line that starts a block quote, "_q" goes on past the
// `>` markers of its next line, as in a block quote
const titles = (suffix: "" | "_line" | "_q") => [
  match('"', TOKENS.url_title, enter(`title_double${suffix}`)),
  match("'", TOKENS.url_title, enter(`title_single${suffix}`)),
];

const TITLE_SUFFIX = { "": "_q", o_: "", h_: "_line" } as const;

// the states of an inline link, named with `prefix`: "o_" in a paragraph
// known to be outside a block quote, "" in any other paragraph or inside
// emphasis, "h_" in a heading or a table row, both one line.
//
// only a paragraph that starts on a line with no `>`, and does not go on a
// quoted paragraph, is known to be outside a block quote (see block_states).
// a body is shared by every paragraph, so a title in one goes on past a `>`
// line, which is right in a block quote and reads the `>` line as part of
// the title outside one
function link_states(prefix: "" | "o_" | "h_"): Record<string, GrammarState> {
  const name = (state: string) => `${prefix}${state}`;
  return {
    [name("bracket_open")]: {
      rules: [match("[", TOKENS.link_text_open, goto(name("link_text")))],
    },
    [name("link_text")]: {
      rules: [
        match("]", TOKENS.link_text_close, goto(name("link_after_close"))),
        ...body_rules(TOKENS.link_text, { links: false, word: name("link_word"), colon: "l_" }),
      ],
    },
    [name("link_word")]: word_state(name("link_text"), TOKENS.link_text, ["_", "*"]),
    [name("link_after_close")]: {
      rules: [
        match("(", TOKENS.url_link, goto(name("link_destination"))),
        match("[", TOKENS.url_link, goto("link_reference_label")),
        fallback(leave()),
      ],
    },
    [name("link_destination")]: {
      rules: [
        match(")", TOKENS.url_link, leave()),
        on(EOL, leave()),
        ESCAPE_RULE,
        EXPRESSION,
        ...titles(TITLE_SUFFIX[prefix]),
        fallback({ token: TOKENS.url }),
      ],
    },
  };
}

const COMMENT = within("<!--", "-->", TOKENS.comment);
const CLOSE_TAG = match("</", TOKENS.punctuation, enter("close_tag"));
const EXPRESSION = match("{", TOKENS.expression, enter("brace_start"));

const lookahead_openers = (context: string): GrammarRule[] => [
  match("$`", TOKENS.code_open, enter("math_body")),
  on("``", enter(`${context}code_probe_2`)),
  on("`", enter(`${context}code_probe_1`)),
  on("~~", enter(`${context}strike_probe`)),
];

const image = (prefix: "" | "h_") =>
  match("![", TOKENS.link_text_open, enter(`${prefix}link_text`));
const IMAGE = image("");
const FOOTNOTE_REFERENCE = match("[^", TOKENS.link_text_open, enter("footnote_label"));

const INTRAWORD = [
  match("|_", TOKENS.italic_open, enter("under_body")),
  match("|*", TOKENS.bold_open, enter("star_body")),
  match("|~~", TOKENS.strike_open, enter("strike_body")),
];

function line_openers(context: string, word: string): GrammarRule[] {
  return [
    on(ALNUM, goto(word)),
    COMMENT,
    CLOSE_TAG,
    on("<", enter(`${context}lt_probe`)),
    EXPRESSION,
    ...lookahead_openers(context),
    image(context === "h_" ? "h_" : ""),
    FOOTNOTE_REFERENCE,
    on("[", enter(`${context}bracket_probe`)),
    on("&", enter(`${context}amp_probe`)),
    on(":", enter(`${context}colon_probe`)),
    on("_", enter(`${context}under_probe`)),
    on("*", enter(`${context}star_probe`)),
    on("~", enter(`${context}sub_probe`)),
    on("^", enter(`${context}sup_probe`)),
  ];
}

// a tokenless literal skips the whole run of its character
function literal(char: string, token: string | undefined): GrammarState {
  if (token !== undefined) return { rules: [match(char, token, leave())] };
  return { rules: [on(char), fallback(leave())] };
}

// `:name[` is an inline directive, a styled body gets its own copy so a text `:` keeps the style
function colon_states(context: string, token: string | undefined): Record<string, GrammarState> {
  const name = (state: string) => `${context}${state}`;
  return {
    [name("colon_probe")]: {
      mode: "probe",
      fallback: name("colon_literal"),
      rules: [on(LETTER, enter(name("colon_name"))), fallback(enter(name("colon_literal")))],
    },
    [name("colon_name")]: {
      mode: "probe",
      fallback: name("colon_literal"),
      rules: [
        on(NAME_CHARS),
        on("[", enter(name("colon_label"))),
        fallback(enter(name("colon_literal"))),
      ],
    },
    [name("colon_label")]: {
      mode: "probe",
      fallback: name("colon_literal"),
      rules: [on("]", enter("directive_inline")), on("\n", enter(name("colon_literal")))],
    },
    [name("colon_literal")]: literal(":", token),
  };
}

function bracket_probe(literal: string, open: string): GrammarState {
  return {
    mode: "probe",
    fallback: literal,
    rules: [on(["\\]", "\\["]), on(["](", "]["], enter(open)), on(["]", "\n"], enter(literal))],
  };
}

function line_states(context: string, token: string | undefined): Record<string, GrammarState> {
  const states: Record<string, GrammarState> = {};
  const name = (state: string) => `${context}${state}`;
  // a heading is one line
  const line_ends = token === undefined ? PARAGRAPH_ENDS : ["\n"];

  for (const [kind, char] of [
    ["under", "_"],
    ["star", "*"],
  ]) {
    states[name(`${kind}_probe`)] = {
      mode: "probe",
      fallback: name(`${kind}_literal`),
      rules: [on(WS_EOL, enter(name(`${kind}_literal`))), fallback(enter(name(`${kind}_scan`)))],
    };
    states[name(`${kind}_scan`)] = {
      mode: "probe",
      fallback: name(`${kind}_literal`),
      rules: [
        on(line_ends, enter(name(`${kind}_literal`))),
        on([` ${char}`, `\t${char}`, ...(token === undefined ? [`\n${char}`] : [])]),
        { ...on(char, enter(`${kind}_open`)), boundary: true },
        // the boundary check counts `_` as a word character
        ...(kind === "star" ? [on("*_", enter("star_open"))] : []),
      ],
    };
    states[name(`${kind}_literal`)] = literal(char, token);
  }

  for (const [kind, char] of [
    ["sub", "~"],
    ["sup", "^"],
  ]) {
    states[name(`${kind}_probe`)] = {
      mode: "probe",
      fallback: name(`${kind}_literal`),
      rules: [
        on([char, ...WS_EOL], enter(name(`${kind}_literal`))),
        fallback(enter(name(`${kind}_scan`))),
      ],
    };
    states[name(`${kind}_scan`)] = {
      mode: "probe",
      fallback: name(`${kind}_literal`),
      rules: [on(char, enter(`${kind}_open`)), on(WS_EOL, enter(name(`${kind}_literal`)))],
    };
    states[name(`${kind}_literal`)] = literal(char, token);
  }

  // a code span may run over lines in a paragraph, a longer run of backticks does not close it
  const paragraph_end = token === undefined ? "\n\n" : "\n";
  for (const count of [1, 2]) {
    const ticks = "`".repeat(count);
    states[name(`code_probe_${count}`)] = {
      mode: "probe",
      fallback: name(`code_literal_${count}`),
      rules: [
        on(LONGER_TICKS[count]),
        on(ticks, enter(`code_open_${count}`)),
        on(paragraph_end, enter(name(`code_literal_${count}`))),
      ],
    };
    states[name(`code_literal_${count}`)] = literal(ticks, token);
  }

  states[name("strike_probe")] = {
    mode: "probe",
    fallback: name("strike_literal"),
    rules: [
      on(["~", ...WS_EOL], enter(name("strike_literal"))),
      fallback(enter(name("strike_scan"))),
    ],
  };
  states[name("strike_scan")] = {
    mode: "probe",
    fallback: name("strike_literal"),
    rules: [on("~~", enter("strike_open")), on(line_ends, enter(name("strike_literal")))],
  };
  states[name("strike_literal")] = literal("~~", token);

  states[name("bracket_probe")] = bracket_probe(
    name("bracket_literal"),
    token === undefined ? "bracket_open" : "h_bracket_open",
  );
  states[name("bracket_literal")] = literal("[", token);

  states[name("amp_probe")] = {
    mode: "probe",
    fallback: name("amp_literal"),
    rules: [on(";", enter("entity_open")), on([ALNUM, "#"]), fallback(enter(name("amp_literal")))],
  };
  states[name("amp_literal")] = literal("&", token);

  Object.assign(states, colon_states(context, token));

  states[name("lt_probe")] = {
    mode: "probe",
    fallback: name("lt_literal"),
    rules: [
      // `<svelte:head>` has the shape of an autolink
      on("svelte:", enter("lt_tag")),
      on(LETTER, enter(name("lt_name"))),
      fallback(enter(name("lt_literal"))),
    ],
  };
  states[name("lt_name")] = {
    mode: "probe",
    fallback: "lt_tag",
    rules: [on([ALNUM, "+", ".", "-"]), on(":", enter("lt_autolink")), fallback(enter("lt_tag"))],
  };
  states[name("lt_literal")] = literal("<", token);

  return states;
}

// a delimiter inside its own body opens a nested one only when two closers follow,
// one for each body, otherwise the outer body would never close
function nested_states(kind: string, char: string, token: string): Record<string, GrammarState> {
  const scan = (found: string): GrammarState => ({
    mode: "probe",
    fallback: `${kind}_nested_literal`,
    rules: [
      on(PARAGRAPH_ENDS, enter(`${kind}_nested_literal`)),
      on([` ${char}`, `\t${char}`, `\n${char}`]),
      { ...on(char, enter(found)), boundary: true },
      // the boundary check counts `_` as a word character, two of them close both bodies
      ...(kind === "star" ? [on("*_", enter(found))] : [on("__", enter(`${kind}_open`))]),
    ],
  });
  return {
    [`${kind}_nested`]: scan(`${kind}_nested_second`),
    [`${kind}_nested_second`]: scan(`${kind}_open`),
    [`${kind}_nested_literal`]: { rules: [match(char, token, leave())] },
  };
}

interface BodyOptions {
  own?: "_" | "*" | "~~";
  links?: boolean;
  images?: boolean;
  word: string;
  colon: string;
  multiline?: boolean;
}

// bodies borrow the paragraph probes, so a delimiter they reject has no token there
function body_rules(token: string, options: BodyOptions): GrammarRule[] {
  const rules: GrammarRule[] = [
    on(ALNUM, goto(options.word)),
    ...(options.multiline
      ? [
          on([...PARAGRAPH_ENDS, "\\\n\n"], leave()),
          match("\\\n", TOKENS.hard_break),
          // the line end is a token so style composition does not reset at it
          match("\n", token),
        ]
      : [on("\n", leave()), HARD_BREAK_UNWIND]),
    ESCAPE_RULE,
    COMMENT,
    CLOSE_TAG,
    on("<", enter("p_lt_probe")),
    EXPRESSION,
    ...lookahead_openers("p_").filter((rule) => options.own !== "~~" || rule.match !== "~~"),
  ];
  if (options.images !== false) rules.push(IMAGE);
  if (options.links !== false) {
    rules.push(FOOTNOTE_REFERENCE, on("[", enter("p_bracket_probe")));
  }
  rules.push(on("&", enter("p_amp_probe")), on(":", enter(`${options.colon}colon_probe`)));
  if (options.own !== "_") {
    rules.push(on("_", enter("p_under_probe")));
  }
  if (options.own !== "*") {
    rules.push(on("*", enter("p_star_probe")));
  }
  rules.push(on("~", enter("p_sub_probe")), on("^", enter("p_sup_probe")), fallback({ token }));
  return rules;
}

// a fence closes on at least as many backticks, so each length gets its own body
function fence_states(count: number): Record<string, GrammarState> {
  return {
    [`fence_info_${count}`]: {
      rules: [on("\n", goto(`fence_body_${count}`)), fallback({ token: TOKENS.code_language })],
    },
    [`fence_body_${count}`]: {
      rules: [
        match("\n", TOKENS.raw_code_block, goto(`fence_line_${count}`)),
        fallback({ token: TOKENS.raw_code_block }),
      ],
    },
    [`fence_line_${count}`]: {
      rules: [
        match([" ", "\t", ">"], TOKENS.raw_code_block),
        on("`".repeat(count), enter(`fence_probe_${count}`)),
        fallback(goto(`fence_body_${count}`)),
      ],
    },
    [`fence_probe_${count}`]: {
      mode: "probe",
      fallback: "fence_close",
      rules: [
        on(["`", " ", "\t", "\r"]),
        on("\n", goto("fence_close")),
        fallback(goto(`fence_body_${count}`)),
      ],
    },
  };
}

function code_states(count: number): Record<string, GrammarState> {
  const ticks = "`".repeat(count);
  return {
    [`code_open_${count}`]: {
      rules: [match(ticks, TOKENS.code_open, goto(`code_start_${count}`))],
    },
    [`code_start_${count}`]: {
      rules: [
        match("#!", TOKENS.code_language, goto(`code_language_${count}`)),
        fallback(goto(`code_body_${count}`)),
      ],
    },
    [`code_language_${count}`]: {
      rules: [
        match([ALNUM, "-", "_", "+", "#", "."], TOKENS.code_language),
        fallback(goto(`code_body_${count}`)),
      ],
    },
    [`code_body_${count}`]: {
      rules: [
        match(LONGER_TICKS[count], TOKENS.code),
        match(ticks, TOKENS.code_close, leave()),
        fallback({ token: TOKENS.code }),
      ],
    },
  };
}

const FENCE_COUNTS = [6, 5, 4, 3];
const LONGER_TICKS: Record<number, string[]> = { 1: ["```", "``"], 2: ["```"] };
const COLONS = [8, 7, 6, 5, 4, 3, 2].map((count) => ":".repeat(count));
const HASHES = [6, 5, 4, 3, 2, 1].map((count) => "#".repeat(count));

// a line break and a blank line after it
const BLANK_LINE = ["\n\n", "\n\r", "\r\n\n", "\r\n\r", "\r\r"];

// the start of a line and the block markers that lead to a paragraph, with
// `quoted` their copies after a block quote marker (q_block_start). a
// paragraph from block_start is known to be outside a block quote
// (o_inline_content), one from q_block_start may be in one (inline_content).
//
// a paragraph that may be in a block quote reads its line break in
// q_block_start, so its next line, without a `>` too, goes on in the quote
// as a lazy continuation line until a blank line
function block_states(quoted: boolean): Record<string, GrammarState> {
  const q = quoted ? "q_" : "";
  const start = `${q}block_start`;
  const paragraph = quoted ? "inline_content" : "o_inline_content";
  return {
    // a quote or list marker stays here so the rest of the line may start any block
    [start]: {
      rules: [
        ...(quoted ? [on(BLANK_LINE, goto("block_start")), on(EOL)] : [on(EOL)]),
        ...FENCE_COUNTS.map((count) =>
          match("`".repeat(count), TOKENS.code_fence, goto(`fence_info_${count}`)),
        ),
        match(
          HASHES.flatMap((hashes) => [`${hashes} `, `${hashes}\t`]),
          TOKENS.heading_marker,
          goto("heading_body"),
        ),
        match(
          HASHES.map((hashes) => `${hashes}\n`),
          TOKENS.heading_marker,
        ),
        on(["---", "***", "___"], enter("thematic_break_probe")),
        match(">", TOKENS.blockquote_marker, quoted ? {} : goto("q_block_start")),
        match(["- ", "* ", "+ "], TOKENS.list_marker, goto(`${q}list_item_start`)),
        on(DIGIT, enter(`${q}ordered_probe`)),
        on(COLONS, enter("directive_line_probe")),
        on("|", enter("table_probe")),
        on("[", enter(`${q}definition_probe`)),
        on(WS),
        fallback(goto(paragraph)),
      ],
    },

    [`${q}ordered_probe`]: {
      mode: "probe",
      fallback: paragraph,
      rules: [
        on(DIGIT),
        on([". ", ") ", ".\t", ")\t"], goto(`${q}ordered_marker`)),
        fallback(goto(paragraph)),
      ],
    },

    [`${q}ordered_marker`]: {
      rules: [
        match(DIGIT, TOKENS.list_marker),
        match([". ", ") ", ".\t", ")\t"], TOKENS.list_marker, goto(`${q}list_item_start`)),
      ],
    },

    // the rest of a task line never opens a block
    [`${q}list_item_start`]: {
      rules: [
        match(
          ["[ ] ", "[x] ", "[X] ", "[ ]\t", "[x]\t", "[X]\t"],
          TOKENS.task_marker,
          goto(paragraph),
        ),
        fallback(goto(start)),
      ],
    },

    [`${q}definition_probe`]: {
      mode: "probe",
      fallback: paragraph,
      rules: [
        on(["\\]", "\\["]),
        on("]:", goto(`${q}definition_open`)),
        on(["]", "\n"], goto(paragraph)),
      ],
    },

    [`${q}definition_open`]: {
      rules: [
        match("[^", TOKENS.link_text_open, goto(`${q}footnote_definition_label`)),
        match("[", TOKENS.link_text_open, goto(`${q}link_definition_label`)),
      ],
    },

    [`${q}footnote_definition_label`]: {
      rules: [
        match("]", TOKENS.link_text_close, goto(`${q}footnote_definition_colon`)),
        fallback({ token: TOKENS.link_text }),
      ],
    },

    [`${q}footnote_definition_colon`]: {
      rules: [match(":", TOKENS.punctuation, goto(start)), fallback(goto(start))],
    },

    [`${q}link_definition_label`]: {
      rules: [
        match("]", TOKENS.link_text_close, goto(`${q}link_definition_colon`)),
        ESCAPE_RULE,
        fallback({ token: TOKENS.link_text }),
      ],
    },

    [`${q}link_definition_colon`]: {
      rules: [
        match(":", TOKENS.punctuation, goto(`${q}link_definition_destination`)),
        fallback(goto(paragraph)),
      ],
    },

    [`${q}link_definition_destination`]: {
      rules: [
        on(EOL, goto("block_start")),
        on(WS),
        ESCAPE_RULE,
        EXPRESSION,
        ...titles(quoted ? "_q" : ""),
        fallback({ token: TOKENS.url }),
      ],
    },
  };
}

export default define_grammar({
  name: "mdsvex",
  states: {
    main: {
      rules: [
        match("---\n---\n", TOKENS.front_matter_marker, goto("top")),
        match("---\n", TOKENS.front_matter_marker, goto("front_matter_body")),
        fallback(goto("top")),
      ],
    },

    front_matter_body: {
      rules: [
        match("\n---\n", TOKENS.front_matter_marker, goto("top")),
        match("\n---", TOKENS.front_matter_marker, goto("top")),
        fallback({ token: TOKENS.raw_front_matter }),
      ],
    },

    top: {
      rules: [
        on(["\n", "\r"]),
        keyword(["import"], goto("import_statement"), TOKENS.raw_script),
        fallback(goto("block_start")),
      ],
    },

    import_statement: {
      rules: [
        match('"', TOKENS.raw_script, goto("import_string_double")),
        match("'", TOKENS.raw_script, goto("import_string_single")),
        on("\n\n", goto("top")),
        fallback({ token: TOKENS.raw_script }),
      ],
    },

    import_string_double: {
      rules: [
        match('"', TOKENS.raw_script, goto("import_tail")),
        on("\n", goto("import_tail")),
        fallback({ token: TOKENS.raw_script }),
      ],
    },

    import_string_single: {
      rules: [
        match("'", TOKENS.raw_script, goto("import_tail")),
        on("\n", goto("import_tail")),
        fallback({ token: TOKENS.raw_script }),
      ],
    },

    import_tail: {
      rules: [
        match(";", TOKENS.raw_script),
        match("\n", TOKENS.raw_script, goto("top")),
        fallback(goto("block_start")),
      ],
    },

    ...block_states(false),
    ...block_states(true),

    heading_body: {
      rules: [
        on("\n", goto("block_start")),
        HARD_BREAK,
        ESCAPE_RULE,
        ...INTRAWORD,
        ...line_openers("h_", "heading_word"),
        fallback({ token: TOKENS.heading }),
      ],
    },

    // a paragraph that may be in a block quote. its next line starts in
    // q_block_start, so a lazy continuation line stays in the quote
    inline_content: {
      rules: [
        on("\n", goto("q_block_start")),
        match("\\\n", TOKENS.hard_break, goto("q_block_start")),
        ESCAPE_RULE,
        ...INTRAWORD,
        ...line_openers("p_", "inline_word"),
        fallback({}),
      ],
    },

    // a paragraph outside a block quote, see link_states
    o_inline_content: {
      rules: [
        on("\n", goto("block_start")),
        HARD_BREAK,
        ESCAPE_RULE,
        ...INTRAWORD,
        match("![", TOKENS.link_text_open, enter("o_link_text")),
        on("[", enter("o_bracket_probe")),
        ...line_openers("p_", "o_inline_word"),
        fallback({}),
      ],
    },
    o_bracket_probe: bracket_probe("p_bracket_literal", "o_bracket_open"),

    inline_word: word_state("inline_content", undefined, ["_", "*"]),
    o_inline_word: word_state("o_inline_content", undefined, ["_", "*"]),
    heading_word: word_state("heading_body", TOKENS.heading, ["_", "*"]),
    table_word: word_state("table_row", undefined, ["_", "*"]),
    under_word: word_state("under_body", TOKENS.italic, ["*"], "_"),
    star_word: word_state("star_body", TOKENS.bold, ["_"], "*"),
    strike_word: word_state("strike_body", TOKENS.strike, ["_", "*"]),
    label_word: word_state("directive_label", TOKENS.link_text, ["_", "*"]),

    ...line_states("p_", undefined),
    ...colon_states("i_", TOKENS.italic),
    ...colon_states("b_", TOKENS.bold),
    ...colon_states("s_", TOKENS.strike),
    ...colon_states("l_", TOKENS.link_text),
    ...line_states("h_", TOKENS.heading),

    // `***strong***` starts like a thematic break
    thematic_break_probe: {
      mode: "probe",
      fallback: "thematic_break_tail",
      rules: [
        on(["-", "*", "_", " ", "\t", "\r"]),
        on("\n", goto("thematic_break_tail")),
        fallback(goto("inline_content")),
      ],
    },

    thematic_break_tail: {
      rules: [
        match("\n", TOKENS.hr, goto("block_start")),
        match(["-", "*", "_", " ", "\t"], TOKENS.hr),
        fallback(goto("inline_content")),
      ],
    },

    table_probe: {
      mode: "probe",
      fallback: "table_delimiter",
      rules: [
        on(["-", ":", "|", " ", "\t", "\r"]),
        on("\n", goto("table_delimiter")),
        fallback(goto("table_row")),
      ],
    },

    table_delimiter: {
      rules: [
        on("\n", goto("block_start")),
        match(["-", ":", "|"], TOKENS.punctuation),
        on([" ", "\t", "\r"]),
        fallback(goto("inline_content")),
      ],
    },

    table_row: {
      rules: [
        on("\n", goto("block_start")),
        HARD_BREAK,
        ESCAPE_RULE,
        match("|", TOKENS.punctuation),
        // a row is one line, so its links are the heading ones
        image("h_"),
        on("[", enter("t_bracket_probe")),
        ...line_openers("p_", "table_word"),
        fallback({}),
      ],
    },
    t_bracket_probe: bracket_probe("p_bracket_literal", "h_bracket_open"),

    under_open: {
      rules: [match("_", TOKENS.italic_open, goto("under_body"))],
    },

    under_body: {
      rules: [
        match("_|", TOKENS.italic_close, leave()),
        on([...before_word("_"), ...before_word("__")], enter("under_nested")),
        match("_", TOKENS.italic_close, leave()),
        ...body_rules(TOKENS.italic, {
          own: "_",
          word: "under_word",
          colon: "i_",
          multiline: true,
        }),
      ],
    },

    ...nested_states("under", "_", TOKENS.italic),

    star_open: {
      rules: [match("*", TOKENS.bold_open, goto("star_body"))],
    },

    star_body: {
      rules: [
        match("*|", TOKENS.bold_close, leave()),
        on("*_", enter("star_before_under")),
        on([...before_word("*"), ...before_word("**")], enter("star_nested")),
        match("*", TOKENS.bold_close, leave()),
        ...body_rules(TOKENS.bold, { own: "*", word: "star_word", colon: "b_", multiline: true }),
      ],
    },

    ...nested_states("star", "*", TOKENS.bold),

    star_before_under: {
      mode: "probe",
      fallback: "star_close",
      rules: [fallback(goto("star_close"))],
    },

    star_close: {
      rules: [match("*", TOKENS.bold_close, leave())],
    },

    strike_open: {
      rules: [match("~~", TOKENS.strike_open, goto("strike_body"))],
    },

    strike_body: {
      rules: [
        match(["~~|", "~~"], TOKENS.strike_close, leave()),
        ...body_rules(TOKENS.strike, {
          own: "~~",
          word: "strike_word",
          colon: "s_",
          multiline: true,
        }),
      ],
    },

    sub_open: {
      rules: [match("~", TOKENS.italic_open, goto("sub_body"))],
    },

    sub_body: {
      rules: [
        match("~", TOKENS.italic_close, leave()),
        on("\n", leave()),
        ESCAPE_RULE,
        fallback({ token: TOKENS.italic }),
      ],
    },

    sup_open: {
      rules: [match("^", TOKENS.italic_open, goto("sup_body"))],
    },

    sup_body: {
      rules: [
        match("^", TOKENS.italic_close, leave()),
        on("\n", leave()),
        ESCAPE_RULE,
        fallback({ token: TOKENS.italic }),
      ],
    },

    ...code_states(1),
    ...code_states(2),

    math_body: {
      rules: [
        match(["`$", "`"], TOKENS.code_close, leave()),
        on("\n", leave()),
        fallback({ token: TOKENS.code }),
      ],
    },

    ...link_states(""),
    ...link_states("o_"),
    ...link_states("h_"),
    ...link_title_states,

    link_reference_label: {
      rules: [
        match("]", TOKENS.url_link, leave()),
        on("\n", leave()),
        fallback({ token: TOKENS.property }),
      ],
    },

    footnote_label: {
      rules: [
        match("]", TOKENS.link_text_close, leave()),
        on("\n", leave()),
        fallback({ token: TOKENS.link_text }),
      ],
    },

    lt_autolink: {
      rules: [match("<", TOKENS.autolink_open, goto("autolink_body"))],
    },

    autolink_body: {
      rules: [
        match(">", TOKENS.autolink_close, leave()),
        on("\n", leave()),
        fallback({ token: TOKENS.autolink }),
      ],
    },

    entity_open: {
      rules: [match("&", TOKENS.entity, goto("entity_body"))],
    },

    entity_body: {
      rules: [match(";", TOKENS.entity, leave()), fallback({ token: TOKENS.entity })],
    },

    directive_inline: {
      rules: [match(":", TOKENS.punctuation, goto("directive_name"))],
    },

    directive_name: {
      rules: [
        match(NAME_CHARS, TOKENS.function),
        match("[", TOKENS.link_text_open, goto("directive_label")),
        fallback(leave()),
      ],
    },

    // a block directive is alone on its line, `::name some text` is a paragraph
    directive_line_probe: {
      mode: "probe",
      fallback: "directive_line",
      rules: [
        on(LETTER, enter("directive_line_probe_name")),
        on("\n", goto("directive_line")),
        on(WS, enter("directive_line_probe_tail")),
        fallback(goto("inline_content")),
      ],
    },

    directive_line_probe_name: {
      mode: "probe",
      fallback: "directive_line",
      rules: [
        on(NAME_CHARS),
        on(["[", "\n"], goto("directive_line")),
        on("(", enter("directive_line_probe_arguments")),
        on(WS, enter("directive_line_probe_tail")),
        fallback(goto("inline_content")),
      ],
    },

    directive_line_probe_arguments: {
      mode: "probe",
      fallback: "inline_content",
      rules: [on(")", enter("directive_line_probe_tail")), on("\n", goto("inline_content"))],
    },

    directive_line_probe_tail: {
      mode: "probe",
      fallback: "directive_line",
      rules: [
        on([" ", "\t", "\r"]),
        on("\n", goto("directive_line")),
        fallback(goto("inline_content")),
      ],
    },

    directive_line: {
      rules: [match(COLONS, TOKENS.punctuation, goto("directive_line_name"))],
    },

    directive_line_name: {
      rules: [match(NAME_CHARS, TOKENS.function), fallback(goto("directive_line_rest"))],
    },

    directive_line_rest: {
      rules: [
        on("\n", goto("block_start")),
        on([" ", "\t", "\r"]),
        match("[", TOKENS.link_text_open, enter("directive_label")),
        match("(", TOKENS.punctuation, enter("directive_arguments")),
        fallback(goto("inline_content")),
      ],
    },

    directive_label: {
      rules: [
        match("]", TOKENS.link_text_close, goto("directive_after_label")),
        match("[", TOKENS.link_text, enter("directive_label_bracket")),
        ...body_rules(TOKENS.link_text, {
          links: false,
          images: false,
          word: "label_word",
          colon: "l_",
        }),
      ],
    },

    directive_label_bracket: {
      rules: [
        match("]", TOKENS.link_text, leave()),
        on("\n", leave()),
        match("[", TOKENS.link_text, enter("directive_label_bracket")),
        fallback({ token: TOKENS.link_text }),
      ],
    },

    directive_after_label: {
      rules: [match("(", TOKENS.punctuation, goto("directive_arguments")), fallback(leave())],
    },

    directive_arguments: {
      rules: [
        match(")", TOKENS.punctuation, leave()),
        on("\n", leave()),
        on(WS),
        match(",", TOKENS.punctuation),
        match("=", TOKENS.operator, goto("directive_value")),
        match(NAME_CHARS, TOKENS.parameter),
        fallback(leave()),
      ],
    },

    directive_value: {
      rules: [
        match(")", TOKENS.punctuation, leave()),
        // a lone cr, or the cr of a crlf, ends the value too
        on(EOL, leave()),
        on(WS),
        match(",", TOKENS.punctuation, goto("directive_arguments")),
        within('"', '"', TOKENS.string, { escape: "\\", multiline: false }),
        within("'", "'", TOKENS.string, { escape: "\\", multiline: false }),
        fallback({ token: TOKENS.string }),
      ],
    },

    ...Object.assign({}, ...FENCE_COUNTS.map(fence_states)),

    fence_close: {
      rules: [
        match("\n", TOKENS.code_fence, goto("block_start")),
        fallback({ token: TOKENS.code_fence }),
      ],
    },

    ...svelte_states,
  },
});
