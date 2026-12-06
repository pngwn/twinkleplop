/*
 * scope, SCSS as dart-sass reads it, following the Sass docs and the sass
 * spec where they decide a case
 *
 * statements
 *   - the top level holds style rules, not declarations, as dart-sass reads
 *     it (_variableDeclarationOrStyleRule), so `color: red;` there is a
 *     selector
 *   - in a block, a name followed by `:` is a declaration, as dart-sass's
 *     _declarationOrBuffer decides it: `::` makes a selector, space or a
 *     comment after the colon makes a declaration, and when an identifier or
 *     `#{` follows the colon with no space, the first `{` makes a selector
 *     and the first `;` or `}` (or the end) a declaration. a name followed by
 *     anything but `:` is a selector. `*`, `.`, `#` or `:` before the name is
 *     an old property hack, decides the same way and styles as the property
 *   - every block reads as a style rule's body, an at-rule's at the top
 *     level too
 *   - `ns.$var:` sets a module variable, `$var:` a variable, and in a block
 *     `--name:` (or `--name::`) a custom property, whose value Sass does not
 *     evaluate, so it has no variables, `$b` is one plain word and `//` is
 *     no comment there. `--name` before anything else starts a selector
 *   - a declaration value followed by `{` opens nested properties
 *
 * selectors
 *   - `&` styles as selector and a suffix after it (`&-item`, `&__el`) as
 *     class, after `#{&}` too, `%placeholder` as class
 *   - `#{}` reads anywhere in a selector, a name, a property name, a value,
 *     a string, a media query, a url and a loud comment, one that starts a
 *     statement. a comment inside a statement is space to dart-sass, which
 *     reads no `#{}` in it, as is one between an `@if` or `@else if` block
 *     and `@else`
 *   - `url(` where a name may start reads as in a value, as dart-sass reads
 *     the selector's text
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
 *   - strings end at their quote or the line end, escapes are CSS's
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
 *   - probe states read on from where they start and decide at the first
 *     character that can, and the state they pick reads the same text again.
 *     a look-ahead starts once a statement, a word, a url, a number or a
 *     sign, so few read any one character: the statement's, one in the value
 *     and one for a sign after it. a character is read once more for each
 *     state that ends at it, which a character before it opened, so the
 *     reads grow linearly with the input. a probe moves on with a sideways
 *     move, which reads the character again in the state it goes to, or past
 *     one character in a state that reads it in a loop (then), or past an
 *     escape read as one pattern (escaping), so its stack stays as deep as
 *     where it started, one state deeper when `\` starts it. a probe never
 *     pops: core resets the stack when the probe decides
 *   - the statement look-ahead reads strings, interpolation, escapes and urls
 *     as the states it picks read them, so it ends where they end. in an
 *     interpolation it reads names as words, so a `url(` inside one is none
 *
 * limitations
 *   - the statement look-ahead passes one level of `#{}` and the strings and
 *     comments in it, a deeper nest decides as if the interpolation closed
 *   - where a call reads a url's text again as a value, the look-ahead
 *     decides at the sign that makes it a call once the text held a comment
 *     opener, a comment closer in an interpolation or a `url(`, and a url in an
 *     interpolation decides at its own `#{`
 *   - a url's `{` and `}` end it, so the statement look-ahead and the url
 *     agree on where a statement ends
 *   - the statement look-ahead reads a call to `url(` as a url up to the
 *     sign that makes it a call, and decides a declaration at that sign when
 *     a `;` comes before it
 *   - a hex escape outside a string takes every hex digit after it, not
 *     six, so a space after a seventh digit joins the name. the statement
 *     look-ahead reads one in a string so too, which differs from Sass only
 *     where a line end follows a seventh digit, a string Sass does not close
 *   - `#` and a digit take every hex digit after them, not eight
 *   - an old IE `progid:` filter value reads as a map key, namespaces and a
 *     call, Sass reads it as one unquoted string
 *   - `@charset` reads its prelude to `;` or `{` as other CSS at-rules do,
 *     Sass ends it after its string
 *   - an escape in `@else`, as `@\65lse`, does not quiet a comment before it
 *   - `url(` right after an escape in a selector, as `\41 url(`, reads as
 *     part of the name
 *   - `@if-x` and `@while-x` read as `@if` and `@while`, Sass reads them as
 *     unknown at-rules
 *   - the indented syntax (.sass) is not read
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
      if (typeof text !== "string") throw new Error("scss: a look-ahead reads a character class");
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
    throw new Error(`scss: "${name}" does something with a character past ASCII`);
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

// a word as a keyword, and the same word with a dash after it as a name, as
// core's word boundary lets a dash follow
const dashed = (words: string[]) => words.map((word) => `${word}-`);

const LINE_COMMENT = match("//", TOKENS.comment, enter("line_comment"));
const BLOCK_COMMENT = match("/*", TOKENS.comment, enter("block_comment"));
const COMMENTS = [LINE_COMMENT, BLOCK_COMMENT];
// a comment that starts a statement is a loud comment, which dart-sass's
// _loudComment reads interpolation in
const LOUD_COMMENT = match("/*", TOKENS.comment, enter("loud_comment"));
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

const VALUE_WORDS = ["true", "false", "null", "and", "or", "not"];
const LOOP_WORDS = ["in", "from", "through", "to"];

// SassScript, `sass` false for a custom property's value, which Sass keeps
// as written but for interpolation
const expression = (sass: boolean, words: GrammarRule[] = []): GrammarRule[] => [
  on(SPACE),
  ...(sass ? COMMENTS : [BLOCK_COMMENT]),
  ...STRINGS,
  INTERPOLATION,
  match(
    "$",
    sass ? TOKENS.variable : TOKENS.identifier,
    enter(sass ? "variable_ref" : "custom_word"),
  ),
  match(["==", "!=", "<=", ">=", "..."], TOKENS.operator),
  match("!", TOKENS.keyword, enter("flag")),
  on("#", enter("hash")),
  URL,
  match(["U+", "u+"], TOKENS.number, enter("unicode_range")),
  ...words,
  keyword(["true", "false"], {}, TOKENS.boolean),
  keyword(["null"], {}, TOKENS.constant),
  keyword(["and", "or", "not"]),
  on(dashed(VALUE_WORDS), enter("word_probe")),
  on(START, enter("word_probe")),
  on("-", enter("minus_probe")),
  ...NUMBERS,
  match("(", TOKENS.punctuation, enter(sass ? "parens" : "custom_parens")),
  match("[", TOKENS.punctuation, enter(sass ? "brackets" : "custom_brackets")),
  match([")", "]", ",", ":", "."], TOKENS.punctuation),
  match(["+", "*", "/", "%", "<", ">", "="], TOKENS.operator),
  match("&", TOKENS.selector),
  on("\\", enter("word_probe_escape")),
];

// the rules a block and a prelude end with
const ENDS_IN_BLOCK = [
  match("{", TOKENS.punctuation, goto("block")),
  match(";", TOKENS.punctuation, leave()),
  on("}", leave()),
];
// a nest gives the end of its statement back to the statement, and the end
// of a loud comment back to the comment, when an interpolation in it holds
// the nest
const GIVES_BACK = on([";", "{", "}", "*/"], leave());
// a custom property's nest keeps its `;` and its braces, a `}` it does not
// open gives the end of the block back
const CUSTOM_NEST = [
  match(";", TOKENS.punctuation),
  match("{", TOKENS.punctuation, enter("custom_braces")),
  on(["}", "*/"], leave()),
];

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
  match(",", TOKENS.punctuation),
  match("*", TOKENS.selector),
  match("!", TOKENS.keyword, enter("flag")),
  match(DIGIT, TOKENS.number, enter("number")),
  URL,
  match(["-", ...START], TOKENS.selector, enter("element_name")),
  match("\\", TOKENS.selector, enter("escape_element")),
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
    on(SPACE),
    ...COMMENTS,
    match(":", TOKENS.punctuation, goto(value_state)),
    fallback(leave()),
  ],
});

