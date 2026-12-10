// PHP grammar.
//
// A .php file is HTML with PHP blocks in it. The HTML is the html grammar's
// own states, with `<?php`, `<?=` and `<? ` added to every one of them, so a
// block can open anywhere: in text, inside a tag, an attribute value, a
// comment, a script or a style. `?>` ends the block and the HTML goes on in
// the state it was in, and a script or style with blocks in it is read as
// one piece of code (see reclassifiers.ts). A block with no `?>` runs to the
// end of the input, so a file that only opens `<?php` is all PHP.
//
// Scope (PHP 8.4):
//   - variables `$a`, `$$a`, `${'a'}`
//   - strings: single quoted with `\'` and `\\`; double quoted and backtick
//     with every escape and interpolation (`$a`, `$a[0]`, `$a[key]`,
//     `$a[$b]`, `$a->b`, `$a?->b`, `{$ ... }`, `${ ... }`); heredoc and
//     nowdoc, with an indented closing marker
//   - comments `//`, `#`, `/* */`, `/** */`; a `?>` ends a line comment
//   - attributes `#[Name(args), Other]`
//   - numbers: decimal, float, exponent, `0x`, `0b`, `0o`, octal, `_`
//   - casts such as `(int)` and `( string )`
//   - keywords, `fn`, `match`, `enum`, `readonly`, types, magic constants
//   - `->`, `?->`, `::`, `::class`, named arguments, namespaces
//   - a word after `\`, `namespace` or `use` is a name, as in
//     `App\Enum\Print` (the names pass reads one before `\` or `::`);
//     `enum` is a keyword only before a name
//   - `__halt_compiler`: the text after it is plain
//
// Heredoc bodies: where a body ends depends on its opener's label, which the
// grammar cannot carry. The grammar ends a body at the first line that holds
// only a name and then one of `; , ) ] .` or the line end; the heredoc
// reclassifier checks each body against its label and reads again when the
// grammar guessed wrong. The bare `grammar` export keeps the guess.
//
// Known limitations:
//   - keywords are found in lower case, and `TRUE`, `FALSE`, `NULL`, `AND`,
//     `OR`, `XOR` and `__HALT_COMPILER` also in upper case. A pass finds
//     the other spellings (`ECHO`, `New`), but the grammar does not move on
//     after them as after the lower case word: the name after `Function` or
//     `Class` gets its color from the names pass, and `__Halt_Compiler`
//     does not end the code.
//   - `<?xml` and `<?` with no space after it are HTML text, as with
//     `short_open_tag` off; `<? ` opens PHP.
//   - a keyword right before `$` (`echo$a`) reads as a name.
//   - in a quoted string, `{$` code ends at its `}`; a `?>` inside it does
//     not end the PHP block.
//   - past 256 nested frames the colors go wrong, but nothing throws.

import {
  DIGIT,
  HEX,
  LETTER,
  enter,
  fallback,
  goto,
  keyword,
  leave,
  match,
  on,
  range,
} from "@twinkleplop/core";
import type { GrammarRule, GrammarState } from "@twinkleplop/core";
import * as TOKENS from "@twinkleplop/core/tokens";
import { define_grammar } from "@twinkleplop/core/compile";
import { raw_grammar as html_grammar } from "@twinkleplop/html";

// the opener of a heredoc or nowdoc, `<<<ID` up to its line break
export const HEREDOC_OPEN = "heredoc_open";
// the line the grammar takes as the end of a heredoc body
export const HEREDOC_CLOSE = "heredoc_close";

// `<?php`, `<?=`, `?>`
const TAG = TOKENS.keyword;

// tag names ignore ascii case and rules cannot fold case, so spell out every casing
const ascii_cases = (word: string): string[] => {
  let out = [""];
  for (const ch of word) {
    const forms = ch.toLowerCase() === ch.toUpperCase() ? [ch] : [ch, ch.toUpperCase()];
    out = out.flatMap((head) => forms.map((form) => head + form));
  }
  return out;
};

