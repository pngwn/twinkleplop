/*
 * scope, the indented syntax (.sass) as dart-sass reads it, following the
 * Sass docs and the sass spec where they decide a case
 *
 * lines
 *   - a statement ends at its line end, or at `;`. it goes on over line ends
 *     inside brackets and interpolation, after an operator, `and`, `or` and
 *     `not`, after `$var:`, after an at-rule's keyword, in an `@each` or
 *     `@for` head before `in`, `to` or `through`, after `@use` and
 *     `@forward` keywords and commas, between `!` and `important`, and after
 *     a selector's trailing comma, as dart-sass's whitespace rules decide it
 *   - a `//` or `/*` comment that starts a line goes on over the lines
 *     indented deeper than its own, past blank lines, as dart-sass's
 *     _silentComment and _loudComment read them. a `/*` comment ends early at
 *     `*\/`. a comment inside a statement ends at its line end, a `/*` one at
 *     `*\/`, over lines
 *   - strings end at their quote or the line end, escapes are CSS's
 *
 * statements
 *   - `=` declares a mixin and `+` before a name includes one, as `@mixin`
 *     and `@include` do. `\` before a statement makes it a style rule
 *   - the top level holds style rules, not declarations, as dart-sass reads
 *     it, so `color: red` there is a selector
 *   - in a block, a name, whitespace without a line end, then `:` is a
 *     declaration, as dart-sass's _declarationOrBuffer decides it: `::`
 *     makes a selector, and so does a name or `#{` right after the colon,
 *     which the indented syntax reads as a pseudo-class. `*`, `.`, `#` or `:`
 *     before the name is an old property hack and styles as the property, so
 *     the old `:property value` syntax reads as a selector, as dart-sass reads
 *     it
 *   - `ns.$var:` sets a module variable, `$var:` a variable, and in a block
 *     `--name:` a custom property, whose value Sass does not evaluate, so it
 *     has no variables, `$b` is one plain word and `//` is no comment there
 *   - every block reads as a style rule's body, an at-rule's at the top
 *     level too
 *
 * selectors
 *   - `&` styles as selector and a suffix after it (`&-item`, `&__el`) as
 *     class, `%placeholder` as class
 *   - `#{}` reads anywhere in a selector, a name, a property name, a value,
 *     a string, a media query, a url and a loud comment, one that starts a
 *     line. a comment inside a statement is space to dart-sass, which reads
 *     no `#{}` in it
 *
 * expressions
 *   - a name before `(` styles as function, a name before `.` and a name or
 *     `$` as namespace (`math.div`, `map.$x`), a name before `:` as property
 *     (map keys and media features)
 *   - `true` and `false` are booleans, `null` a constant, `and`, `or` and
 *     `not` keywords, as are `!default`, `!global`, `!important` and
 *     `!optional`
 *   - `url(`, in any case, with contents a url may hold reads as one string,
 *     as dart-sass's _tryUrlContents reads it, else as a function call
 *   - `#` and a digit start a hex color, `#` and a name is one when it is
 *     three, four, six or eight hex digits and a name else
 *
 * at-rules
 *   - `@use` and `@forward` style `as`, `with`, `show` and `hide` as keywords,
 *     the name after `as` as namespace and members as functions
 *   - `@mixin`, `@function` and `@include` style the name as function, the
 *     namespace of an included mixin as namespace, and `using` as keyword
 *   - `@if`, `@else if`, `@while`, `@return`, `@debug`, `@warn`, `@error` and
 *     `@content` read an expression, `@each` and `@for` too, with `in`,
 *     `from`, `through` and `to` as keywords
 *   - `@extend` and `@at-root` read a selector, other at-rules a CSS prelude
 *     with words as keywords, as the css grammar styles them
 *
 * look-ahead
 *   - indentation is counted two blanks a state, so a line or a comment's
 *     look-ahead adds no state to the stack however deep it is indented
 *   - probe states read on from where they start and decide at the first
 *     character that can, and the state they pick reads the same text again.
 *     a probe moves on sideways, or past one character in a state that reads
 *     it in a loop (then), or past an escape read as one pattern (escaping),
 *     so its stack stays as deep as where it started, and the reads grow
 *     linearly with the input
 *
 * limitations
 *   - indentation deeper than 64 blanks counts as 64, so a comment indented
 *     that deep or deeper ends at its line end, where dart-sass goes on over
 *     the lines indented deeper than it
 *   - a tab and a space count alike, as dart-sass counts them; it refuses a
 *     file that mixes them
 *   - the statement look-ahead passes two levels of `#{}` in a name, a
 *     deeper nest decides as if the interpolation closed
 *   - a word before a line end inside brackets is not taken for a map key
 *   - a `--name:` inside a top-level control rule, `@media`, `@supports` or
 *     `@at-root` reads as a declaration, which dart-sass reads as a style
 *     rule
 *   - a hex escape outside a string takes every hex digit after it, not six
 *   - a loud comment that opens in the lines after another one closes ends
 *     at a line indented no deeper than the first, dart-sass reads on to
 *     its close
 *   - after `!` and a line end, `important` in other mixed cases, as
 *     `iMportant`, ends the statement, dart-sass reads any case
 */
import {
  ALNUM,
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
  type GrammarRule,
  type GrammarState,
} from "@twinkleplop/core";
import * as TOKENS from "@twinkleplop/core/tokens";
import { define_grammar } from "@twinkleplop/core/compile";

const BLANK = [" ", "\t"];
const LINE_END = ["\n", "\r", "\f"];
const SPACE = [...BLANK, ...LINE_END];
const NON_ASCII = range([[128, 65535]]);
const START = ["_", LETTER, NON_ASCII];
const NAME = ["_", "-", ALNUM, NON_ASCII];
const DECIMALS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => `.${d}`);
const EXPONENTS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"].flatMap((d) =>
  ["e", "E", "e-", "E-", "e+", "E+"].map((e) => `${e}${d}`),
);

// CSS's escape in a string, after its `\`: a hex run of up to six digits and
// one space after it, or any one character, a line end too
const STRING_ESCAPES: Record<string, GrammarState> = {
  string_escape: {
    rules: [
      match(HEX, TOKENS.string_escape, goto("string_escape_2")),
      fallback({ token: TOKENS.string_escape, exit: true }),
    ],
  },
  ...Object.fromEntries(
    [2, 3, 4, 5, 6, 7].map((digit) => [
      `string_escape_${digit}`,
      {
        rules: [
          ...(digit < 7
            ? [match(HEX, TOKENS.string_escape, goto(`string_escape_${digit + 1}`))]
            : []),
          match(SPACE, TOKENS.string_escape, leave()),
          fallback(leave()),
        ],
      },
    ]),
  ),
};