const AT_RULES = [
  keyword(["@use", "@forward"], enter("module_prelude")),
  keyword(["@mixin", "@function"], enter("callable_prelude")),
  keyword(["@include"], enter("include_prelude")),
  keyword(["@if", "@elseif"], enter("if_value")),
  keyword(["@while", "@return", "@debug", "@warn", "@error", "@content"], enter("value")),
  keyword(["@else"], enter("else_prelude")),
  keyword(["@each", "@for"], enter("loop_prelude")),
  keyword(["@extend"], enter("selector")),
  keyword(["@at-root"], enter("at_root_prelude")),
  match("@", TOKENS.keyword, enter("at_name")),
];

// what the top level and a block share
const STATEMENTS = [
  on(SPACE),
  LINE_COMMENT,
  LOUD_COMMENT,
  match("{", TOKENS.punctuation, enter("block")),
  match(";", TOKENS.punctuation),
  ...STRINGS,
  ...AT_RULES,
  match("$", TOKENS.variable, enter("variable_name")),
  on(["&", "%", "[", ">", "+", "~", "|", ",", DIGIT], enter("selector_probe")),
];
// what may start a selector, or a declaration with a property hack before
// its name in a block
const HACKS = ["*", ".", "#", ":"];

// what an interpolation look-ahead reads as the interpolation state reads it:
// a name, a variable or an escape as one word, so a `url(` inside a word is
// none, and a `url(` as url_probe decides it, a `#{` in that url decides
// there. `${name}` reads the rest
const interpolation_reads = (
  name: string,
  fallback_state: string,
): { rules: GrammarRule[]; states: Record<string, GrammarState> } => ({
  rules: [on(URL_OPENERS, goto(`${name}_url`)), on(["\\", "$", ...NAME], goto(`${name}_word`))],
  states: {
    ...escaping(`${name}_word`, fallback_state, [on(["$", ...NAME]), fallback(goto(name))]),
    [`${name}_url`]: probe(fallback_state, [on(SPACE), fallback(goto(`${name}_url_contents`))]),
    ...escaping(`${name}_url_contents`, fallback_state, [
      on(SPACE, goto(`${name}_url_gap`)),
      on(["#{", "//", "/*", "*/", ...URL_OPENERS], enter(fallback_state)),
      on([")", "{", "}", '"', "'", "$", "("], goto(name)),
    ]),
    [`${name}_url_gap`]: probe(fallback_state, [on(SPACE), fallback(goto(name))]),
  },
});