const NON_ASCII: [number, number] = [0x80, 0xffff];
const IDENT_START = [LETTER, "_", range([NON_ASCII])];
const IDENT = [LETTER, DIGIT, "_", range([NON_ASCII])];
const WS = [" ", "\t", "\n", "\r"];
const LINE_BREAKS = ["\r\n", "\n", "\r"];

// -------------------------------------------------------------------------
// opening a PHP block, in every HTML state
// -------------------------------------------------------------------------

const OPEN_PHP: GrammarRule[] = [
  keyword(ascii_cases("<?php"), enter("php"), TAG),
  match("<?=", TAG, enter("php")),
  match(["<? ", "<?\t", "<?\n", "<?\r"], TAG, enter("php")),
];

// the html grammar's states with OPEN_PHP first in each. Its `within` rules
// become states of their own here so a block can open inside them too.
const html_states: Record<string, GrammarState> = {};
let within_count = 0;
for (const [name, state] of Object.entries(html_grammar.states)) {
  if (state.mode === "probe") {
    html_states[name] = state;
    continue;
  }
  const rules: GrammarRule[] = [...OPEN_PHP];
  html_states[name] = { ...state, rules };
  for (const rule of state.rules ?? []) {
    const span = rule.match_within;
    if (span === undefined) {
      rules.push(rule);
      continue;
    }
    if (span.escape !== undefined || span.multiline === false || rule.token === undefined) {
      throw new Error(`php: html rule in "${name}" has a within() this grammar does not copy`);
    }
    const inner = `html_within_${within_count++}`;
    html_states[inner] = {
      rules: [...OPEN_PHP, match(span.end, rule.token, leave()), fallback({ token: rule.token })],
    };
    rules.push(match(span.start, rule.token, enter(inner)));
  }
}

// -------------------------------------------------------------------------
// words
// -------------------------------------------------------------------------

const KEYWORDS = [
  "abstract",
  "and",
  "as",
  "break",
  "case",
  "catch",
  "clone",
  "const",
  "continue",
  "declare",
  "default",
  "die",
  "do",
  "echo",
  "else",
  "elseif",
  "empty",
  "enddeclare",
  "endfor",
  "endforeach",
  "endif",
  "endswitch",
  "endwhile",
  "eval",
  "exit",
  "final",
  "finally",
  "fn",
  "for",
  "foreach",
  "global",
  "goto",
  "if",
  "include",
  "include_once",
  "isset",
  "list",
  "match",
  "namespace",
  "or",
  "print",
  "private",
  "protected",
  "public",
  "readonly",
  "require",
  "require_once",
  "return",
  "static",
  "switch",
  "throw",
  "try",
  "unset",
  "use",
  "var",
  "while",
  "xor",
  "self",
  "parent",
  "array",
  "callable",
];
const UPPER_KEYWORDS = ["AND", "OR", "XOR"];
// a name follows these. `enum` only when a name follows it, see `enum_probe`
const DECLARES = ["class", "interface", "trait"];
const REFERS = ["new", "extends", "implements", "instanceof", "insteadof"];
// `array` and `callable` are keywords to PHP's tokenizer, the rest names
const TYPES = ["bool", "float", "int", "iterable", "mixed", "never", "object", "string", "void"];
const CASTS = [
  "array",
  "binary",
  "bool",
  "boolean",
  "double",
  "float",
  "int",
  "integer",
  "object",
  "real",
  "string",
  "unset",
].flatMap((w) => [w, w.toUpperCase(), w[0].toUpperCase() + w.slice(1)]);
const MAGIC = [
  "__CLASS__",
  "__DIR__",
  "__FILE__",
  "__FUNCTION__",
  "__LINE__",
  "__METHOD__",
  "__NAMESPACE__",
  "__PROPERTY__",
  "__TRAIT__",
  "__COMPILER_HALT_OFFSET__",
];
const BOOLEANS = ["true", "false", "TRUE", "FALSE", "True", "False"];
const NULLS = ["null", "NULL", "Null"];