// `\` escapes the character after it in code, as css-syntax reads it in a
// name, so a quote or a comment after it starts nothing
const escape = (token: string) => match("\\", token, enter(`escape_${token}`));
const ESCAPED: string[] = [
  TOKENS.selector,
  TOKENS.selector_class,
  TOKENS.selector_id,
  TOKENS.selector_pseudo,
  TOKENS.attribute,
  TOKENS.property,
  TOKENS.css_variable,
  TOKENS.variable,
  TOKENS.identifier,
  TOKENS.function,
  TOKENS.namespace,
  TOKENS.keyword,
  TOKENS.string,
  TOKENS.unit,
];
// a line end is no escape, the `\` stands alone. a hex digit starts
// css-syntax's hex escape, which takes the hex digits after it and one space,
// so the name goes on after the space. `after` is where the escape ends
const escape_states = (
  name: string,
  token: string,
  after: Partial<GrammarRule> = leave(),
): Record<string, GrammarState> => ({
  [name]: {
    rules: [
      on(LINE_END, leave()),
      match(HEX, token, goto(`${name}_hex`)),
      fallback({ token, ...after }),
    ],
  },
  [`${name}_hex`]: {
    rules: [
      match(HEX, token),
      match("\r\n", token, after),
      match(SPACE, token, after),
      fallback(after),
    ],
  },
});
const ESCAPE_STATES: Record<string, GrammarState> = Object.assign(
  {},
  ...ESCAPED.map((token) => escape_states(`escape_${token}`, token)),
  // an escape that starts a selector's element name goes on as the name
  escape_states("escape_element", TOKENS.selector, goto("element_name")),
);

const probe = (fallback_state: string, rules: GrammarRule[]): GrammarState => ({
  mode: "probe",
  fallback: fallback_state,
  rules,
});

// a look-ahead state that reads `c` and goes on in `next`. a sideways move
// reads its character again in the state it goes to, and a push would grow
// the stack a state a character, so this reads `c` in a loop and moves
// sideways at the character after it. a second `c` would loop too, so
// `twice` says where `c` and a `c` after it lead, when `next` does not read
// that `c` in place
const then = (
  fallback_state: string,
  c: string,
  next: string,
  twice?: Partial<GrammarRule>,
): GrammarState =>
  probe(fallback_state, [...(twice ? [on(c + c, twice)] : []), on(c), fallback(goto(next))]);

// `\` and a hex digit start CSS's hex escape, and `\` and any other character
// but a line end is one escaped character
const NOT_HEX_OR_LINE_END = range([
  [0, 9],
  [11, 11],
  [14, 47],
  [58, 64],
  [71, 96],
  [103, 65535],
]);

const HEX_DIGITS = "0123456789abcdefABCDEF";
// a hex escape's last digit and the one space after it
const HEX_ENDS = [...HEX_DIGITS].flatMap((digit) =>
  [" ", "\t", "\n", "\r", "\f", "\r\n"].map((space) => digit + space),
);
const ESCAPED_LINE_ENDS = ["\\\r\n", "\\\n", "\\\r", "\\\f"];

const rule_ranges = (rule: GrammarRule): [number, number][] => {
  if (!rule.range) return [];
  const pairs = (Array.isArray(rule.range[0]) ? rule.range : [rule.range]) as [
    string | number,
    string | number,
  ][];
  return pairs.map(([start, end]) => [
    typeof start === "string" ? start.charCodeAt(0) : start,
    typeof end === "string" ? end.charCodeAt(0) : end,
  ]);
};
const moves = (rule: GrammarRule | undefined) =>
  rule !== undefined && (rule.state !== undefined || rule.exit === true);

// the rule a look-ahead state reads each ASCII character with, as the compiler
// maps them: the first rule for a character wins, then the fallback. a pattern
// longer than one character claims its first character too
const readers = (rules: GrammarRule[]) => {
  const reader: (GrammarRule | undefined)[] = Array(128);
  const starts = new Set<number>();
  for (const rule of rules) {
    const matches = rule.match === undefined ? [] : [rule.match].flat();
    for (const text of matches) {
      if (typeof text !== "string") throw new Error("sass: a look-ahead reads a character class");
      if (text.length > 1) starts.add(text.charCodeAt(0));
      else if (text.charCodeAt(0) < 128) reader[text.charCodeAt(0)] ??= rule;
    }
    for (const [start, end] of rule_ranges(rule)) {
      for (let code = start; code <= Math.min(end, 127); code++) reader[code] ??= rule;
    }
  }
  const any = rules.find((rule) => rule.any);
  for (let code = 0; code < 128; code++) reader[code] ??= any;
  return { reader, starts, any };
};

// a look-ahead state that passes `\` and the character after it, so an escaped
// character decides nothing. it moves past them with a sideways move, which
// keeps its stack as deep as where it started, however many escapes it reads:
// a character the state reads past costs no more than `\` before it, and a
// character it does something with, or `\`, reads with the `\` as one
// pattern. a hex escape takes every hex digit and the one space after them, a
// line end after `\` is no escape, and reads as `line_end` says, or as the
// state reads a line end
const escaping = (
  name: string,
  fallback_state: string,
  rules: GrammarRule[],
  line_end?: Partial<GrammarRule>,
): Record<string, GrammarState> => {
  const { reader, starts, any } = readers(rules);
  const wide = rules.filter((rule) => rule_ranges(rule).some(([, end]) => end >= 128));
  const passes_wide =
    wide.length === 0
      ? !moves(any)
      : !wide.some(moves) &&
        wide.some((rule) => rule_ranges(rule).some(([start, end]) => start <= 128 && end >= 65535));
  if (!passes_wide) {
    throw new Error(`sass: "${name}" does something with a character past ASCII`);
  }
  const acted_on = (code: number) => starts.has(code) || moves(reader[code]);
  // printable characters first, as an escape holds one more often
  const codes = [...Array(95).keys()].map((i) => i + 32).concat([...Array(32).keys(), 127]);
  const pairs = codes
    .filter(
      (code) =>
        code === 92 || (acted_on(code) && !/[\da-fA-F\n\r\f]/.test(String.fromCharCode(code))),
    )
    .map((code) => "\\" + String.fromCharCode(code));
  const read_line_end = reader[10];
  const after_line_end =
    line_end ??
    (moves(read_line_end)
      ? { state: read_line_end!.state, ...(read_line_end!.exit ? { exit: true } : {}) }
      : goto(name));
  return {
    [name]: probe(fallback_state, [
      on(pairs, goto(name)),
      on(ESCAPED_LINE_ENDS, after_line_end),
      on("\\", goto(`${name}_backslash`)),
      ...rules,
    ]),
    [`${name}_backslash`]: probe(fallback_state, [
      on("\\"),
      on(HEX, goto(`${name}_hex`)),
      fallback(goto(name)),
    ]),
    [`${name}_hex`]: probe(fallback_state, [
      on(HEX_ENDS, goto(name)),
      on(HEX),
      fallback(goto(name)),
    ]),
  };
};

// where a look-ahead that `\` starts reads on from, just after the `\`, as the
// one state it adds. a line end there decides as `line_end` says
const escape_start = (
  name: string,
  fallback_state: string,
  line_end: Partial<GrammarRule>,
): Record<string, GrammarState> => ({
  [`${name}_escape`]: probe(fallback_state, [
    on(LINE_END, line_end),
    on(HEX, goto(`${name}_hex`)),
    on(NOT_HEX_OR_LINE_END, enter(name)),
  ]),
});