// the statement look-ahead's url, as url_probe reads it: `)`, `{` and `}` end
// a url, and a quote, `$` or `(` makes a call, as does a space before
// anything but `)`. `call` is where the look-ahead goes at that sign, and
// `semicolon` what a `;` does
const statement_url = (
  name: string,
  call: Partial<GrammarRule>,
  semicolon: GrammarRule,
): Record<string, GrammarState> => ({
  ...escaping(name, "property", [
    semicolon,
    on(SPACE, goto(`${name}_gap`)),
    on([")", "{", "}"], goto("statement_value")),
    on("#{", goto(`${name}_interpolation`)),
    on(["//", "/*"], goto(`${name}_commented`)),
    on(URL_OPENERS, enter("property")),
    on(['"', "'", "$", "("], call),
  ]),
  [`${name}_gap`]: probe("property", [on(SPACE), on(")", goto("statement_value")), fallback(call)]),
  // a call reads the url's text again as a value, where a comment opener
  // starts a comment, so a call after one decides there
  ...escaping(`${name}_commented`, "property", [
    on(SPACE, goto(`${name}_commented_gap`)),
    on([")", "{", "}"], goto("statement_value")),
    on([";", "#{", '"', "'", "$", "("], enter("property")),
  ]),
  [`${name}_commented_gap`]: probe("property", [
    on(SPACE),
    on(")", goto("statement_value")),
    fallback(enter("property")),
  ]),
  // a url in the interpolation makes the url one
  ...escaping(`${name}_interpolation`, "property", [
    ...comments_in(`${name}_interpolation`),
    on("}", goto(`${name}_interpolation_end`)),
    on("*/", goto(name)),
    on(URL_OPENERS, goto("statement_url_body_interpolation")),
    on('"', goto(`${name}_interpolation_double_open`)),
    on("'", goto(`${name}_interpolation_single_open`)),
  ]),
  [`${name}_interpolation_end`]: then("property", "}", name, enter("property")),
  ...comment_states(`${name}_interpolation`, "property"),
  ...probe_string(
    `${name}_interpolation_double`,
    "property",
    '"',
    `${name}_interpolation`,
    enter("property"),
  ),
  ...probe_string(
    `${name}_interpolation_single`,
    "property",
    "'",
    `${name}_interpolation`,
    enter("property"),
  ),
});

// what the statement look-ahead reads the same in a value and in a name in it
const VALUE_LOOK_AHEAD = [
  on("{", enter("selector")),
  on([";", "}"], enter("property")),
  on('"', goto("statement_value_double_open")),
  on("'", goto("statement_value_single_open")),
  on("/*", goto("statement_value_comment")),
  on("//", goto("statement_value_line")),
  on("#{", goto("statement_value_interpolation")),
];