// every word PHP reads in any case, in lower case, and its token. The
// grammar finds the lower case forms and the keyword case pass the others
export const WORDS: ReadonlyMap<string, string> = new Map([
  ...[...KEYWORDS, ...DECLARES, ...REFERS, "enum", "function", "yield", "__halt_compiler"].map(
    (word): [string, string] => [word, TOKENS.keyword],
  ),
  ...TYPES.map((word): [string, string] => [word, TOKENS.type]),
  ["true", TOKENS.boolean],
  ["false", TOKENS.boolean],
  ["null", TOKENS.constant],
  ...MAGIC.map((word): [string, string] => [word.toLowerCase(), TOKENS.constant]),
]);

const OPERATORS = [
  "===",
  "!==",
  "<=>",
  "**=",
  "...",
  "<<=",
  ">>=",
  "??=",
  "==",
  "!=",
  "<>",
  "<=",
  ">=",
  "&&",
  "||",
  "??",
  "++",
  "--",
  "+=",
  "-=",
  "*=",
  "/=",
  ".=",
  "%=",
  "&=",
  "|=",
  "^=",
  "=>",
  "<<",
  ">>",
  "**",
  "+",
  "-",
  "*",
  "/",
  "%",
  "=",
  "<",
  ">",
  "!",
  "&",
  "|",
  "^",
  "~",
  "?",
  ":",
  ".",
  "@",
];

const digits_after = (head: string) => [..."0123456789"].map((d) => head + d);
const hex_after = (head: string) => [..."0123456789abcdefABCDEF"].map((d) => head + d);
const octal_after = (head: string) => [..."01234567"].map((d) => head + d);

// -------------------------------------------------------------------------
// code
// -------------------------------------------------------------------------

// every code state shares these; what closes the state comes before them
const CODE: GrammarRule[] = [
  on(WS),
  match("#[", TOKENS.punctuation, enter("attribute")),
  match(["//", "#"], TOKENS.comment, enter("line_comment")),
  match("/*", TOKENS.comment, enter("block_comment")),
  match(["'", "b'", "B'"], TOKENS.string, enter("single")),
  match(['"', 'b"', 'B"'], TOKENS.string, enter("double")),
  match("`", TOKENS.string, enter("backtick")),
  on("<<<", enter("heredoc_probe")),
  match("$", TOKENS.variable, enter("variable")),
  on("(", enter("cast_probe")),
  match([...hex_after("0x"), ...hex_after("0X")], TOKENS.number, enter("number_hex")),
  match(["0b0", "0b1", "0B0", "0B1"], TOKENS.number, enter("number_bin")),
  match([...octal_after("0o"), ...octal_after("0O")], TOKENS.number, enter("number_oct")),
  match(DIGIT, TOKENS.number, enter("number")),
  match(digits_after("."), TOKENS.number, enter("number_fraction")),
  match(["->", "?->"], TOKENS.operator, enter("after_arrow")),
  match("::", TOKENS.operator, enter("after_colons")),
  match(OPERATORS, TOKENS.operator),
  match([")", "[", "]", "{", "}", ",", ";"], TOKENS.punctuation),
  match("\\", TOKENS.punctuation, enter("name_after_backslash")),
  on("enum", enter("enum_probe")),
  keyword(["namespace"], enter("namespace_name")),
  keyword(["use"], enter("use_name")),
  keyword(["function"], enter("function_name")),
  keyword(["yield"], enter("after_yield")),
  keyword(DECLARES, enter("declared_name")),
  keyword(REFERS, enter("class_reference")),
  keyword(["__halt_compiler", "__HALT_COMPILER"], enter("halt")),
  keyword(BOOLEANS, {}, TOKENS.boolean),
  keyword(NULLS, {}, TOKENS.constant),
  keyword([...MAGIC, ...MAGIC.map((word) => word.toLowerCase())], {}, TOKENS.constant),
  keyword(TYPES, {}, TOKENS.type),
  keyword([...KEYWORDS, ...UPPER_KEYWORDS]),
  match(IDENT_START, TOKENS.identifier, enter("name")),
];

const name_rest = (token: string): GrammarState => ({
  rules: [match(IDENT, token), fallback(leave())],
});