// the look-ahead passes a comment in an interpolation, as the interpolation
// state reads it, so a `}` in the comment ends nothing
const comments_in = (name: string): GrammarRule[] => [
  on("/*", goto(`${name}_comment`)),
  on("//", goto(`${name}_line`)),
];
const comment_states = (name: string, fallback_state: string): Record<string, GrammarState> => ({
  [`${name}_comment`]: probe(fallback_state, [on("*/", goto(name))]),
  [`${name}_line`]: probe(fallback_state, [on(LINE_END, goto(name))]),
});

// the statement look-ahead's interpolation in a name, which goes back in
// `back` after its `}`. it ends at `*/` too, as a loud comment's does, and
// passes the comments and strings in it and one interpolation nested in it.
// `twice` is where `}` and a `}` after it lead, a selector at the top, where
// a name can not hold `}`
const interpolation_probe = (
  name: string,
  back: string,
  twice: Partial<GrammarRule> = enter("selector"),
  nested = true,
): Record<string, GrammarState> => ({
  ...escaping(name, "selector", [
    ...comments_in(name),
    on("}", goto(`${name}_end`)),
    on("*/", enter("selector")),
    ...(nested ? [on("#{", goto(`${name}_nested`))] : []),
    on('"', goto(`${name}_double_open`)),
    on("'", goto(`${name}_single_open`)),
  ]),
  [`${name}_end`]: then("selector", "}", back, twice),
  ...comment_states(name, "selector"),
  ...probe_string(`${name}_double`, "selector", '"', name),
  ...probe_string(`${name}_single`, "selector", "'", name),
  ...(nested
    ? {
        ...interpolation_probe(`${name}_nested`, name, goto(`${name}_closed`), false),
        // both interpolations closed, so a third `}` makes a selector
        [`${name}_closed`]: probe("selector", [on("}", enter("selector")), fallback(goto(back))]),
      }
    : {}),
});

// a word as a keyword, and the same word with a dash after it as a name, as
// core's word boundary lets a dash follow
const dashed = (words: string[]) => words.map((word) => `${word}-`);

const LINE_COMMENT = match("//", TOKENS.comment, enter("line_comment"));
const BLOCK_COMMENT = match("/*", TOKENS.comment, enter("block_comment"));
const COMMENTS = [LINE_COMMENT, BLOCK_COMMENT];
const STRINGS = [
  match('"', TOKENS.string, enter("string_double")),
  match("'", TOKENS.string, enter("string_single")),
];
const INTERPOLATION = match("#{", TOKENS.punctuation, enter("interpolation"));
// `url` in any case, as dart-sass reads it
const URL_NAMES = ["url", "urL", "uRl", "uRL", "Url", "UrL", "URl", "URL"];
const URL_OPENERS = URL_NAMES.map((name) => `${name}(`);
const URL = on(URL_OPENERS, enter("url_probe"));
const NUMBERS = [
  match(DIGIT, TOKENS.number, enter("number")),
  match(DECIMALS, TOKENS.number, enter("fraction")),
];

const name_state = (token: string): GrammarState => ({
  rules: [match(NAME, token), INTERPOLATION, escape(token), fallback(leave())],
});
// a name with no interpolation, in an expression
const word_state = (token: string): GrammarState => ({
  rules: [match(NAME, token), escape(token), fallback(leave())],
});

const string_body = (quote: string): GrammarState => ({
  rules: [
    match("\\\r\n", TOKENS.string_escape),
    match("\\", TOKENS.string_escape, enter("string_escape")),
    match(quote, TOKENS.string, leave()),
    match("#{", TOKENS.punctuation, enter("interpolation")),
    on(LINE_END, leave()),
    fallback({ token: TOKENS.string }),
  ],
});

// the statement look-ahead's string in an interpolation, in a string, in a
// url or in the text after a colon: `back` reads the quote that opens it in
// `${name}_open`, a quote closes it and goes back in `${name}_close`, a line
// end ends it as the string state ends it, and `\` before a line end goes on
// with the string
const probe_string = (
  name: string,
  fallback_state: string,
  quote: string,
  back: string,
  interpolation?: string | Partial<GrammarRule>,
): Record<string, GrammarState> => ({
  ...escaping(
    name,
    fallback_state,
    [
      on(quote, goto(`${name}_close`)),
      on(LINE_END, goto(back)),
      ...(interpolation === undefined
        ? []
        : [on("#{", typeof interpolation === "string" ? goto(interpolation) : interpolation)]),
    ],
    goto(name),
  ),
  [`${name}_open`]: then(fallback_state, quote, name, goto(back)),
  [`${name}_close`]: then(fallback_state, quote, back, goto(name)),
});

const NAME_BUT_HEX = [
  "-",
  "_",
  range([
    ["g", "z"],
    ["G", "Z"],
  ]),
  NON_ASCII,
  "\\",
  "#{",
];
const hash_states = (): Record<string, GrammarState> => {
  const decide = (digits: number) => ([3, 4, 6, 8].includes(digits) ? "hash_color" : "hash_word");
  const states: Record<string, GrammarState> = {
    hash: probe("hash_color", [
      on(DIGIT, enter("hash_color")),
      on(HEX, enter("hash_1")),
      on(NAME_BUT_HEX, enter("hash_word")),
      fallback(enter("hash_color")),
    ]),
  };
  for (let digits = 1; digits <= 8; digits++) {
    states[`hash_${digits}`] = probe(decide(digits), [
      on(HEX, enter(digits < 8 ? `hash_${digits + 1}` : "hash_word")),
      on(NAME_BUT_HEX, enter("hash_word")),
      fallback(enter(decide(digits))),
    ]);
  }
  return states;
};

// one character at a time, so the digits after the point join the number. a
// name after it is its unit, as dart-sass's _number reads it
const number_state = (point: GrammarRule[]): GrammarState => ({
  rules: [
    match(DIGIT, TOKENS.number),
    ...point,
    match(EXPONENTS, TOKENS.number),
    match("%", TOKENS.unit, goto("operand_end")),
    match(["_", LETTER, NON_ASCII], TOKENS.unit, goto("unit")),
    on("\\", goto("unit")),
    on("-", enter("number_minus")),
    fallback(leave()),
  ],
});

// a declaration's name, and the spaces and comments between it and its colon
const declared_name = (token: string, gap_state: string): GrammarState => ({
  rules: [match(NAME, token), INTERPOLATION, escape(token), fallback(goto(gap_state))],
});

const gap = (value_state: string): GrammarState => ({
  rules: [
    on(BLANK),
    ...COMMENTS,
    match(":", TOKENS.punctuation, goto(value_state)),
    fallback(leave()),
  ],
});

// the indentation the grammar counts, in spaces or tabs, an even number. a
// line indented deeper counts as indented this far
const MAX_INDENT = 64;
const indents = [...Array(MAX_INDENT + 1).keys()];
const deeper = (column: number) => Math.min(column + 1, MAX_INDENT);