// a block, where a statement is a declaration or a style rule, and what its
// `}` does
const block_state = (close: Partial<GrammarRule>): GrammarState => ({
  rules: [
    ...STATEMENTS,
    match("}", TOKENS.punctuation, close),
    on(HACKS, enter("statement_hack")),
    on("#{", enter("statement_interpolation")),
    on("--", enter("custom_probe")),
    on(["-", ...START], enter("statement_plain_name")),
    // an escape starts a name, as css-syntax reads it
    on("\\", enter("statement_plain_name_escape")),
  ],
});

export default define_grammar({
  name: "scss",
  states: {
    // the top level holds style rules, not declarations, as dart-sass reads
    // it (_variableDeclarationOrStyleRule), so it looks ahead no further than
    // a name
    stylesheet: {
      rules: [
        // a closer with nothing open is punctuation
        match(["}", ")", "]"], TOKENS.punctuation),
        ...STATEMENTS,
        on(HACKS, enter("selector_probe")),
        on("#{", enter("selector_probe")),
        on(["-", ...START], enter("stylesheet_name")),
        on("\\", enter("stylesheet_name_escape")),
      ],
    },
    // `ns.$var:` sets a module variable, whose namespace is a name, escapes
    // and all, any other name starts a selector
    ...escaping("stylesheet_name", "selector", [
      on(NAME),
      on(".$", enter("module_variable")),
      fallback(enter("selector")),
    ]),
    ...escape_start("stylesheet_name", "selector", enter("selector")),

    // a block, where a statement is a declaration or a style rule
    block: block_state(leave()),
    // an `@if` or `@else if` block, which dart-sass's scanElse looks past for
    // `@else` at its end
    if_block: block_state(goto("if_end")),
    if_value: {
      rules: [
        match("{", TOKENS.punctuation, goto("if_block")),
        match(";", TOKENS.punctuation, leave()),
        on("}", leave()),
        ...expression(true),
      ],
    },
    // scanElse skips spaces and comments, a loud one too, so a comment is
    // loud only when no `@else` follows the run of them as a whole word. the
    // look-ahead reads the run once, and the state it decides reads all of it
    if_end: {
      rules: [on(SPACE), LINE_COMMENT, on("/*", goto("if_end_comment")), fallback(leave())],
    },
    if_end_comment: probe("if_end_loud", [on("*/", goto("if_end_gap"))]),
    if_end_line: probe("if_end_loud", [on(LINE_END, goto("if_end_gap"))]),
    if_end_gap: probe("if_end_loud", [
      on(SPACE),
      on("/*", goto("if_end_comment")),
      on("//", goto("if_end_line")),
      on("@elseif", goto("if_end_else")),
      on("@else", goto("if_end_else")),
      fallback(goto("if_end_loud")),
    ]),
    if_end_else: probe("if_end_quiet", [
      on([...NAME, "\\"], goto("if_end_loud")),
      fallback(goto("if_end_quiet")),
    ]),
    if_end_quiet: { rules: [on(SPACE), ...COMMENTS, fallback(leave())] },
    if_end_loud: { rules: [on(SPACE), LINE_COMMENT, LOUD_COMMENT, fallback(leave())] },

    // -----------------------------------------------------------------
    // the statement look-ahead, a declaration or a selector
    // -----------------------------------------------------------------
    selector_probe: probe("selector", [fallback(enter("selector"))]),
    // `*`, `.`, `#` or `:` and a name after it, with spaces and comments
    // between them, is a declaration as a name is, as dart-sass's
    // _lookingAtPotentialPropertyHack reads it
    statement_hack: probe("selector", [
      on(SPACE),
      on("/*", goto("statement_hack_comment")),
      on("//", goto("statement_hack_line")),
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
    statement_hack_line: probe("selector", [on(LINE_END, goto("statement_hack"))]),
    // `ns.$var:` sets a module variable, whose namespace is a name, escapes
    // and all, so a hack or an interpolation before `.$` makes no namespace
    ...escaping(
      "statement_plain_name",
      "selector",
      [on(NAME), on(".$", enter("module_variable")), fallback(goto("statement_name"))],
      enter("selector"),
    ),
    ...escape_start("statement_plain_name", "selector", enter("selector")),
    ...escaping(
      "statement_name",
      "selector",
      [
        on(NAME),
        on("#{", goto("statement_interpolation")),
        on(SPACE, goto("statement_gap")),
        on("/*", goto("statement_gap_comment")),
        on("//", goto("statement_gap_line")),
        on("::", enter("selector")),
        on(":", enter("statement_colon")),
        fallback(enter("selector")),
      ],
      enter("selector"),
    ),
    // an interpolation ends at `}`, and at `*/` as a loud comment's does
    statement_interpolation: probe("selector", [
      ...interpolation_reads("statement_interpolation", "selector").rules,
      ...comments_in("statement_interpolation"),
      on("}", goto("statement_interpolation_end")),
      on("*/", enter("selector")),
      on('"', goto("statement_interpolation_double_open")),
      on("'", goto("statement_interpolation_single_open")),
    ]),
    ...interpolation_reads("statement_interpolation", "selector").states,
    statement_interpolation_end: then("selector", "}", "statement_name", enter("selector")),
    ...comment_states("statement_interpolation", "selector"),
    ...probe_string("statement_interpolation_double", "selector", '"', "statement_interpolation"),
    ...probe_string("statement_interpolation_single", "selector", "'", "statement_interpolation"),
    statement_gap: probe("selector", [
      on(SPACE),
      on("/*", goto("statement_gap_comment")),
      on("//", goto("statement_gap_line")),
      on("::", enter("selector")),
      on(":", enter("statement_colon")),
      fallback(enter("selector")),
    ]),
    statement_gap_comment: probe("selector", [on("*/", goto("statement_gap"))]),
    statement_gap_line: probe("selector", [on(LINE_END, goto("statement_gap"))]),
    // after the colon: space or a comment makes a declaration, an identifier
    // or `#{` with no space before it leaves it to the first `{`, `;` or `}`
    statement_colon: probe("property", [
      on(URL_OPENERS, goto("statement_url_start")),
      on(["_", LETTER, NON_ASCII, "\\"], goto("statement_value_word")),
      on("#{", goto("statement_value_interpolation")),
      on("-", enter("statement_colon_dash")),
      fallback(enter("property")),
    ]),
    statement_colon_dash: probe("property", [
      on(["-", "_", LETTER, NON_ASCII, "\\"], goto("statement_value_word")),
      on("#{", goto("statement_value_interpolation")),
      fallback(enter("property")),
    ]),
    // an escape starts a word, as in the value state
    statement_value: probe("property", [
      ...VALUE_LOOK_AHEAD,
      on(URL_OPENERS, goto("statement_url_start")),
      on("#", goto("statement_value_hash")),
      on(["$", "!", "\\", ...NAME], goto("statement_value_word")),
    ]),
    // a name, variable, flag or hex color holds a `url(` after it, as the value
    // state reads them
    ...escaping(
      "statement_value_word",
      "property",
      [
        ...VALUE_LOOK_AHEAD,
        on(["$", "!", ...NAME]),
        on("#", goto("statement_value_hash")),
        fallback(goto("statement_value")),
      ],
      goto("statement_value"),
    ),
    statement_value_hash: then("property", "#", "statement_value_hex", goto("statement_value_hex")),
    // a digit after `#` starts a hex color, a name after it is one word
    statement_value_hex: probe("property", [
      on(DIGIT, goto("statement_value_digits")),
      on(["-", "_", LETTER, NON_ASCII, "\\"], goto("statement_value_word")),
      fallback(goto("statement_value")),
    ]),
    statement_value_digits: probe("property", [on(HEX), fallback(goto("statement_value"))]),
    // a url as url_probe decides it, read whole, and a call read on as the
    // value from the sign that makes it one. a `;` in a call ends the
    // statement, so a call after one is a declaration
    statement_url_start: probe("property", [on(SPACE), fallback(goto("statement_url"))]),
    ...statement_url(
      "statement_url",
      goto("statement_value"),
      on(";", goto("statement_url_semicolon")),
    ),
    ...statement_url("statement_url_semicolon", enter("property"), on(";")),
    ...escaping("statement_url_body", "property", [
      on([")", "{", "}"], goto("statement_value")),
      on("#{", goto("statement_url_body_interpolation")),
    ]),
    statement_url_body_interpolation: probe("property", [
      ...interpolation_reads("statement_url_body_interpolation", "property").rules,
      ...comments_in("statement_url_body_interpolation"),
      on("}", goto("statement_url_body_interpolation_end")),
      on("*/", goto("statement_url_body")),
      on('"', goto("statement_url_body_interpolation_double_open")),
      on("'", goto("statement_url_body_interpolation_single_open")),
    ]),
    ...interpolation_reads("statement_url_body_interpolation", "property").states,
    statement_url_body_interpolation_end: then(
      "property",
      "}",
      "statement_url_body",
      enter("property"),
    ),
    ...comment_states("statement_url_body_interpolation", "property"),
    ...probe_string(
      "statement_url_body_interpolation_double",
      "property",
      '"',
      "statement_url_body_interpolation",
    ),
    ...probe_string(
      "statement_url_body_interpolation_single",
      "property",
      "'",
      "statement_url_body_interpolation",
    ),
    ...probe_string(
      "statement_value_double",
      "property",
      '"',
      "statement_value",
      "statement_value_double_interpolation",
    ),
    ...probe_string(
      "statement_value_single",
      "property",
      "'",
      "statement_value",
      "statement_value_single_interpolation",
    ),
    // a string reads past `}`, so the look-ahead goes back to it there
    statement_value_double_interpolation: probe("property", [
      ...interpolation_reads("statement_value_double_interpolation", "property").rules,
      ...comments_in("statement_value_double_interpolation"),
      on(["}", "*/"], goto("statement_value_double")),
      on('"', goto("statement_value_double_interpolation_double_open")),
      on("'", goto("statement_value_double_interpolation_single_open")),
    ]),
    statement_value_single_interpolation: probe("property", [
      ...interpolation_reads("statement_value_single_interpolation", "property").rules,
      ...comments_in("statement_value_single_interpolation"),
      on(["}", "*/"], goto("statement_value_single")),
      on('"', goto("statement_value_single_interpolation_double_open")),
      on("'", goto("statement_value_single_interpolation_single_open")),
    ]),
    ...interpolation_reads("statement_value_double_interpolation", "property").states,
    ...interpolation_reads("statement_value_single_interpolation", "property").states,
    ...comment_states("statement_value_double_interpolation", "property"),
    ...comment_states("statement_value_single_interpolation", "property"),
    ...probe_string(
      "statement_value_double_interpolation_double",
      "property",
      '"',
      "statement_value_double_interpolation",
    ),
    ...probe_string(
      "statement_value_double_interpolation_single",
      "property",
      "'",
      "statement_value_double_interpolation",
    ),
    ...probe_string(
      "statement_value_single_interpolation_double",
      "property",
      '"',
      "statement_value_single_interpolation",
    ),
    ...probe_string(
      "statement_value_single_interpolation_single",
      "property",
      "'",
      "statement_value_single_interpolation",
    ),
    statement_value_comment: probe("property", [on("*/", goto("statement_value"))]),
    statement_value_line: probe("property", [on(LINE_END, goto("statement_value"))]),
    statement_value_interpolation: probe("property", [
      ...interpolation_reads("statement_value_interpolation", "property").rules,
      ...comments_in("statement_value_interpolation"),
      on("}", goto("statement_value_interpolation_end")),
      on("*/", goto("statement_value")),
      on('"', goto("statement_value_interpolation_double_open")),
      on("'", goto("statement_value_interpolation_single_open")),
    ]),
    ...interpolation_reads("statement_value_interpolation", "property").states,
    statement_value_interpolation_end: then("property", "}", "statement_value", enter("property")),
    ...comment_states("statement_value_interpolation", "property"),
    ...probe_string(
      "statement_value_interpolation_double",
      "property",
      '"',
      "statement_value_interpolation",
    ),
    ...probe_string(
      "statement_value_interpolation_single",
      "property",
      "'",
      "statement_value_interpolation",
    ),

    // `--` and a name is a custom property before a colon, `::` too, and a
    // selector before anything else, as dart-sass reads it
    ...escaping(
      "custom_probe",
      "selector",
      [
        on(NAME),
        on("#{", goto("custom_probe_interpolation")),
        on(SPACE, goto("custom_probe_gap")),
        on("/*", goto("custom_probe_gap_comment")),
        on("//", goto("custom_probe_gap_line")),
        on(":", enter("custom_start")),
        fallback(enter("selector")),
      ],
      enter("selector"),
    ),
    custom_probe_interpolation: probe("selector", [
      ...interpolation_reads("custom_probe_interpolation", "selector").rules,
      ...comments_in("custom_probe_interpolation"),
      on("}", goto("custom_probe_interpolation_end")),
      on("*/", enter("selector")),
      on('"', goto("custom_probe_interpolation_double_open")),
      on("'", goto("custom_probe_interpolation_single_open")),
    ]),
    ...interpolation_reads("custom_probe_interpolation", "selector").states,
    ...probe_string(
      "custom_probe_interpolation_double",
      "selector",
      '"',
      "custom_probe_interpolation",
    ),
    ...probe_string(
      "custom_probe_interpolation_single",
      "selector",
      "'",
      "custom_probe_interpolation",
    ),
    custom_probe_interpolation_end: then("selector", "}", "custom_probe", enter("selector")),
    ...comment_states("custom_probe_interpolation", "selector"),
    custom_probe_gap: probe("selector", [
      on(SPACE),
      on("/*", goto("custom_probe_gap_comment")),
      on("//", goto("custom_probe_gap_line")),
      on(":", enter("custom_start")),
      fallback(enter("selector")),
    ]),
    custom_probe_gap_comment: probe("selector", [on("*/", goto("custom_probe_gap"))]),
    custom_probe_gap_line: probe("selector", [on(LINE_END, goto("custom_probe_gap"))]),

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
    property_hack_gap: { rules: [on(SPACE), ...COMMENTS, fallback(goto("property_name"))] },
    property_name: {
      rules: [
        match([...NAME, "*", ".", "#"], TOKENS.property),
        INTERPOLATION,
        escape(TOKENS.property),
        fallback(goto("property_gap")),
      ],
    },
    property_gap: gap("value"),
    variable_name: {
      rules: [
        match(NAME, TOKENS.variable),
        escape(TOKENS.variable),
        fallback(goto("variable_gap")),
      ],
    },
    variable_gap: gap("value"),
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
    value: { rules: [...ENDS_IN_BLOCK, ...expression(true)] },
    custom_value: {
      rules: [
        match(";", TOKENS.punctuation, leave()),
        on("}", leave()),
        match("{", TOKENS.punctuation, enter("custom_braces")),
        ...expression(false),
      ],
    },
    custom_braces: {
      rules: [
        match("}", TOKENS.punctuation, leave()),
        match("{", TOKENS.punctuation, enter("custom_braces")),
        match(";", TOKENS.punctuation),
        ...expression(false),
      ],
    },
    // a `;` or a brace in parens or brackets is part of the value, as dart-sass
    // ends the value only outside every bracket
    custom_parens: {
      rules: [match(")", TOKENS.punctuation, leave()), ...CUSTOM_NEST, ...expression(false)],
    },
    custom_brackets: {
      rules: [match("]", TOKENS.punctuation, leave()), ...CUSTOM_NEST, ...expression(false)],
    },

    // -----------------------------------------------------------------
    // expressions
    // -----------------------------------------------------------------
    parens: {
      rules: [match(")", TOKENS.punctuation, goto("operand_end")), GIVES_BACK, ...expression(true)],
    },
    brackets: {
      rules: [match("]", TOKENS.punctuation, goto("operand_end")), GIVES_BACK, ...expression(true)],
    },
    // a loud comment's interpolation also ends at the comment's end
    interpolation: {
      rules: [match("}", TOKENS.punctuation, leave()), on("*/", leave()), ...expression(true)],
    },
    variable_ref: word_state(TOKENS.variable),
    // Sass keeps `$b` in a custom property's value as written, so it reads as
    // one plain word like the others there
    custom_word: word_state(TOKENS.identifier),
    // spaces and comments may come between `!` and `important`, as dart-sass's
    // _importantExpression reads it
    flag: {
      rules: [
        on(SPACE),
        ...COMMENTS,
        match(LETTER, TOKENS.keyword, goto("flag_word")),
        fallback(leave()),
      ],
    },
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
    // a name, property before `:`
    ...escaping(
      "word_probe",
      "word_plain",
      [
        on(NAME),
        on("(", enter("word_function")),
        on(".", enter("word_dot")),
        on(SPACE, goto("word_gap")),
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
      on(SPACE),
      on(":", enter("word_key")),
      fallback(enter("word_plain")),
    ]),
    word_function: word_state(TOKENS.function),
    word_namespace: word_state(TOKENS.namespace),
    word_key: word_state(TOKENS.property),
    word_plain: word_state(TOKENS.identifier),

    // `-` before a digit is a sign, before `-` a custom property name, before
    // a name part of it, else an operator
    minus_probe: probe("minus_operator", [
      on([DIGIT, ...DECIMALS], enter("negative_number")),
      on("-", enter("dashed_name")),
      on(["_", LETTER, NON_ASCII, "\\"], goto("word_probe")),
      fallback(enter("minus_operator")),
    ]),
    negative_number: { rules: [match("-", TOKENS.number, goto("number"))] },
    minus_operator: { rules: [match("-", TOKENS.operator, leave())] },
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
    selector: { rules: [...ENDS_IN_BLOCK, ...selector_parts()] },
    pseudo_args: {
      rules: [
        match(")", TOKENS.punctuation, leave()),
        match("(", TOKENS.punctuation, enter("pseudo_args")),
        GIVES_BACK,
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
        GIVES_BACK,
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
    module_prelude: {
      rules: [
        match(";", TOKENS.punctuation, leave()),
        on(["{", "}"], leave()),
        on(SPACE),
        ...COMMENTS,
        ...STRINGS,
        INTERPOLATION,
        escape(TOKENS.function),
        keyword(["as"], enter("as_gap")),
        keyword(["with", "show", "hide"]),
        match(dashed(["as", "with", "show", "hide"]), TOKENS.function, enter("word_function")),
        match("(", TOKENS.punctuation, enter("parens")),
        match("$", TOKENS.variable, enter("variable_ref")),
        match(["-", ...START], TOKENS.function, enter("word_function")),
        match(",", TOKENS.punctuation),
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
    callable_prelude: {
      rules: [
        ...ENDS_IN_BLOCK,
        on(SPACE),
        ...COMMENTS,
        ...STRINGS,
        INTERPOLATION,
        escape(TOKENS.function),
        match("(", TOKENS.punctuation, enter("parens")),
        match(["-", ...START], TOKENS.function, enter("word_function")),
      ],
    },
    include_prelude: {
      rules: [
        ...ENDS_IN_BLOCK,
        on(SPACE),
        ...COMMENTS,
        ...STRINGS,
        INTERPOLATION,
        escape(TOKENS.function),
        match("(", TOKENS.punctuation, enter("parens")),
        keyword(["using"]),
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
        ...ENDS_IN_BLOCK,
        on(SPACE),
        ...COMMENTS,
        keyword(["if"], goto("if_value")),
        fallback(goto("value")),
      ],
    },
    loop_prelude: {
      rules: [
        ...ENDS_IN_BLOCK,
        ...expression(true, [keyword(LOOP_WORDS), on(dashed(LOOP_WORDS), enter("word_probe"))]),
      ],
    },
    at_root_prelude: {
      rules: [
        ...ENDS_IN_BLOCK,
        on(SPACE),
        ...COMMENTS,
        match("(", TOKENS.punctuation, enter("parens")),
        fallback(goto("selector")),
      ],
    },
    // CSS at-rules and unknown ones, words style as keywords as in css
    at_name: {
      rules: [match(NAME, TOKENS.keyword), escape(TOKENS.keyword), fallback(goto("prelude"))],
    },
    prelude: {
      rules: [
        ...ENDS_IN_BLOCK,
        on(SPACE),
        ...COMMENTS,
        ...STRINGS,
        INTERPOLATION,
        match("$", TOKENS.variable, enter("variable_ref")),
        URL,
        ...NUMBERS,
        match(["-", ...START], TOKENS.keyword, enter("prelude_word")),
        match("(", TOKENS.punctuation, enter("parens")),
        match("!", TOKENS.keyword, enter("flag")),
        match([",", ":", "."], TOKENS.punctuation),
        match(["<", ">", "=", "+", "*", "/"], TOKENS.operator),
        escape(TOKENS.keyword),
      ],
    },
    prelude_word: name_state(TOKENS.keyword),

    // -----------------------------------------------------------------
    // comments and strings
    // -----------------------------------------------------------------
    line_comment: { rules: [on(LINE_END, leave()), fallback({ token: TOKENS.comment })] },
    block_comment: {
      rules: [match("*/", TOKENS.comment, leave()), fallback({ token: TOKENS.comment })],
    },
    loud_comment: {
      rules: [
        match("*/", TOKENS.comment, leave()),
        match("#{", TOKENS.punctuation, enter("interpolation")),
        fallback({ token: TOKENS.comment }),
      ],
    },
    string_double: string_body('"'),
    string_single: string_body("'"),
    ...STRING_ESCAPES,
    ...ESCAPE_STATES,
  },
});