// a name in a declaration or after `->` or `::`: spaces and comments may
// come first, anything else ends the wait
const after = (rules: GrammarRule[]): GrammarState => ({
  rules: [
    on(WS),
    match("#[", TOKENS.punctuation, enter("attribute")),
    match(["//", "#"], TOKENS.comment, enter("line_comment")),
    match("/*", TOKENS.comment, enter("block_comment")),
    ...rules,
    fallback(leave()),
  ],
});

// the comment openers of `after`, for the probe after `enum`
const ENUM_PROBE_COMMENTS: GrammarRule[] = [
  on("#[", enter("name_part")),
  on(["//", "#"], goto("enum_probe_line_comment")),
  on("/*", goto("enum_probe_block_comment")),
];

// what ends a construct that PHP cannot carry past a statement
const STATEMENT_END = on(["?>", ";", "{", "}"], leave());

// -------------------------------------------------------------------------
// strings
// -------------------------------------------------------------------------

const ESCAPES = ["\\n", "\\t", "\\r", "\\v", "\\e", "\\f", "\\\\", "\\$"];

// escapes, then `{$`, `${` and `$name`, shared by double quoted, backtick
// and heredoc bodies. `quote` is the escaped closer, if any
const interpolating = (quote: string | null, token: string): GrammarRule[] => [
  match(quote === null ? ESCAPES : [...ESCAPES, "\\" + quote], TOKENS.string_escape),
  match(
    digits_after("\\").filter((e) => e < "\\8"),
    TOKENS.string_escape,
    enter("octal_2"),
  ),
  match(hex_after("\\x"), TOKENS.string_escape, enter("hex_2")),
  match("\\u{", TOKENS.string_escape, enter("unicode")),
  // `\{` is text: `{` has no escape, so `{$` after it is not code
  match("\\{", TOKENS.string),
  on("{", enter("brace_probe")),
  match("${", TOKENS.punctuation, enter("dollar_brace")),
  on("$", enter("dollar_probe")),
  fallback({ token }),
];

// a body of a heredoc, nowdoc or the like, line by line. `close` adds the
// grammar's guess at the closing line
const body_states = (prefix: string, interpolate: boolean, close: boolean) => {
  const line = `${prefix}_line`;
  const body = `${prefix}_body`;
  const states: Record<string, GrammarState> = {
    [line]: {
      rules: [
        match([" ", "\t"], TOKENS.string),
        ...(close ? [on(IDENT_START, enter(`${prefix}_close_probe`))] : []),
        fallback(goto(body)),
      ],
    },
    // a line of only a name and then `; , ) ] .` or its end is taken as the
    // closing line; the reclassifier checks the name against the label
    [`${prefix}_close_probe`]: {
      mode: "probe",
      fallback: "heredoc_close",
      rules: [
        on(IDENT),
        on([";", ",", ")", "]", ".", "\n", "\r"], goto("heredoc_close")),
        fallback(goto(body)),
      ],
    },
    [body]: {
      rules: [
        match(LINE_BREAKS, TOKENS.string, goto(line)),
        ...(interpolate
          ? interpolating(null, TOKENS.string)
          : [fallback({ token: TOKENS.string })]),
      ],
    },
  };
  return states;
};

// -------------------------------------------------------------------------
// the grammar
// -------------------------------------------------------------------------