// every character but a line end
const NOT_LINE_END = range([
  [0, 9],
  [11, 11],
  [14, 65535],
]);

const VALUE_WORDS = ["true", "false", "null", "and", "or", "not"];
const LOOP_WORDS = ["in", "from", "through", "to"];
const OPERATORS = ["+", "*", "/", "%", "<", ">", "="];
const LONG_OPERATORS = ["==", "!=", "<=", ">=", "..."];

// SassScript, `sass` false for a custom property's value, which Sass keeps
// as written but for interpolation. `operand` is where an operator goes, so a
// value whose line ends after one goes on on the next line
const expression = (
  sass: boolean,
  words: GrammarRule[] = [],
  operand?: string,
  minus = "minus_probe",
): GrammarRule[] => [
  on(SPACE),
  ...(sass ? COMMENTS : [BLOCK_COMMENT]),
  ...STRINGS,
  INTERPOLATION,
  match(
    "$",
    sass ? TOKENS.variable : TOKENS.identifier,
    enter(sass ? "variable_ref" : "custom_word"),
  ),
  match(LONG_OPERATORS, TOKENS.operator, operand ? goto(operand) : {}),
  match("!", TOKENS.keyword, enter("flag")),
  on("#", enter("hash")),
  URL,
  match(["U+", "u+"], TOKENS.number, enter("unicode_range")),
  ...words,
  keyword(["true", "false"], {}, TOKENS.boolean),
  keyword(["null"], {}, TOKENS.constant),
  keyword(["and", "or", "not"], operand ? goto(operand) : {}),
  on(dashed(VALUE_WORDS), enter("word_probe")),
  on(START, enter("word_probe")),
  on("-", enter(minus)),
  ...NUMBERS,
  match("(", TOKENS.punctuation, enter(sass ? "parens" : "custom_parens")),
  match("[", TOKENS.punctuation, enter(sass ? "brackets" : "custom_brackets")),
  match([")", "]", ",", ":", ".", "{", "}"], TOKENS.punctuation),
  match(OPERATORS, TOKENS.operator, operand ? goto(operand) : {}),
  match("&", TOKENS.selector),
  on("\\", enter("word_probe_escape")),
];

// a statement ends at its line end, and at `;`, which may end a line
const ENDS_ON_LINE = [on(LINE_END, leave()), match(";", TOKENS.punctuation, leave())];
// where a statement can not end yet, line ends, spaces and comments come
// before what goes on
const before = (next: string): GrammarState => ({
  rules: [on(SPACE), ...COMMENTS, fallback(goto(next))],
});

const selector_parts = (): GrammarRule[] => [
  on(SPACE),
  ...COMMENTS,
  ...STRINGS,
  match("#{", TOKENS.punctuation, enter("parent_interpolation")),
  match("&", TOKENS.selector, enter("parent_suffix")),
  match([".", "%"], TOKENS.selector_class, enter("class_name")),
  match("#", TOKENS.selector_id, enter("id_name")),
  match(["::", ":"], TOKENS.selector_pseudo, enter("pseudo_start")),
  match("[", TOKENS.punctuation, enter("attribute")),
  match([">", "+", "~", "|"], TOKENS.operator),
  match([",", "{", "}", ")", "]"], TOKENS.punctuation),
  match("*", TOKENS.selector),
  match("!", TOKENS.keyword, enter("flag")),
  match(DIGIT, TOKENS.number, enter("number")),
  URL,
  match(["-", ...START], TOKENS.selector, enter("element_name")),
  match("\\", TOKENS.selector, enter("escape_element")),
];

const AT_RULES = [
  keyword(["@use", "@forward"], enter("module_start")),
  keyword(["@mixin", "@function"], enter("callable_start")),
  keyword(["@include"], enter("include_start")),
  keyword(
    ["@if", "@elseif", "@while", "@return", "@debug", "@warn", "@error"],
    enter("value_start"),
  ),
  keyword(["@content"], enter("value")),
  keyword(["@else"], enter("else_prelude")),
  keyword(["@each", "@for"], enter("loop_head")),
  keyword(["@extend"], enter("extend_start")),
  keyword(["@at-root"], enter("at_root_prelude")),
  keyword(["@import"], enter("import_prelude")),
  match("@", TOKENS.keyword, enter("at_name")),
];

// what a statement at the top level and one in a block start with alike
const STATEMENTS = [
  on(LINE_END, goto("line_0")),
  on(BLANK),
  ...COMMENTS,
  match(";", TOKENS.punctuation),
  match(["{", "}", ")", "]"], TOKENS.punctuation),
  ...STRINGS,
  ...AT_RULES,
  match("$", TOKENS.variable, enter("variable_name")),
  // `=` declares a mixin and `+` before a name includes one
  match("=", TOKENS.keyword, enter("callable_start")),
  on("+", enter("plus_probe")),
  // `\` before a statement makes it a style rule
  match("\\", TOKENS.punctuation, enter("selector")),
  on(["&", "%", "[", ">", "~", "|", ",", DIGIT], enter("selector_probe")),
];
// what may start a selector, or a declaration with a property hack before
// its name in a block, as dart-sass's _lookingAtPotentialPropertyHack reads it
const HACKS = ["*", ".", "#", ":"];

// two blanks of indentation, which a sideways move reads past where one
// blank would be read again in the state it goes to
const BLANK_PAIRS = BLANK.flatMap((a) => BLANK.map((b) => a + b));

// a line's indentation, counted a state a column, two blanks at a time. one
// blank left before the line's text goes to `${name}_odd`, which reads it in
// a loop, so its column is one more. `starts` says what a line at a column
// starts with
const indentation = (
  column: number,
  starts: (column: number) => GrammarRule[],
): Record<string, GrammarState> => ({
  [`line_${column}`]: {
    rules: [
      on(BLANK_PAIRS, goto(`line_${deeper(deeper(column))}`)),
      column === MAX_INDENT ? on(BLANK) : on(BLANK, goto(`line_${column}_odd`)),
      ...starts(column),
    ],
  },
  ...(column === MAX_INDENT
    ? {}
    : { [`line_${column}_odd`]: { rules: [on(BLANK), ...starts(column + 1)] } }),
});
const line_starts = (column: number): GrammarRule[] => [
  column === 0 ? on(LINE_END) : on(LINE_END, goto("line_0")),
  match("//", TOKENS.comment, goto(`silent_${column}`)),
  match("/*", TOKENS.comment, goto(`loud_${column}`)),
  fallback(goto(column === 0 ? "stylesheet" : "block")),
];

// a comment that starts a line goes on over the lines indented deeper than
// it, as dart-sass's _silentComment and _loudComment read them. at a line
// end the comment looks ahead: past blank lines, a line indented more than
// `column` goes on with the comment, any other ends it. a comment that
// starts past the counted columns ends at its line end, as the grammar can
// not tell a line deeper than it. after a loud comment's `*/`, dart-sass
// skips spaces and comments over the same lines, so the rest of them reads
// as a silent comment's text
const comment_lines = (column: number): Record<string, GrammarState> => {
  const end = column === MAX_INDENT ? goto("line_0") : goto(`comment_end_${column}`);
  const lines: Record<string, GrammarState> = {
    [`silent_${column}`]: { rules: [match(NOT_LINE_END, TOKENS.comment), fallback(end)] },
    [`loud_${column}`]: {
      rules: [
        match("*/", TOKENS.comment, goto(`silent_${column}`)),
        match("#{", TOKENS.punctuation, enter("interpolation")),
        match(NOT_LINE_END, TOKENS.comment),
        fallback(end),
      ],
    },
  };
  return column === MAX_INDENT ? lines : { ...lines, ...comment_look_ahead(column) };
};
const comment_look_ahead = (column: number): Record<string, GrammarState> => ({
  // the look-ahead counts the next line's indentation down from `column`, two
  // blanks at a time, and a blank line comes back here to count the line
  // after it
  [`comment_end_${column}`]: probe("line_0", [on(LINE_END, enter(`indent_left_${column}`))]),
  [`indent_left_${column}`]: probe("line_0", [
    on(BLANK_PAIRS, goto(column >= 2 ? `indent_left_${column - 2}` : "indent_past")),
    on(BLANK, goto(column === 0 ? "indent_past" : "indent_last")),
    on(LINE_END, leave()),
    fallback(goto("line_0")),
  ]),
});

// a custom property's nest keeps its `;` and its braces, a `}` it does not
// open gives the end back
const CUSTOM_NEST = [
  match(";", TOKENS.punctuation),
  match("{", TOKENS.punctuation, enter("custom_braces")),
  on("}", leave()),
];

// `-` before a digit is a sign, before `-` a custom property name and before a
// name part of it. before anything else it is an operator, which `operator`
// reads
const minus_states = (
  name: string,
  operator: Partial<GrammarRule>,
  fallback_state: string,
): Record<string, GrammarState> => ({
  [name]: probe(fallback_state, [
    on([DIGIT, ...DECIMALS], enter("negative_number")),
    on("-", enter("dashed_name")),
    on(["_", LETTER, NON_ASCII, "\\"], goto("word_probe")),
    fallback(operator),
  ]),
});