const states: Record<string, GrammarState> = {
  ...html_states,

  php: { rules: [match("?>", TAG, leave()), ...CODE] },

  name: name_rest(TOKENS.identifier),

  variable: { rules: [match(["$", ...IDENT], TOKENS.variable), fallback(leave())] },

  line_comment: {
    rules: [on(["?>", "\n", "\r"], leave()), fallback({ token: TOKENS.comment })],
  },
  block_comment: {
    rules: [match("*/", TOKENS.comment, leave()), fallback({ token: TOKENS.comment })],
  },

  // `#[Name(args), Other]`: a name at the start and after each top-level
  // comma. A statement end stops an unclosed attribute
  attribute: {
    rules: [
      on(WS),
      match("\\", TOKENS.punctuation),
      match(IDENT_START, TOKENS.decorator, goto("attribute_name")),
      fallback(goto("attribute_args")),
    ],
  },
  attribute_name: {
    rules: [
      match(IDENT, TOKENS.decorator),
      match("\\", TOKENS.punctuation, goto("attribute")),
      fallback(goto("attribute_args")),
    ],
  },
  attribute_args: {
    rules: [
      match("]", TOKENS.punctuation, leave()),
      match(",", TOKENS.punctuation, goto("attribute")),
      match("(", TOKENS.punctuation, enter("attribute_paren")),
      match("[", TOKENS.punctuation, enter("attribute_bracket")),
      STATEMENT_END,
      ...CODE,
    ],
  },
  attribute_paren: {
    rules: [
      match(")", TOKENS.punctuation, leave()),
      match("(", TOKENS.punctuation, enter("attribute_paren")),
      match("[", TOKENS.punctuation, enter("attribute_bracket")),
      STATEMENT_END,
      ...CODE,
    ],
  },
  attribute_bracket: {
    rules: [
      match("]", TOKENS.punctuation, leave()),
      match("(", TOKENS.punctuation, enter("attribute_paren")),
      match("[", TOKENS.punctuation, enter("attribute_bracket")),
      STATEMENT_END,
      ...CODE,
    ],
  },

  // names after keywords and operators
  function_name: after([
    match("&", TOKENS.operator),
    match(IDENT_START, TOKENS["function"], goto("function_name_rest")),
  ]),
  function_name_rest: name_rest(TOKENS["function"]),
  declared_name: after([match(IDENT_START, TOKENS.class_name, goto("declared_name_rest"))]),
  declared_name_rest: name_rest(TOKENS.class_name),
  class_reference: after([
    // `new class {}`, `new readonly class {}`, `new static`
    keyword(["class", "readonly", "static", "self", "parent"], leave()),
    match("\\", TOKENS.punctuation),
    match(IDENT_START, TOKENS.class_name, goto("class_reference_rest")),
  ]),
  class_reference_rest: {
    rules: [
      match(IDENT, TOKENS.class_name),
      match("\\", TOKENS.punctuation, goto("class_reference")),
      fallback(leave()),
    ],
  },
  // a word after `\` is a name, whatever it spells. The names pass reads
  // a word before `\` or `::`
  name_after_backslash: {
    rules: [match(IDENT_START, TOKENS.identifier, goto("name")), fallback(leave())],
  },
  name_part: { rules: [match(IDENT_START, TOKENS.identifier, goto("name"))] },
  // `enum` is a keyword only before a name other than `extends` and
  // `implements`, so `Enum::A` and `function f(): enum` hold a name
  // spaces and comments may come between `enum` and its name, as in `after`
  enum_probe: {
    mode: "probe",
    fallback: "name_part",
    rules: [on(WS, goto("enum_probe_space")), ...ENUM_PROBE_COMMENTS, fallback(enter("name_part"))],
  },
  enum_probe_space: {
    mode: "probe",
    fallback: "name_part",
    rules: [
      on(WS),
      ...ENUM_PROBE_COMMENTS,
      keyword(["extends", "implements"], enter("name_part")),
      on(IDENT_START, enter("enum_keyword")),
      fallback(enter("name_part")),
    ],
  },
  enum_probe_line_comment: {
    mode: "probe",
    fallback: "name_part",
    rules: [on(["\n", "\r"], goto("enum_probe_space")), on("?>", enter("name_part"))],
  },
  enum_probe_block_comment: {
    mode: "probe",
    fallback: "name_part",
    rules: [on("*/", goto("enum_probe_space"))],
  },
  enum_keyword: { rules: [keyword(["enum"], goto("declared_name"))] },
  // `namespace a`, `use a`, `use function a`, `use const A`
  namespace_name: after([match(IDENT_START, TOKENS.identifier, goto("name"))]),
  use_name: after([
    keyword(["function"], goto("function_name")),
    keyword(["const"], leave()),
    match(IDENT_START, TOKENS.identifier, goto("name")),
  ]),
  // `yield from`
  after_yield: after([keyword(["from"], leave())]),
  after_arrow: after([match(IDENT_START, TOKENS.property, goto("property_rest"))]),
  property_rest: name_rest(TOKENS.property),
  after_colons: after([
    keyword(ascii_cases("class"), leave()),
    match("$", TOKENS.variable, goto("variable")),
    match(IDENT_START, TOKENS.constant, goto("constant_rest")),
  ]),
  constant_rest: name_rest(TOKENS.constant),

  // `__halt_compiler();` and then plain text
  halt: {
    rules: [
      on(WS),
      match(["(", ")"], TOKENS.punctuation),
      match(";", TOKENS.punctuation, goto("halted")),
      match("?>", TAG, goto("halted")),
      fallback(goto("halted")),
    ],
  },
  halted: { rules: [fallback({})] },

  // `(int)`: a `(`, spaces, a cast word, spaces, `)`; tabs and spaces only,
  // so the look-ahead stays on the line
  cast_probe: {
    mode: "probe",
    fallback: "cast_no",
    rules: [on([" ", "\t"]), keyword(CASTS, goto("cast_probe_end")), fallback(enter("cast_no"))],
  },
  cast_probe_end: {
    mode: "probe",
    fallback: "cast_no",
    rules: [on([" ", "\t"]), on(")", enter("cast_yes")), fallback(enter("cast_no"))],
  },
  cast_no: { rules: [match("(", TOKENS.punctuation, leave())] },
  cast_yes: { rules: [match("(", TOKENS.punctuation, goto("cast_word")), fallback(leave())] },
  cast_word: {
    rules: [on([" ", "\t"]), keyword(CASTS, goto("cast_end"), TOKENS.type), fallback(leave())],
  },
  cast_end: {
    rules: [on([" ", "\t"]), match(")", TOKENS.punctuation, leave()), fallback(leave())],
  },

  // numbers. A `_` or an exponent is looked at before it is read, so the
  // whole number is one token
  number: {
    rules: [
      match(DIGIT, TOKENS.number),
      on("_", enter("separator_decimal")),
      on(["e", "E"], enter("exponent_probe")),
      match(".", TOKENS.number, goto("number_fraction")),
      fallback(leave()),
    ],
  },
  number_fraction: {
    rules: [
      match(DIGIT, TOKENS.number),
      on("_", enter("separator_decimal")),
      on(["e", "E"], enter("exponent_probe")),
      fallback(leave()),
    ],
  },
  number_exponent: {
    rules: [match(DIGIT, TOKENS.number), on("_", enter("separator_decimal")), fallback(leave())],
  },
  number_hex: {
    rules: [match(HEX, TOKENS.number), on("_", enter("separator_hex")), fallback(leave())],
  },
  number_bin: {
    rules: [
      match(["0", "1"], TOKENS.number),
      on("_", enter("separator_binary")),
      fallback(leave()),
    ],
  },
  number_oct: {
    rules: [
      match([..."01234567"], TOKENS.number),
      on("_", enter("separator_octal")),
      fallback(leave()),
    ],
  },
  // `_` and then a digit goes on with the number, anything else ends it
  ...Object.fromEntries(
    (
      [
        ["decimal", DIGIT],
        ["hex", HEX],
        ["binary", ["0", "1"]],
        ["octal", [..."01234567"]],
      ] satisfies [string, Parameters<typeof on>[0]][]
    ).map(([name, digits]): [string, GrammarState] => [
      `separator_${name}`,
      {
        mode: "probe",
        fallback: "number_cut",
        rules: [on(digits, enter("separator")), fallback(goto("number_end"))],
      },
    ]),
  ),
  separator: { rules: [match("_", TOKENS.number, leave())] },
  // `e`, then `+` or `-`, then a digit
  exponent_probe: {
    mode: "probe",
    fallback: "number_cut",
    rules: [
      on(DIGIT, goto("exponent")),
      on(["+", "-"], enter("exponent_probe_sign")),
      fallback(goto("number_end")),
    ],
  },
  exponent_probe_sign: {
    mode: "probe",
    fallback: "number_cut",
    rules: [on(DIGIT, goto("exponent")), fallback(goto("number_end"))],
  },
  exponent: { rules: [match(["e", "E"], TOKENS.number, goto("exponent_sign"))] },
  exponent_sign: {
    rules: [
      match(["+", "-"], TOKENS.number, goto("number_exponent")),
      fallback(goto("number_exponent")),
    ],
  },
  number_end: { rules: [fallback(leave())] },
  // the input ends after `1_`, `1e` or `1e-`: the rest reads as PHP reads it
  number_cut: {
    rules: [match(IDENT, TOKENS.identifier), match(["+", "-"], TOKENS.operator), fallback(leave())],
  },

  // strings
  single: {
    rules: [
      match(["\\\\", "\\'"], TOKENS.string_escape),
      match("'", TOKENS.string, leave()),
      fallback({ token: TOKENS.string }),
    ],
  },
  double: { rules: [match('"', TOKENS.string, leave()), ...interpolating('"', TOKENS.string)] },
  backtick: { rules: [match("`", TOKENS.string, leave()), ...interpolating("`", TOKENS.string)] },

  octal_2: {
    rules: [match([..."01234567"], TOKENS.string_escape, goto("octal_3")), fallback(leave())],
  },
  octal_3: { rules: [match([..."01234567"], TOKENS.string_escape, leave()), fallback(leave())] },
  hex_2: { rules: [match(HEX, TOKENS.string_escape, leave()), fallback(leave())] },
  unicode: {
    rules: [
      match(HEX, TOKENS.string_escape),
      match("}", TOKENS.string_escape, leave()),
      fallback(leave()),
    ],
  },

  // `{$` starts code up to its `}`; a `{` before anything else is text
  brace_probe: {
    mode: "probe",
    fallback: "brace_text",
    rules: [on("$", enter("brace_open")), fallback(enter("brace_text"))],
  },
  brace_text: { rules: [match("{", TOKENS.string, leave())] },
  brace_open: { rules: [match("{", TOKENS.punctuation, goto("interpolation"))] },
  interpolation: {
    rules: [
      match("}", TOKENS.punctuation, leave()),
      match("{", TOKENS.punctuation, enter("interpolation")),
      ...CODE,
    ],
  },
  // `${name}` and `${name[...]}` name a variable, `${expr}` is code
  dollar_brace: {
    rules: [on(IDENT_START, enter("dollar_brace_probe")), fallback(goto("interpolation"))],
  },
  dollar_brace_probe: {
    mode: "probe",
    fallback: "interpolation",
    rules: [on(IDENT), on(["[", "}"], goto("dollar_brace_name")), fallback(goto("interpolation"))],
  },
  dollar_brace_name: { rules: [match(IDENT, TOKENS.variable), fallback(goto("interpolation"))] },

  // `$name` in a string, then one `[...]` or `->name`; a `$` before
  // anything else is text
  dollar_probe: {
    mode: "probe",
    fallback: "dollar_text",
    rules: [on(IDENT_START, enter("dollar_name")), fallback(enter("dollar_text"))],
  },
  dollar_text: { rules: [match("$", TOKENS.string, leave())] },
  dollar_name: { rules: [match("$", TOKENS.variable, goto("dollar_name_rest"))] },
  dollar_name_rest: {
    rules: [
      match(IDENT, TOKENS.variable),
      match("[", TOKENS.punctuation, goto("dollar_offset")),
      on(["->", "?->"], enter("dollar_arrow_probe")),
      fallback(leave()),
    ],
  },
  dollar_arrow_probe: {
    mode: "probe",
    fallback: "dollar_arrow_text",
    rules: [on(IDENT_START, goto("dollar_arrow")), fallback(goto("dollar_end"))],
  },
  // a probe's fallback starts where the probe began, so it must read the
  // `->` or the probe is entered again there
  dollar_arrow_text: { rules: [match(["->", "?->"], TOKENS.string, leave())] },
  dollar_arrow: { rules: [match(["->", "?->"], TOKENS.operator, goto("dollar_property"))] },
  dollar_property: { rules: [match(IDENT, TOKENS.property), fallback(leave())] },
  dollar_end: { rules: [fallback(leave())] },
  // `[0]`, `[-1]`, `[key]`, `[$i]`
  dollar_offset: {
    rules: [
      match("]", TOKENS.punctuation, leave()),
      match("-", TOKENS.operator),
      match(DIGIT, TOKENS.number, enter("dollar_offset_number")),
      match("$", TOKENS.variable, enter("variable")),
      match(IDENT_START, TOKENS.string, enter("dollar_offset_key")),
      fallback(leave()),
    ],
  },
  dollar_offset_number: { rules: [match([...IDENT], TOKENS.number), fallback(leave())] },
  dollar_offset_key: name_rest(TOKENS.string),

  // `<<<ID`, `<<<"ID"` or `<<<'ID'`, spaces allowed after `<<<`, then a line
  // break. Anything else is the `<<` and `<` operators. A single character
  // goto with no token does not consume it, so a quote moves on with enter()
  heredoc_probe: {
    mode: "probe",
    fallback: "heredoc_no",
    rules: [
      on([" ", "\t"]),
      on('"', enter("heredoc_probe_quoted")),
      on("'", enter("nowdoc_probe")),
      on(IDENT_START, goto("heredoc_probe_label")),
      fallback(enter("heredoc_no")),
    ],
  },
  heredoc_probe_label: {
    mode: "probe",
    fallback: "heredoc_no",
    rules: [on(IDENT), on(["\n", "\r"], enter("heredoc_open")), fallback(enter("heredoc_no"))],
  },
  heredoc_probe_quoted: {
    mode: "probe",
    fallback: "heredoc_no",
    rules: [on(IDENT_START, goto("heredoc_probe_quoted_label")), fallback(enter("heredoc_no"))],
  },
  heredoc_probe_quoted_label: {
    mode: "probe",
    fallback: "heredoc_no",
    rules: [on(IDENT), on('"', enter("heredoc_probe_end")), fallback(enter("heredoc_no"))],
  },
  heredoc_probe_end: {
    mode: "probe",
    fallback: "heredoc_no",
    rules: [on(["\n", "\r"], enter("heredoc_open")), fallback(enter("heredoc_no"))],
  },
  nowdoc_probe: {
    mode: "probe",
    fallback: "heredoc_no",
    rules: [on(IDENT_START, goto("nowdoc_probe_label")), fallback(enter("heredoc_no"))],
  },
  nowdoc_probe_label: {
    mode: "probe",
    fallback: "heredoc_no",
    rules: [on(IDENT), on("'", enter("nowdoc_probe_end")), fallback(enter("heredoc_no"))],
  },
  nowdoc_probe_end: {
    mode: "probe",
    fallback: "heredoc_no",
    rules: [on(["\n", "\r"], enter("nowdoc_open")), fallback(enter("heredoc_no"))],
  },
  heredoc_no: { rules: [match("<<<", TOKENS.operator, leave())] },
  heredoc_open: {
    rules: [
      match([" ", "\t", '"', "<", ...IDENT], HEREDOC_OPEN),
      match(LINE_BREAKS, TOKENS.string, goto("heredoc_line")),
    ],
  },
  nowdoc_open: {
    rules: [
      match([" ", "\t", "'", "<", ...IDENT], HEREDOC_OPEN),
      match(LINE_BREAKS, TOKENS.string, goto("nowdoc_line")),
    ],
  },
  ...body_states("heredoc", true, true),
  ...body_states("nowdoc", false, true),

  heredoc_close: {
    rules: [match(IDENT, HEREDOC_CLOSE, goto("heredoc_close_rest"))],
  },
  heredoc_close_rest: name_rest(HEREDOC_CLOSE),
};

export default define_grammar({ name: "php", states });

// a grammar that starts in a heredoc or nowdoc body and reads it to the end,
// for bodies the reclassifier reads on their own
const free_body = (interpolate: boolean) =>
  define_grammar({
    name: "php",
    states: { ...body_states("free", interpolate, false), ...states },
  });

export const heredoc_body_grammar = free_body(true);
export const nowdoc_body_grammar = free_body(false);