export default define_grammar({
  name: "sass",
  states: {
    start: { rules: [fallback(goto("line_0"))] },

    // -----------------------------------------------------------------
    // lines
    // -----------------------------------------------------------------
    ...Object.assign(
      {},
      ...indents
        .filter((column) => column % 2 === 0)
        .map((column) => indentation(column, line_starts)),
    ),
    ...Object.assign({}, ...indents.map(comment_lines)),
    // one blank before the line's text, at least one column short
    indent_last: probe("line_0", [on(BLANK), on(LINE_END, leave()), fallback(goto("line_0"))]),
    indent_past: probe("line_0", [
      on(BLANK),
      on(LINE_END, leave()),
      fallback(enter("comment_goes_on")),
    ]),
    // the line end, the blank lines and the indentation before the comment
    // goes on
    comment_goes_on: { rules: [on(SPACE), fallback(leave())] },

    // the top level holds style rules, not declarations, as dart-sass reads
    // it (_variableDeclarationOrStyleRule), so it looks ahead no further than
    // a name
    stylesheet: {
      rules: [
        ...STATEMENTS,
        on([...HACKS, "#{"], enter("selector_probe")),
        on(["-", ...START], enter("stylesheet_name")),
      ],
    },
    // `ns.$var:` sets a module variable, whose namespace is a name, escapes
    // and all, any other name starts a selector
    ...escaping("stylesheet_name", "selector", [
      on(NAME),
      on(".$", enter("module_variable")),
      fallback(enter("selector")),
    ]),

    // an indented line, where a statement is a declaration or a style rule
    block: {
      rules: [
        ...STATEMENTS,
        on(HACKS, enter("statement_hack")),
        on("#{", enter("statement_interpolation")),
        on("--", enter("custom_probe")),
        on(["-", ...START], enter("statement_plain_name")),
      ],
    },

    // `+` and a name includes a mixin, as dart-sass's lookingAtIdentifier
    // reads the name, `+` before anything else is a combinator
    // reads the statement again as a selector
    selector_probe: probe("selector", [fallback(enter("selector"))]),
    plus_probe: probe("selector", [
      on(["_", LETTER, NON_ASCII, "\\"], enter("include_shorthand")),
      on("-", goto("plus_dash")),
      fallback(enter("selector")),
    ]),
    plus_dash: then("selector", "-", "plus_dash_name", enter("include_shorthand")),
    plus_dash_name: probe("selector", [
      on(["_", LETTER, NON_ASCII, "\\"], enter("include_shorthand")),
      fallback(enter("selector")),
    ]),
    include_shorthand: { rules: [match("+", TOKENS.keyword, goto("include_start"))] },

    // -----------------------------------------------------------------
    // the statement look-ahead, a declaration or a selector
    // -----------------------------------------------------------------
    // `*`, `.`, `#` or `:` and a name after it, with spaces and comments between
    // them, is a declaration as a name is, as dart-sass's
    // _lookingAtPotentialPropertyHack reads it
    statement_hack: probe("selector", [
      on(BLANK),
      on("/*", goto("statement_hack_comment")),
      on(["_", LETTER, NON_ASCII, "\\"], goto("statement_name")),
      on("#{", goto("statement_interpolation")),
      on("-", enter("statement_hack_dash")),
      fallback(enter("selector")),
    ]),
    statement_hack_dash: probe("selector", [
      on(["-", "_", LETTER, NON_ASCII, "\\"], goto("statement_name")),
      on("#{", goto("statement_interpolation")),
      fallback(enter("selector")),
    ]),
    statement_hack_comment: probe("selector", [on("*/", goto("statement_hack"))]),
    // `ns.$var:` sets a module variable, whose namespace is a name, escapes
    // and all, so a hack or an interpolation before `.$` makes no namespace
    ...escaping(
      "statement_plain_name",
      "selector",
      [on(NAME), on(".$", enter("module_variable")), fallback(goto("statement_name"))],
      enter("selector"),
    ),
    ...escaping(
      "statement_name",
      "selector",
      [
        on(NAME),
        on("#{", goto("statement_interpolation")),
        on(BLANK, goto("statement_gap")),
        on("/*", goto("statement_gap_comment")),
        on("::", enter("selector")),
        on(":", enter("statement_colon")),
        fallback(enter("selector")),
      ],
      enter("selector"),
    ),
    ...interpolation_probe("statement_interpolation", "statement_name"),
    statement_gap: probe("selector", [
      on(BLANK),
      on("/*", goto("statement_gap_comment")),
      on("::", enter("selector")),
      on(":", enter("statement_colon")),
      fallback(enter("selector")),
    ]),
    statement_gap_comment: probe("selector", [on("*/", goto("statement_gap"))]),
    // after the colon, a name or `#{` with no space before it makes a
    // selector, as `foo:bar` always is one in the indented syntax, and
    // anything else a declaration
    statement_colon: probe("property", [
      on(["_", LETTER, NON_ASCII, "\\", "#{"], enter("selector")),
      on("-", enter("statement_colon_dash")),
      fallback(enter("property")),
    ]),
    statement_colon_dash: probe("property", [
      on(["-", "_", LETTER, NON_ASCII, "\\", "#{"], enter("selector")),
      fallback(enter("property")),
    ]),

    // `--` and a name is a custom property before a colon, and a selector
    // before anything else, as dart-sass reads it
    ...escaping(
      "custom_probe",
      "selector",
      [
        on(NAME),
        on("#{", goto("custom_probe_interpolation")),
        on(BLANK, goto("custom_probe_gap")),
        on("/*", goto("custom_probe_gap_comment")),
        on(":", enter("custom_start")),
        fallback(enter("selector")),
      ],
      enter("selector"),
    ),
    ...interpolation_probe("custom_probe_interpolation", "custom_probe"),
    custom_probe_gap: probe("selector", [
      on(BLANK),
      on("/*", goto("custom_probe_gap_comment")),
      on(":", enter("custom_start")),
      fallback(enter("selector")),
    ]),
    custom_probe_gap_comment: probe("selector", [on("*/", goto("custom_probe_gap"))]),

    // -----------------------------------------------------------------
    // declarations
    // -----------------------------------------------------------------
    // a property hack's sign styles as part of the name, and spaces and
    // comments may come after it, as _lookingAtPotentialPropertyHack reads it
    property: {
      rules: [
        match("#{", TOKENS.punctuation, goto("property_interpolation")),
        match(HACKS, TOKENS.property, goto("property_hack_gap")),
        fallback(goto("property_name")),
      ],
    },
    // an interpolation that starts the name, which goes on after it
    property_interpolation: {
      rules: [
        match("}", TOKENS.punctuation, goto("property_name")),
        on("*/", leave()),
        ...expression(true),
      ],
    },
    property_hack_gap: { rules: [on(BLANK), BLOCK_COMMENT, fallback(goto("property_name"))] },
    property_name: {
      rules: [
        match([...NAME, "*", ".", "#"], TOKENS.property),
        INTERPOLATION,
        escape(TOKENS.property),
        fallback(goto("property_gap")),
      ],
    },
    property_gap: gap("value"),
    // a variable's name, and the line ends, spaces and comments before its
    // colon and after it, as dart-sass's variableDeclarationWithoutNamespace
    // reads them
    variable_name: {
      rules: [
        match(NAME, TOKENS.variable),
        escape(TOKENS.variable),
        fallback(goto("variable_gap")),
      ],
    },
    variable_gap: {
      rules: [
        on(SPACE),
        ...COMMENTS,
        match(":", TOKENS.punctuation, goto("value_start")),
        fallback(leave()),
      ],
    },
    custom_start: { rules: [match("--", TOKENS.css_variable, goto("custom_name"))] },
    custom_name: declared_name(TOKENS.css_variable, "custom_gap"),
    custom_gap: gap("custom_value"),
    module_variable: {
      rules: [
        match(NAME, TOKENS.namespace),
        escape(TOKENS.namespace),
        match(".", TOKENS.punctuation),
        match("$", TOKENS.variable, goto("variable_name")),
        fallback(leave()),
      ],
    },
    // a value ends at its line end, but after an operator, where it goes on
    value: {
      rules: [...ENDS_ON_LINE, ...expression(true, [], "value_start", "value_minus_probe")],
    },
    value_start: before("value"),
    custom_value: {
      rules: [
        ...ENDS_ON_LINE,
        match("{", TOKENS.punctuation, enter("custom_braces")),
        ...expression(false),
      ],
    },
    // a line end, `;` or a brace in parens, brackets or braces is part of the
    // value, as dart-sass ends the value only outside every bracket
    custom_braces: {
      rules: [
        match("}", TOKENS.punctuation, leave()),
        match("{", TOKENS.punctuation, enter("custom_braces")),
        match(";", TOKENS.punctuation),
        ...expression(false),
      ],
    },
    custom_parens: {
      rules: [match(")", TOKENS.punctuation, leave()), ...CUSTOM_NEST, ...expression(false)],
    },
    custom_brackets: {
      rules: [match("]", TOKENS.punctuation, leave()), ...CUSTOM_NEST, ...expression(false)],
    },

    // -----------------------------------------------------------------
    // expressions
    // -----------------------------------------------------------------
    // a line end in parens, brackets or an interpolation is a space
    parens: {
      rules: [match(")", TOKENS.punctuation, goto("operand_end")), ...expression(true)],
    },
    brackets: {
      rules: [match("]", TOKENS.punctuation, goto("operand_end")), ...expression(true)],
    },
    // a loud comment's interpolation also ends at the comment's end
    interpolation: {
      rules: [match("}", TOKENS.punctuation, leave()), on("*/", leave()), ...expression(true)],
    },
    variable_ref: word_state(TOKENS.variable),
    // Sass keeps `$b` in a custom property's value as written, so it reads as
    // one plain word like the others there
    custom_word: word_state(TOKENS.identifier),
    // spaces, comments and line ends may come between `!` and `important`,
    // as dart-sass's _importantExpression reads it. a line end goes on only
    // where `important`, `IMPORTANT` or `Important` follows it past spaces
    // and comments, else it ends the statement
    flag: {
      rules: [
        on(BLANK),
        ...COMMENTS,
        match(LETTER, TOKENS.keyword, goto("flag_word")),
        on(LINE_END, goto("flag_line_end")),
        fallback(leave()),
      ],
    },
    // the probe is entered sideways, so at the input's end its fallback goes
    // on above `flag`. only spaces and comments are left then, which
    // `flag_rest` reads to the end with no look-ahead, so none is read twice
    flag_line_end: probe("flag_rest", [
      on(SPACE),
      on("/*", goto("flag_line_end_comment")),
      on("//", goto("flag_line_end_line")),
      { match: ["important", "IMPORTANT", "Important"], boundary: true, ...goto("flag_lines") },
      fallback(goto("operand_done")),
    ]),
    flag_line_end_comment: probe("flag_rest", [on("*/", goto("flag_line_end"))]),
    flag_line_end_line: probe("flag_rest", [on(LINE_END, goto("flag_line_end"))]),
    flag_lines: {
      rules: [
        on(SPACE),
        ...COMMENTS,
        match(LETTER, TOKENS.keyword, goto("flag_word")),
        fallback(leave()),
      ],
    },
    flag_rest: { rules: [on(SPACE), ...COMMENTS, fallback(leave())] },
    flag_word: { rules: [match(LETTER, TOKENS.keyword), fallback(leave())] },
    // `#` and a name, as dart-sass's _hashExpression reads it: a digit after
    // `#` starts a hex color, and a name is one when it is three, four, six
    // or eight hex digits, else an unquoted string. the look-ahead counts the
    // digits a state each, so it adds no more than eight states
    ...hash_states(),
    hash_color: { rules: [match("#", TOKENS.number, goto("hex_color"))] },
    hex_color: { rules: [match(HEX, TOKENS.number), fallback(leave())] },
    hash_word: { rules: [match("#", TOKENS.identifier, goto("hash_name"))] },
    hash_name: name_state(TOKENS.identifier),
    number: number_state([match(".", TOKENS.number, goto("fraction"))]),
    fraction: number_state([]),
    unit: {
      rules: [
        match(["_", ALNUM, NON_ASCII], TOKENS.unit),
        escape(TOKENS.unit),
        on("-", enter("unit_minus")),
        fallback(leave()),
      ],
    },
    // after a number's `%` or a closing paren or bracket
    operand_end: { rules: [on("-", enter("operand_minus")), fallback(leave())] },
    // `-` right after a number and before a digit is subtraction, as `1-2` is
    // in the Sass docs, before a name it starts the unit, before anything else
    // it starts what follows
    number_minus: probe("minus_operator", [
      on([DIGIT, ...DECIMALS], goto("minus_operator")),
      on(["_", LETTER, NON_ASCII, "\\"], goto("unit_dash")),
      fallback(goto("number_done")),
    ]),
    // a unit's `-` before a digit or `.` ends it, as in `1px-2`
    unit_minus: probe("unit_dash", [
      on([DIGIT, "."], goto("minus_operator")),
      fallback(goto("unit_dash")),
    ]),
    unit_dash: { rules: [match("-", TOKENS.unit, goto("unit"))] },
    // `-` right after an operand and before a digit is subtraction
    operand_minus: probe("minus_operator", [
      on([DIGIT, ...DECIMALS], goto("minus_operator")),
      fallback(goto("number_done")),
    ]),
    number_done: { rules: [fallback(leave())] },
    operand_done: { rules: [fallback(leave())] },
    // `U+0025-00FF` and `U+4??`, as dart-sass's _unicodeRange reads them
    unicode_range: {
      rules: [
        match([HEX, "?"], TOKENS.number),
        match("-", TOKENS.number, goto("unicode_range_end")),
        fallback(leave()),
      ],
    },
    unicode_range_end: { rules: [match(HEX, TOKENS.number), fallback(leave())] },

    // a name in an expression: function before `(`, namespace before `.` and
    // a name, property before `:`. a line end ends the look-ahead, as it may
    // end the statement
    ...escaping(
      "word_probe",
      "word_plain",
      [
        on(NAME),
        on("(", enter("word_function")),
        on(".", enter("word_dot")),
        on(BLANK, goto("word_gap")),
        on(":", enter("word_key")),
        fallback(enter("word_plain")),
      ],
      enter("word_plain"),
    ),
    ...escape_start("word_probe", "word_plain", enter("word_plain")),
    word_dot: probe("word_plain", [
      on(["$", "_", LETTER, NON_ASCII], enter("word_namespace")),
      fallback(enter("word_plain")),
    ]),
    word_gap: probe("word_plain", [
      on(BLANK),
      on(":", enter("word_key")),
      fallback(enter("word_plain")),
    ]),
    word_function: word_state(TOKENS.function),
    word_namespace: word_state(TOKENS.namespace),
    word_key: word_state(TOKENS.property),
    word_plain: word_state(TOKENS.identifier),

    // `-` before a digit is a sign, before `-` a custom property name, before
    // a name part of it, else an operator
    ...minus_states("minus_probe", enter("minus_operator"), "minus_operator"),
    // in a value, the operator lets the value go on after a line end
    ...minus_states("value_minus_probe", goto("value_minus"), "value_minus"),
    negative_number: { rules: [match("-", TOKENS.number, goto("number"))] },
    minus_operator: { rules: [match("-", TOKENS.operator, leave())] },
    value_minus: { rules: [match("-", TOKENS.operator, goto("value_start"))] },
    dashed_name: name_state(TOKENS.css_variable),

    // `url(` with contents a url may hold is a url, else a function call. the
    // spaces after `(` start nothing, as _tryUrlContents skips them
    url_probe: probe("url_literal", [on(SPACE), fallback(goto("url_contents"))]),
    ...escaping("url_contents", "url_literal", [
      on(SPACE, goto("url_gap")),
      on(")", enter("url_literal")),
      on(["{", "}"], enter("url_literal")),
      on("#{", goto("url_probe_interpolation")),
      on(['"', "'", "$", "("], enter("word_function")),
    ]),
    // a url in the interpolation has its own look-ahead, so this one stops
    // there, and a url holding one reads as a url
    ...escaping("url_probe_interpolation", "url_literal", [
      ...comments_in("url_probe_interpolation"),
      on("}", goto("url_probe_interpolation_end")),
      on("*/", goto("url_contents")),
      on(URL_OPENERS, enter("url_literal")),
      on('"', goto("url_probe_interpolation_double_open")),
      on("'", goto("url_probe_interpolation_single_open")),
    ]),
    url_probe_interpolation_end: then("url_literal", "}", "url_contents", enter("url_literal")),
    ...comment_states("url_probe_interpolation", "url_literal"),
    ...probe_string(
      "url_probe_interpolation_double",
      "url_literal",
      '"',
      "url_probe_interpolation",
      enter("url_literal"),
    ),
    ...probe_string(
      "url_probe_interpolation_single",
      "url_literal",
      "'",
      "url_probe_interpolation",
      enter("url_literal"),
    ),
    url_gap: probe("url_literal", [
      on(SPACE),
      on(")", enter("url_literal")),
      fallback(enter("word_function")),
    ]),
    url_literal: {
      rules: [
        match(URL_NAMES, TOKENS.function),
        match("(", TOKENS.punctuation, goto("url_body")),
        fallback(leave()),
      ],
    },
    url_body: {
      rules: [
        match(")", TOKENS.punctuation, leave()),
        match("#{", TOKENS.punctuation, enter("interpolation")),
        escape(TOKENS.string),
        on(["{", "}"], leave()),
        on(SPACE),
        fallback({ token: TOKENS.string }),
      ],
    },

    // -----------------------------------------------------------------
    // selectors
    // -----------------------------------------------------------------
    // a selector whose line ends after a comma goes on on the next line, as
    // dart-sass's styleRuleSelector reads it
    selector: {
      rules: [
        ...ENDS_ON_LINE,
        match(",", TOKENS.punctuation, goto("selector_comma")),
        ...selector_parts(),
      ],
    },
    selector_comma: before("selector"),
    // `@extend`'s selector ends at its line end, a comma or not
    extend_selector: { rules: [...ENDS_ON_LINE, ...selector_parts()] },
    pseudo_args: {
      rules: [
        match(")", TOKENS.punctuation, leave()),
        match("(", TOKENS.punctuation, enter("pseudo_args")),
        match(["-", "+"], TOKENS.operator),
        ...selector_parts(),
      ],
    },
    parent_suffix: name_state(TOKENS.selector_class),
    // `#{&}` is the parent selector too, so a suffix after it is a class as
    // after `&`. any other interpolation reads on as one
    parent_interpolation: {
      rules: [
        on(SPACE),
        match("&", TOKENS.selector, goto("parent_interpolation_end")),
        fallback(goto("interpolation")),
      ],
    },
    parent_interpolation_end: {
      rules: [
        on(SPACE),
        match("}", TOKENS.punctuation, goto("parent_suffix")),
        fallback(goto("interpolation")),
      ],
    },
    class_name: name_state(TOKENS.selector_class),
    id_name: name_state(TOKENS.selector_id),
    element_name: name_state(TOKENS.selector),
    // dart-sass reads a url wherever a name may start in a selector
    pseudo_start: { rules: [URL, fallback(goto("pseudo_name"))] },
    pseudo_name: {
      rules: [
        match(NAME, TOKENS.selector_pseudo),
        INTERPOLATION,
        escape(TOKENS.selector_pseudo),
        match("(", TOKENS.punctuation, goto("pseudo_args")),
        fallback(leave()),
      ],
    },
    attribute: {
      rules: [
        match("]", TOKENS.punctuation, leave()),
        on(SPACE),
        ...COMMENTS,
        ...STRINGS,
        INTERPOLATION,
        match(["~=", "|=", "^=", "$=", "*=", "="], TOKENS.operator),
        match(NAME, TOKENS.attribute),
        escape(TOKENS.attribute),
      ],
    },

    // -----------------------------------------------------------------
    // at-rules
    // -----------------------------------------------------------------
    // a line end goes on where the rule can not end yet: after `@use` or
    // `@forward`, `as`, `with`, `show`, `hide` and a comma
    module_start: before("module_prelude"),
    module_prelude: {
      rules: [
        ...ENDS_ON_LINE,
        on(BLANK),
        ...COMMENTS,
        ...STRINGS,
        INTERPOLATION,
        escape(TOKENS.function),
        keyword(["as"], enter("as_gap")),
        keyword(["with", "show", "hide"], goto("module_start")),
        match(dashed(["as", "with", "show", "hide"]), TOKENS.function, enter("word_function")),
        match("(", TOKENS.punctuation, enter("parens")),
        match("$", TOKENS.variable, enter("variable_ref")),
        match(["-", ...START], TOKENS.function, enter("word_function")),
        match(",", TOKENS.punctuation, goto("module_start")),
      ],
    },
    as_gap: {
      rules: [
        on(SPACE),
        ...COMMENTS,
        match("*", TOKENS.operator, leave()),
        match(["-", ...START], TOKENS.namespace, goto("as_name")),
        fallback(leave()),
      ],
    },
    as_name: {
      rules: [
        match(NAME, TOKENS.namespace),
        escape(TOKENS.namespace),
        match("*", TOKENS.operator, leave()),
        fallback(leave()),
      ],
    },
    callable_start: before("callable_prelude"),
    callable_prelude: {
      rules: [
        ...ENDS_ON_LINE,
        on(BLANK),
        ...COMMENTS,
        ...STRINGS,
        INTERPOLATION,
        escape(TOKENS.function),
        match("(", TOKENS.punctuation, enter("parens")),
        match(["-", ...START], TOKENS.function, enter("word_function")),
      ],
    },
    include_start: before("include_prelude"),
    include_prelude: {
      rules: [
        ...ENDS_ON_LINE,
        on(BLANK),
        ...COMMENTS,
        ...STRINGS,
        INTERPOLATION,
        escape(TOKENS.function),
        match("(", TOKENS.punctuation, enter("parens")),
        keyword(["using"], goto("include_start")),
        match(".", TOKENS.punctuation),
        on(["-", ...START], enter("include_probe")),
      ],
    },
    // an included mixin's name, or the namespace before it
    ...escaping(
      "include_probe",
      "word_function",
      [on(NAME), on(".", enter("word_namespace")), fallback(enter("word_function"))],
      enter("word_function"),
    ),
    else_prelude: {
      rules: [
        ...ENDS_ON_LINE,
        on(BLANK),
        ...COMMENTS,
        keyword(["if"], goto("value_start")),
        fallback(goto("value")),
      ],
    },
    // `@each` and `@for` go on past line ends up to `in`, `to` or `through`
    loop_head: {
      rules: [
        keyword(["in", "to", "through"], goto("value_start")),
        keyword(["from"]),
        ...expression(true, [on(dashed(LOOP_WORDS), enter("word_probe"))]),
      ],
    },
    extend_start: before("extend_selector"),
    at_root_prelude: {
      rules: [
        ...ENDS_ON_LINE,
        on(BLANK),
        ...COMMENTS,
        match("(", TOKENS.punctuation, enter("parens")),
        fallback(goto("selector")),
      ],
    },
    // the indented syntax reads an `@import` url with no quotes to a comma or
    // the line end, as dart-sass's importArgument does, and a quoted url or a
    // `url()` with a media query after it, whose commas are the query's
    import_prelude: {
      rules: [
        ...ENDS_ON_LINE,
        on(BLANK),
        ...COMMENTS,
        on(['"', "'", ...URL_OPENERS], goto("import_probe")),
        match(",", TOKENS.punctuation),
        fallback({ token: TOKENS.string }),
      ],
    },
    // reads the quote or `url(` again in `import_url`
    import_probe: probe("import_url", [fallback(goto("import_url"))]),
    import_url: { rules: [...STRINGS, URL, fallback(goto("import_modifiers"))] },
    import_modifiers: {
      rules: [
        ...ENDS_ON_LINE,
        on(BLANK),
        ...COMMENTS,
        match(",", TOKENS.punctuation, goto("import_prelude")),
        fallback(goto("prelude")),
      ],
    },
    // CSS at-rules and unknown ones, words style as keywords as in css
    at_name: {
      rules: [match(NAME, TOKENS.keyword), escape(TOKENS.keyword), fallback(goto("prelude"))],
    },
    prelude: {
      rules: [
        ...ENDS_ON_LINE,
        on(BLANK),
        ...COMMENTS,
        ...STRINGS,
        INTERPOLATION,
        match("$", TOKENS.variable, enter("variable_ref")),
        URL,
        ...NUMBERS,
        match(["-", ...START], TOKENS.keyword, enter("prelude_word")),
        match("(", TOKENS.punctuation, enter("parens")),
        match("!", TOKENS.keyword, enter("flag")),
        match([",", ":", ".", "{", "}"], TOKENS.punctuation),
        match(["<", ">", "=", "+", "*", "/"], TOKENS.operator),
        escape(TOKENS.keyword),
      ],
    },
    prelude_word: name_state(TOKENS.keyword),

    // -----------------------------------------------------------------
    // comments and strings
    // -----------------------------------------------------------------
    line_comment: { rules: [on(LINE_END, leave()), fallback({ token: TOKENS.comment })] },
    // a `/*` comment inside a statement ends at `*/`, past line ends
    block_comment: {
      rules: [match("*/", TOKENS.comment, leave()), fallback({ token: TOKENS.comment })],
    },
    string_double: string_body('"'),
    string_single: string_body("'"),
    ...STRING_ESCAPES,
    ...ESCAPE_STATES,
  },
});
