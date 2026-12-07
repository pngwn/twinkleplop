/*
 * scope, Less as less.js 4 reads it, following the lesscss.org docs where
 * they decide a case
 *
 * statements
 *   - the top level reads as a block, as less.js's primary does, so a
 *     declaration may stand there
 *   - a name, or `*` and a name, followed by `:` (or `+:` and `+_:`, which
 *     merge) is a declaration or a style rule by what ends the statement:
 *     the first `{` outside brackets makes a style rule, the first `;` or `}`
 *     (or the end) a declaration, as less.js tries a declaration first and a
 *     ruleset when the value does not end there. a name followed by anything
 *     else, and `&`, `:`, a combinator, an escape or a name past ASCII
 *     starts a selector, as less.js reads no such declaration. a name may
 *     start with a digit, as a map key does. a name right before `(` is a
 *     call, as `each(@list, {...});`
 *   - `.` or `#` starts a mixin call while what follows reads as one: names
 *     joined by `.`, `#`, `>` or spaces, then arguments in brackets, decided
 *     by the same test. anything else, as `:` or `,`, makes a style rule
 *   - `@name:` sets a variable, whose value may be a detached ruleset, and
 *     an at-rule when a `{` ends it before a `;` (as `@page :first {}`).
 *     `@name()` and `@name[` call a detached ruleset, `@import` and
 *     `@plugin` read options, and any other `@name` is a CSS at-rule
 *
 * selectors
 *   - `&` styles as selector and a suffix after it (`&-item`) as class
 *   - `.name` or `#name` before `(` is a mixin's name and styles as function,
 *     its parameters as values
 *   - `when` starts a guard, `:extend(` a pseudo class whose `all` is a
 *     keyword
 *   - `@{var}` reads in selectors, property names, strings and urls
 *
 * values
 *   - `@var`, `@@var` and `$prop` are variables, `[key]` after one looks it
 *     up and styles the key as property
 *   - a name before `(` is a function, `%(` too, `.name` and `#name` in a
 *     value are mixin calls
 *   - `and`, `or` and `not` are keywords, `true` and `false` booleans, as
 *     whole words
 *   - `url(` in lowercase reads its contents as one string, as less.js's url
 *     reads them, any other case is a call
 *   - a number takes letters after it as its unit, and `-` right after a
 *     number, a unit, a `)` or a variable is subtraction, before a digit
 *     elsewhere a sign
 *   - `#` and 3, 4, 6 or 8 hex digits not followed by a name is a color
 *   - strings end at their quote and may span lines, `\` escapes any one
 *     character in them. `~` before a string escapes it, and backticks hold
 *     JavaScript, which styles as a string
 *   - `//` comments end at a line feed
 *
 * look-ahead
 *   - probe states read on from where they start and decide at the first
 *     character that can, and the state they pick reads the same text again.
 *     a probe moves on with a sideways move, which reads the character again
 *     in the state it goes to, or past one character in a state that reads
 *     it in a loop (then), so its stack stays as deep as where it started.
 *     a probe never pops: core resets the stack when the probe decides
 *   - the statement look-ahead counts `(` with a state for each depth. a run
 *     of the same bracket reads as one pattern, and a lone bracket in a loop
 *     that stops at the next character, so it reads no character twice in a
 *     row. it reads strings, comments, urls, backticks, interpolations and
 *     escapes as the states it picks read them, and stops where they end the
 *     statement or open a block: a brace inside `(` decides there, as the
 *     states give a `}` back to the statement and read a `{` as a detached
 *     ruleset, and `[` counts nothing, as a lookup gives `;` and braces back.
 *     a `url(` the states may read as a url or as a call's brackets, as after
 *     `-`, decides at whatever the two read apart. so it reads no further
 *     than the states it picks, which the fuzz tests check on random input
 *
 * limitations
 *   - the statement look-ahead counts eight levels of `(`, a deeper nest
 *     counts as the eighth, so it may decide before the states end the
 *     statement, never after. a `)` in a lookup closes a `(` for it
 *   - a quote, `(`, `[` or `{` in a url the statement look-ahead reads decides
 *     the statement there, as a declaration or a call, and a comment or an
 *     interpolation too in a url after `-`, `! ` or `progid:`
 *   - a mixin definition with a detached ruleset as a default, as
 *     `.m(@r: { a: b }) {}`, reads as a call
 *   - a `}` ends a url, so an unclosed one ends with its block, less.js reads
 *     it as part of the url. a quote or `(` in a url reads as in a value,
 *     less.js rejects them
 *   - a hex escape takes every hex digit after it, not six
 *   - property names past ASCII or with escapes read as selectors, as
 *     less.js reads them
 *   - `a b: c;` reads as a selector, less.js reads one property `ab`
 *   - in a selector, `//` and `/*` in brackets start a comment, less.js
 *     reads the text in brackets with no `&`, `@` or bracket as it is
 */
import {
  ALNUM,
  DIGIT,
  HEX,
  LETTER,
  enter,
  fallback,
  goto,
  leave,
  match,
  on,
  range,
  type GrammarRule,
  type GrammarState,
} from "@twinkleplop/core";
import * as TOKENS from "@twinkleplop/core/tokens";
import { define_grammar } from "@twinkleplop/core/compile";

// less.js skips these as whitespace, a form feed is no space to it
const SPACE = [" ", "\t", "\n", "\r"];
const NON_ASCII = range([[128, 65535]]);
const START = ["_", LETTER, NON_ASCII];
// a name in a selector or a value
const NAME = ["_", "-", ALNUM, NON_ASCII];
// a name less.js reads with \w: a property, a variable, an interpolation
const WORD = ["_", "-", ALNUM];
const DIGITS = [..."0123456789"];
const DECIMALS = DIGITS.map((d) => `.${d}`);
const INTERPOLATIONS = ["@{", "${"];

// `\` escapes the character after it, a hex run with one space after it
const escape = (token: string) => match("\\", token, enter(`escape_${token}`));
const ESCAPED: string[] = [
  TOKENS.selector,
  TOKENS.selector_class,
  TOKENS.selector_id,
  TOKENS.selector_pseudo,
  TOKENS.attribute,
  TOKENS.identifier,
  TOKENS.function,
  TOKENS.namespace,
  TOKENS.keyword,
  TOKENS.property,
  TOKENS.css_variable,
];
const escape_states = (
  name: string,
  token: string,
  after: Partial<GrammarRule> = leave(),
): Record<string, GrammarState> => ({
  [name]: { rules: [match(HEX, token, goto(`${name}_hex`)), fallback({ token, ...after })] },
  [`${name}_hex`]: { rules: [match(HEX, token), match(" ", token, after), fallback(after)] },
});
const ESCAPE_STATES: Record<string, GrammarState> = Object.assign(
  {},
  ...ESCAPED.map((token) => escape_states(`escape_${token}`, token)),
  // an escape that starts an element name goes on as the name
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
// `twice` says where `c` and a `c` after it lead
const then = (
  fallback_state: string,
  c: string,
  next: string,
  twice: Partial<GrammarRule>,
): GrammarState => probe(fallback_state, [on(c + c, twice), on(c), fallback(goto(next))]);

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
      if (typeof text !== "string") throw new Error("less: a look-ahead reads a character class");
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

const HEX_DIGITS = "0123456789abcdefABCDEF";
// a hex escape's last digit and the one space after it
const HEX_ENDS = [...HEX_DIGITS].map((digit) => digit + " ");

// a look-ahead state that passes `\` and the character after it, so an escaped
// character decides nothing. it moves past them with a sideways move, which
// keeps its stack as deep as where it started, however many escapes it reads:
// a character the state does something with, or `\`, reads with the `\` as
// one pattern. a hex escape takes every hex digit and the one space after
// them
const escaping = (
  name: string,
  fallback_state: string,
  rules: GrammarRule[],
): Record<string, GrammarState> => {
  const { reader, starts, any } = readers(rules);
  const wide = rules.filter((rule) => rule_ranges(rule).some(([, end]) => end >= 128));
  const passes_wide =
    wide.length === 0
      ? !moves(any)
      : !wide.some(moves) &&
        wide.some((rule) => rule_ranges(rule).some(([start, end]) => start <= 128 && end >= 65535));
  if (!passes_wide) {
    throw new Error(`less: "${name}" does something with a character past ASCII`);
  }
  const acted_on = (code: number) => starts.has(code) || moves(reader[code]);
  const codes = [...Array(95).keys()].map((i) => i + 32).concat([...Array(32).keys(), 127]);
  const pairs = codes
    .filter(
      (code) => code === 92 || (acted_on(code) && !HEX_DIGITS.includes(String.fromCharCode(code))),
    )
    .map((code) => "\\" + String.fromCharCode(code));
  // a character no pair reads tries every pair first, so pairs for hex
  // escapes would make an escaped letter cost more than a hex escape does now
  return {
    [name]: probe(fallback_state, [
      on(pairs, goto(name)),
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

// `words` as whole words: the probe reads past the word and decides at the
// character after it, a name character or `\` makes it part of a longer name
const whole = (
  name: string,
  is_word: string,
  longer: Partial<GrammarRule>,
  word: Partial<GrammarRule> = enter(is_word),
): Record<string, GrammarState> => ({
  [name]: probe(is_word, [on([...NAME, "\\"], longer), fallback(word)]),
});

// -------------------------------------------------------------------------
// the statement look-ahead
// -------------------------------------------------------------------------
// a state for each depth of `(`: at depth 0 `{` decides a block and `;` or
// `}` a statement that ends there, at the end of the input too. inside `(` a
// `;` separates arguments, `)` closes it and a brace decides a statement
// that ends with its own `;` or `}`: the states give a `}` back to the
// statement and read a `{` there as a detached ruleset, whose statements
// have look-aheads of their own. `[` and `]` count nothing, as the states
// give `;` and braces in a lookup back to what holds it
const DEPTH = 8;
const SCAN = "scan";
const scan_at = (d: number) => `${SCAN}_${Math.max(0, Math.min(d, DEPTH))}`;
const BLOCK_STATEMENT = enter("block_statement");
const PLAIN_STATEMENT = enter("plain_statement");

// a name, a variable, a flag, a hash or a mixin call in a value, which holds
// a `url(` after it. an escape starts a name too, and `...` is an operator
// that ends one, as the states read it
const WORD_STARTS = [...NAME, "@", "$", "#", ".", "!"];
// `-` after a number, a unit, `)` or `]` is subtraction and `url(` after it a
// url, after a name `-url` is a call's name. `!` and spaces before `url(` make
// it a flag, `progid:` before it an old filter. the look-ahead reads `url(`
// after any of them as either
const MAYBE_URLS = ["-url(", "progid:url("];
const URL_PAIRS = ["\\(", "\\)", "\\'", '\\"', "\\\\"];

// a string the look-ahead reads, opened at `${at}_open` with its quote read
// again, closed at `${at}_close`. `\` escapes any character in it
const scan_string = (at: string, quote: string, back: string): Record<string, GrammarState> => ({
  [`${at}_open`]: then("plain_statement", quote, at, goto(back)),
  [at]: probe("plain_statement", [on(["\\" + quote, "\\\\"]), on(quote, goto(`${at}_close`))]),
  [`${at}_close`]: then("plain_statement", quote, back, goto(at)),
});

// a run of one bracket, read as one pattern, and a lone one in a loop that
// stops at the character after it, so no character is read twice in a row
const runs = (c: string, to: (k: number) => Partial<GrammarRule>, then_state: string) =>
  probe("plain_statement", [
    ...Array.from({ length: DEPTH + 1 }, (_, i) => DEPTH + 2 - i).map((k) =>
      on(c.repeat(k), to(k)),
    ),
    on(c),
    fallback(goto(then_state)),
  ]);

const scan_states = (): Record<string, GrammarState> => {
  const states: Record<string, GrammarState> = {};
  for (let d = 0; d <= DEPTH; d++) {
    const at = scan_at(d);
    const inner = scan_at(d + 1);
    const ends =
      d === 0
        ? [on("{", BLOCK_STATEMENT), on([";", "}"], PLAIN_STATEMENT)]
        : [on(["{", "}"], PLAIN_STATEMENT), on(")", goto(`${at}_close)`))];
    states[at] = probe("plain_statement", [
      on("\\", goto(`${at}_word`)),
      on("/*", goto(`${at}_comment`)),
      on("//", goto(`${at}_line`)),
      on(INTERPOLATIONS, goto(`${at}_interpolation`)),
      on("url(", goto(`${inner}_url`)),
      on("...", goto(at)),
      on("U+", goto(`${at}_range`)),
      on('"', goto(`${at}_double_open`)),
      on("'", goto(`${at}_single_open`)),
      on("`", goto(`${at}_js_open`)),
      ...ends,
      on("(", goto(`${at}_open(`)),
      on(WORD_STARTS, goto(`${at}_word`)),
    ]);
    Object.assign(
      states,
      escaping(`${at}_word`, "plain_statement", [
        on(INTERPOLATIONS, goto(`${at}_interpolation`)),
        on("...", goto(at)),
        on(MAYBE_URLS, goto(`${inner}_maybe_url`)),
        on("-U+", goto(`${at}_maybe_range`)),
        on("! ", goto(`${at}_flag`)),
        on(WORD_STARTS),
        fallback(goto(at)),
      ]),
    );
    // `!`, spaces and the letters of a flag, which hold no unicode range
    states[`${at}_flag`] = probe("plain_statement", [
      on(" "),
      on("url(", goto(`${inner}_maybe_url`)),
      on(LETTER, goto(`${at}_word`)),
      fallback(goto(at)),
    ]);
    // `U+` and the hex digits, `?` and `-` of a unicode range
    states[`${at}_range`] = probe("plain_statement", [on([HEX, "?", "-"]), fallback(goto(at))]);
    // and one after `-`, which a name may hold too, whose digits are then a
    // number and a word: `url(` in them is either
    states[`${at}_maybe_range`] = probe("plain_statement", [
      on("url(", goto(`${inner}_maybe_url`)),
      on([HEX, "?", "-"]),
      fallback(goto(`${at}_word`)),
    ]);
    states[`${at}_comment`] = probe("plain_statement", [on("*/", goto(at))]);
    states[`${at}_line`] = probe("plain_statement", [on("\n", goto(at))]);
    // `@{name}` as the interpolation state reads it, which ends at a
    // character that is no name's
    states[`${at}_interpolation`] = probe("plain_statement", [
      on(WORD),
      on("}", goto(`${at}_interpolation_end`)),
      fallback(goto(at)),
    ]);
    states[`${at}_interpolation_end`] = then("plain_statement", "}", at, PLAIN_STATEMENT);
    Object.assign(
      states,
      scan_string(`${at}_double`, '"', at),
      scan_string(`${at}_single`, "'", at),
    );
    states[`${at}_js_open`] = then("plain_statement", "`", `${at}_js`, goto(at));
    states[`${at}_js`] = probe("plain_statement", [on("`", goto(`${at}_js_close`))]);
    states[`${at}_js_close`] = then("plain_statement", "`", at, goto(`${at}_js`));
    states[`${at}_open(`] = runs("(", (k) => goto(scan_at(d + k)), inner);
    if (d > 0) {
      states[`${at}_close)`] = runs(")", (k) => goto(scan_at(d - k)), scan_at(d - 1));
      // a url one depth in from where `url(` stands, as the url state reads
      // it: `)` closes it, `}` ends the statement, a quote, `(`, `[` or `{`
      // in it decide there, as the states read them as a value or a selector
      // does
      states[`${at}_url`] = probe("plain_statement", [
        on(URL_PAIRS),
        // a selector's brackets read `\` before `@{` as an escape
        on(
          INTERPOLATIONS.map((open) => "\\" + open),
          PLAIN_STATEMENT,
        ),
        on(INTERPOLATIONS, goto(`${at}_url_interpolation`)),
        on(")", goto(`${at}_close)`)),
        on(["(", "[", '"', "'", "{", "}"], PLAIN_STATEMENT),
      ]);
      // a `url(` the states may read as a call's brackets: it decides at
      // whatever the two read apart, so it reads no further than either
      states[`${at}_maybe_url`] = probe("plain_statement", [
        on(URL_PAIRS),
        on(")", goto(`${at}_close)`)),
        on(["(", "[", '"', "'", "`", "{", "}", "//", "/*", ...INTERPOLATIONS], PLAIN_STATEMENT),
      ]);
      states[`${at}_url_interpolation`] = probe("plain_statement", [
        on(WORD),
        on("}", goto(`${at}_url_interpolation_end`)),
        fallback(goto(`${at}_url`)),
      ]);
      states[`${at}_url_interpolation_end`] = then(
        "plain_statement",
        "}",
        `${at}_url`,
        PLAIN_STATEMENT,
      );
    }
  }
  return states;
};

// a statement that starts with `.` or `#` is a mixin call while it reads as
// one: names joined by `.`, `#`, `>` or spaces, then `(` and its arguments.
// anything else, as `:`, `,` or `[`, makes a selector, and `{` a rule
const CALL_ENDS = [
  on("(", goto(`${scan_at(0)}_open(`)),
  on("!", goto(scan_at(0))),
  on([";", "}"], PLAIN_STATEMENT),
  on("{", BLOCK_STATEMENT),
  fallback(BLOCK_STATEMENT),
];

// -------------------------------------------------------------------------
// shared rules
// -------------------------------------------------------------------------
const LINE_COMMENT = match("//", TOKENS.comment, enter("line_comment"));
const BLOCK_COMMENT = match("/*", TOKENS.comment, enter("block_comment"));
const COMMENTS = [LINE_COMMENT, BLOCK_COMMENT];
const STRINGS = [
  match('"', TOKENS.string, enter("string_double")),
  match("'", TOKENS.string, enter("string_single")),
];
const INTERPOLATION = match(INTERPOLATIONS, TOKENS.punctuation, enter("interpolation"));
const URL = on("url(", enter("url_probe"));
const JAVASCRIPT = match("`", TOKENS.string, enter("javascript"));
const NUMBERS = [
  match(DIGIT, TOKENS.number, enter("number")),
  match(DECIMALS, TOKENS.number, enter("fraction")),
];

// a Less expression, `words` false where the state reads names itself
const expression = (words = true): GrammarRule[] => [
  on(SPACE),
  ...COMMENTS,
  ...STRINGS,
  JAVASCRIPT,
  INTERPOLATION,
  match(["@@", "@", "$"], TOKENS.variable, enter("variable_ref")),
  match(["==", "!=", "<=", ">=", "=<", "=>", "..."], TOKENS.operator),
  match("!", TOKENS.keyword, enter("flag")),
  on("#", enter("hash")),
  URL,
  match("U+", TOKENS.number, enter("unicode_range")),
  ...(words
    ? [
        on("progid:", enter("progid_probe")),
        on(["and", "or", "not"], enter("keyword_end")),
        on(["true", "false"], enter("boolean_end")),
        on(START, enter("word_probe")),
      ]
    : []),
  on("-", enter("minus_probe")),
  ...NUMBERS,
  on(".", enter("dot_probe")),
  on("%", enter("percent_probe")),
  match("(", TOKENS.punctuation, enter("parens")),
  match("[", TOKENS.punctuation, enter("lookup")),
  match([")", "]", ",", ":", ";"], TOKENS.punctuation),
  match(["+", "*", "/", "<", ">", "=", "~"], TOKENS.operator),
  match("&", TOKENS.selector),
  match("\\", TOKENS.identifier, enter("escaped_word")),
];
const EXPRESSION = expression();

const name_state = (token: string): GrammarState => ({
  rules: [match(NAME, token), INTERPOLATION, escape(token), fallback(leave())],
});
const word_state = (token: string): GrammarState => ({
  rules: [match(NAME, token), escape(token), fallback(leave())],
});

const string_body = (quote: string): GrammarState => ({
  rules: [
    match("\\", TOKENS.string_escape, enter("string_escape")),
    match(quote, TOKENS.string, leave()),
    INTERPOLATION,
    fallback({ token: TOKENS.string }),
  ],
});

// what may stand after a number, a unit, a `)` or a variable
const number_state = (point: GrammarRule[]): GrammarState => ({
  rules: [
    match(DIGIT, TOKENS.number),
    ...point,
    match("%", TOKENS.unit, goto("operand_end")),
    match(["_", LETTER], TOKENS.unit, goto("unit")),
    fallback(goto("operand_end")),
  ],
});

const selector_parts = (): GrammarRule[] => [
  on(SPACE),
  ...COMMENTS,
  ...STRINGS,
  JAVASCRIPT,
  INTERPOLATION,
  match("&", TOKENS.selector, enter("parent_suffix")),
  on([".", "#"], enter("class_probe")),
  match(["::", ":"], TOKENS.selector_pseudo, enter("pseudo_name")),
  match("[", TOKENS.punctuation, enter("attribute")),
  match([">", "+", "~", "|", "^"], TOKENS.operator),
  match(",", TOKENS.punctuation),
  match("*", TOKENS.selector),
  match(DIGIT, TOKENS.number, enter("number")),
  match(["-", ...START], TOKENS.selector, enter("element_name")),
  match("\\", TOKENS.selector, enter("escape_element")),
  match("(", TOKENS.punctuation, enter("selector_parens")),
  match(")", TOKENS.punctuation),
];

// a CSS at-rule's prelude, where words style as keywords
const prelude = (paren_state: string): GrammarState => ({
  rules: [
    match("{", TOKENS.punctuation, goto("block")),
    match(";", TOKENS.punctuation, leave()),
    on("}", leave()),
    on(SPACE),
    ...COMMENTS,
    ...STRINGS,
    JAVASCRIPT,
    INTERPOLATION,
    match(["@@", "@", "$"], TOKENS.variable, enter("variable_ref")),
    URL,
    ...NUMBERS,
    match(["-", ...START], TOKENS.keyword, enter("prelude_word")),
    match("(", TOKENS.punctuation, enter(paren_state)),
    match("!", TOKENS.keyword, enter("flag")),
    match([",", ":", "."], TOKENS.punctuation),
    match(["<", ">", "=", "+", "*", "/", "~"], TOKENS.operator),
    escape(TOKENS.keyword),
  ],
});

// what the top level and a block share
const STATEMENTS: GrammarRule[] = [
  on(SPACE),
  ...COMMENTS,
  match("{", TOKENS.punctuation, enter("block")),
  match(";", TOKENS.punctuation),
  ...STRINGS,
  on(INTERPOLATIONS, enter("name_interpolation")),
  on("@", enter("at_probe")),
  // `...` is the operator the mixin call's states read, before `.` reads it
  on("...", enter(scan_at(0))),
  on([".", "#"], enter("call_scan")),
  on("*", enter("star_probe")),
  on("--", enter("custom_probe")),
  on(["-", "_", LETTER, DIGIT], enter("name_probe")),
  on(["&", ":", "[", ">", "+", "~", ",", "|", "%", "\\", NON_ASCII], enter("selector_probe")),
];

export default define_grammar({
  name: "less",
  states: {
    start: { rules: [fallback(goto("stylesheet"))] },
    stylesheet: {
      rules: [
        // a closer with nothing open is punctuation
        match(["}", ")", "]"], TOKENS.punctuation),
        ...STATEMENTS,
      ],
    },
    block: { rules: [...STATEMENTS, match("}", TOKENS.punctuation, leave())] },

    // -----------------------------------------------------------------
    // the statement look-ahead
    // -----------------------------------------------------------------
    ...scan_states(),
    ...escaping("call_scan", "plain_statement", [
      on("...", goto(scan_at(0))),
      on(MAYBE_URLS, goto(`${scan_at(1)}_maybe_url`)),
      on([".", "#", ...NAME]),
      on([...SPACE, ">"], goto("call_scan_gap")),
      on("/*", goto("call_scan_comment")),
      on("//", goto("call_scan_line")),
      ...CALL_ENDS,
    ]),
    call_scan_gap: probe("plain_statement", [
      on([...SPACE, ">"]),
      on("/*", goto("call_scan_comment")),
      on("//", goto("call_scan_line")),
      on([".", "#"], goto("call_scan")),
      ...CALL_ENDS,
    ]),
    call_scan_comment: probe("plain_statement", [on("*/", goto("call_scan_gap"))]),
    call_scan_line: probe("plain_statement", [on("\n", goto("call_scan_gap"))]),
    // what a statement the look-ahead ends at `{` is, by its first character
    block_statement: { rules: [on("@", goto("at_rule")), fallback(goto("selector"))] },
    // and one it ends at `;`, `}` or the end
    plain_statement: {
      rules: [
        on("@", goto("variable_declaration")),
        on([".", "#"], goto("mixin_call")),
        fallback(goto("declaration")),
      ],
    },
    // a selector starts where the statement does, the look-ahead reads
    // nothing and gives the start back
    selector_probe: probe("selector", [fallback(enter("selector"))]),
    // a name, and what comes after it before a colon. less.js's ruleProperty
    // reads \w and interpolations and no escape
    name_probe: probe("selector", [
      on(WORD),
      on("(", enter("mixin_call")),
      on(INTERPOLATIONS, goto("name_interpolation")),
      on(["+:", "+_:"], goto(scan_at(0))),
      on(SPACE, goto("name_gap")),
      on("/*", goto("name_gap_comment")),
      on("//", goto("name_gap_line")),
      on(":", goto(scan_at(0))),
      fallback(enter("selector")),
    ]),
    name_interpolation: probe("selector", [
      on(WORD),
      on("}", goto("name_interpolation_end")),
      fallback(goto("name_probe")),
    ]),
    name_interpolation_end: then("selector", "}", "name_probe", enter("selector")),
    name_gap: probe("selector", [
      on(SPACE),
      on("/*", goto("name_gap_comment")),
      on("//", goto("name_gap_line")),
      on([":", "+:", "+_:"], goto(scan_at(0))),
      fallback(enter("selector")),
    ]),
    name_gap_comment: probe("selector", [on("*/", goto("name_gap"))]),
    name_gap_line: probe("selector", [on("\n", goto("name_gap"))]),
    // `--name` and a colon is a custom property, whatever its value holds, as
    // less.js reads its value to the first `;` or `}` outside brackets
    custom_probe: probe("selector", [
      on(WORD),
      on(INTERPOLATIONS, goto("custom_interpolation")),
      on(SPACE, goto("custom_gap")),
      on("/*", goto("custom_gap_comment")),
      on("//", goto("custom_gap_line")),
      on(":", enter("declaration")),
      fallback(enter("selector")),
    ]),
    custom_interpolation: probe("selector", [
      on(WORD),
      on("}", goto("custom_interpolation_end")),
      fallback(goto("custom_probe")),
    ]),
    custom_interpolation_end: then("selector", "}", "custom_probe", enter("selector")),
    custom_gap: probe("selector", [
      on(SPACE),
      on("/*", goto("custom_gap_comment")),
      on("//", goto("custom_gap_line")),
      on(":", enter("declaration")),
      fallback(enter("selector")),
    ]),
    custom_gap_comment: probe("selector", [on("*/", goto("custom_gap"))]),
    custom_gap_line: probe("selector", [on("\n", goto("custom_gap"))]),
    // `*` and a name is an old property hack, spaces may come between them
    star_probe: probe("selector", [
      on(SPACE),
      on(["_", "-", LETTER], goto("name_probe")),
      on(INTERPOLATIONS, goto("name_interpolation")),
      fallback(enter("selector")),
    ]),
    // `@name` and a colon sets a variable, `(` or `[` after it calls one,
    // `@import` and `@plugin` read options
    at_probe: probe("at_rule", [
      on(["import", "plugin"], goto("at_import")),
      on(WORD, goto("at_word")),
      fallback(enter("at_rule")),
    ]),
    at_import: probe("import_rule", [
      on(WORD, goto("at_word")),
      on(SPACE, goto("at_import_gap")),
      on(":", goto("variable_colon")),
      fallback(enter("import_rule")),
    ]),
    at_import_gap: probe("import_rule", [
      on(SPACE),
      on(":", goto("variable_colon")),
      fallback(enter("import_rule")),
    ]),
    at_word: probe("at_rule", [
      on(WORD),
      on(SPACE, goto("at_word_gap")),
      on(":", goto("variable_colon")),
      on(["(", "["], enter("variable_call")),
      fallback(enter("at_rule")),
    ]),
    at_word_gap: probe("at_rule", [
      on(SPACE),
      on(":", goto("variable_colon")),
      fallback(enter("at_rule")),
    ]),
    // a `{` right after the colon is a detached ruleset, else the statement
    // look-ahead decides
    variable_colon: probe("variable_declaration", [
      on([":", ...SPACE]),
      on("/*", goto("variable_colon_comment")),
      on("//", goto("variable_colon_line")),
      on("{", enter("variable_declaration")),
      fallback(goto(scan_at(0))),
    ]),
    variable_colon_comment: probe("variable_declaration", [on("*/", goto("variable_colon"))]),
    variable_colon_line: probe("variable_declaration", [on("\n", goto("variable_colon"))]),

    // -----------------------------------------------------------------
    // declarations
    // -----------------------------------------------------------------
    declaration: {
      rules: [
        match("--", TOKENS.css_variable, goto("custom_name")),
        match("*", TOKENS.property, goto("star_gap")),
        fallback(goto("property_name")),
      ],
    },
    star_gap: { rules: [on(SPACE), fallback(goto("property_name"))] },
    property_name: {
      rules: [match(WORD, TOKENS.property), INTERPOLATION, fallback(goto("property_gap"))],
    },
    custom_name: {
      rules: [match(WORD, TOKENS.css_variable), INTERPOLATION, fallback(goto("custom_name_gap"))],
    },
    custom_name_gap: {
      rules: [
        on(SPACE),
        ...COMMENTS,
        match(":", TOKENS.punctuation, goto("custom_value")),
        fallback(leave()),
      ],
    },
    // braces nest in a custom property's value, which ends at a `;` or `}`
    // outside them
    custom_value: {
      rules: [
        match(";", TOKENS.punctuation, leave()),
        on("}", leave()),
        match("{", TOKENS.punctuation, enter("custom_braces")),
        ...EXPRESSION,
      ],
    },
    custom_braces: {
      rules: [
        match("}", TOKENS.punctuation, leave()),
        match("{", TOKENS.punctuation, enter("custom_braces")),
        ...EXPRESSION,
      ],
    },
    // `+` or `+_` before the colon merges values
    property_gap: {
      rules: [
        on(SPACE),
        ...COMMENTS,
        match(["+_", "+"], TOKENS.operator),
        match(":", TOKENS.punctuation, goto("value")),
        fallback(leave()),
      ],
    },
    // `@{name}` starts a property name too
    variable_declaration: {
      rules: [
        match("@{", TOKENS.punctuation, goto("property_name_interpolation")),
        match("@", TOKENS.variable, goto("variable_name")),
      ],
    },
    property_name_interpolation: {
      rules: [
        match(WORD, TOKENS.variable),
        match("}", TOKENS.punctuation, goto("property_name")),
        fallback(goto("property_name")),
      ],
    },
    variable_name: { rules: [match(WORD, TOKENS.variable), fallback(goto("variable_gap"))] },
    variable_gap: {
      rules: [
        on(SPACE),
        ...COMMENTS,
        match(":", TOKENS.punctuation, goto("value")),
        fallback(leave()),
      ],
    },
    // a value, a variable's a detached ruleset or a map when it opens a block
    value: {
      rules: [
        match(";", TOKENS.punctuation, leave()),
        on("}", leave()),
        match("{", TOKENS.punctuation, goto("block")),
        ...EXPRESSION,
      ],
    },
    // `@name()` and `@name[key]` call a detached ruleset or look in a map
    variable_call: { rules: [match("@", TOKENS.variable, goto("variable_call_name"))] },
    variable_call_name: { rules: [match(WORD, TOKENS.variable), fallback(goto("mixin_call"))] },

    // -----------------------------------------------------------------
    // mixins
    // -----------------------------------------------------------------
    mixin_call: {
      rules: [
        match(";", TOKENS.punctuation, leave()),
        on("}", leave()),
        match("{", TOKENS.punctuation, goto("block")),
        on(SPACE),
        ...COMMENTS,
        on([".", "#"], enter("call_part")),
        match(">", TOKENS.operator),
        ...EXPRESSION,
      ],
    },
    // a part before `>`, `.` or `#` is a namespace, the last the mixin
    ...escaping("call_part", "call_function", [
      on(NAME),
      on(SPACE, goto("call_part_gap")),
      on([">", ".", "#"], enter("call_namespace")),
      fallback(enter("call_function")),
    ]),
    call_part_gap: probe("call_function", [
      on(SPACE),
      on([">", ".", "#"], enter("call_namespace")),
      fallback(enter("call_function")),
    ]),
    call_namespace: { rules: [match([".", "#"], TOKENS.namespace, goto("namespace_name"))] },
    namespace_name: name_state(TOKENS.namespace),
    call_function: { rules: [match([".", "#"], TOKENS.function, goto("function_name"))] },
    function_name: name_state(TOKENS.function),

    // -----------------------------------------------------------------
    // expressions
    // -----------------------------------------------------------------
    // a `;` separates arguments and a `{` opens a detached ruleset, a `}`
    // with no `{` gives the end of the block back
    parens: {
      rules: [
        match(")", TOKENS.punctuation, goto("operand_end")),
        match("{", TOKENS.punctuation, enter("block")),
        on("}", leave()),
        ...EXPRESSION,
      ],
    },
    // `[key]` after a variable or a call looks the key up
    lookup: {
      rules: [
        match("]", TOKENS.punctuation, goto("operand_end")),
        on([";", "{", "}"], leave()),
        match(["@@", "@", "$"], TOKENS.variable, enter("variable_ref")),
        match(NAME, TOKENS.property, enter("word_key")),
        ...expression(false),
      ],
    },
    interpolation: {
      rules: [
        match(WORD, TOKENS.variable),
        match("}", TOKENS.punctuation, leave()),
        fallback(leave()),
      ],
    },
    variable_ref: { rules: [match(WORD, TOKENS.variable), fallback(goto("variable_end"))] },
    // lookups and calls after a variable, and no more of its name
    variable_end: {
      rules: [
        match("[", TOKENS.punctuation, enter("lookup")),
        match("(", TOKENS.punctuation, enter("parens")),
        fallback(goto("operand_end")),
      ],
    },
    // `! important`, with spaces between, as less.js's important reads it
    flag: {
      rules: [on(" "), match(LETTER, TOKENS.keyword, goto("flag_word")), fallback(leave())],
    },
    flag_word: { rules: [match(LETTER, TOKENS.keyword), fallback(leave())] },
    javascript: {
      rules: [match("`", TOKENS.string, leave()), fallback({ token: TOKENS.string })],
    },
    // `#` and 3, 4, 6 or 8 hex digits not followed by a name or `.`, `#` or
    // `[` is a color, as less.js's color reads it. each digit adds a state,
    // eight at most. a name after `#` before `.`, `#`, `(` or `>`, spaces
    // between, is a mixin call, as less.js reads one before a color
    ...(() => {
      const NAME_BUT_HEX = [
        "_",
        range([
          ["g", "z"],
          ["G", "Z"],
        ]),
        NON_ASCII,
        "\\",
        ".",
      ];
      const decide = (digits: number) =>
        [3, 4, 6, 8].includes(digits) ? "hash_color" : "hash_word";
      const states: Record<string, GrammarState> = {
        hash: probe("hash_word", [
          on(HEX, enter("hash_1")),
          on(NAME_BUT_HEX, goto("hash_call")),
          fallback(enter("hash_word")),
        ]),
      };
      for (let digits = 1; digits <= 8; digits++) {
        states[`hash_${digits}`] = probe(decide(digits), [
          on(HEX, enter(digits < 8 ? `hash_${digits + 1}` : "hash_word")),
          on(NAME_BUT_HEX, goto("hash_call")),
          ...(decide(digits) === "hash_word" ? [on([...SPACE, "(", ">"], goto("hash_call"))] : []),
          on(["#", "["], enter("hash_word")),
          fallback(enter(decide(digits))),
        ]);
      }
      return states;
    })(),
    ...escaping("hash_call", "hash_word", [
      on(NAME),
      on([".", "#", "(", ">"], enter("value_call")),
      on(SPACE, goto("hash_call_gap")),
      fallback(enter("hash_word")),
    ]),
    hash_call_gap: probe("hash_word", [
      on(SPACE),
      on([".", "#", ">"], enter("value_call")),
      fallback(enter("hash_word")),
    ]),
    // the names of a mixin call in a value, its arguments read as the value's
    value_call: {
      rules: [
        on(SPACE),
        on([".", "#"], enter("call_part")),
        match(">", TOKENS.operator),
        fallback(leave()),
      ],
    },
    hash_color: { rules: [match("#", TOKENS.number, goto("hex_color"))] },
    hex_color: { rules: [match(HEX, TOKENS.number), fallback(leave())] },
    hash_word: { rules: [match("#", TOKENS.identifier, goto("hash_name"))] },
    hash_name: word_state(TOKENS.identifier),
    number: number_state([match(".", TOKENS.number, goto("fraction"))]),
    fraction: number_state([]),
    unit: { rules: [match(["_", LETTER], TOKENS.unit), fallback(goto("operand_end"))] },
    // `-` right after an operand is subtraction, as less.js reads `1-2`
    operand_end: { rules: [match("-", TOKENS.operator, leave()), fallback(leave())] },
    unicode_range: {
      rules: [match([HEX, "?", "-"], TOKENS.number), fallback(leave())],
    },
    // `.name` in a value calls a mixin, the names of one when `.`, `#` or `>`
    // joins more to it, `.` alone is punctuation
    dot_probe: probe("dot", [on(["-", ...START, "\\"], goto("dot_call")), fallback(enter("dot"))]),
    ...escaping("dot_call", "call_function", [
      on(NAME),
      on([".", "#", ">"], enter("value_call")),
      on(SPACE, goto("dot_call_gap")),
      fallback(enter("call_function")),
    ]),
    dot_call_gap: probe("call_function", [
      on(SPACE),
      on([".", "#", ">"], enter("value_call")),
      fallback(enter("call_function")),
    ]),
    dot: { rules: [match(".", TOKENS.punctuation, leave())] },
    // `%(` formats a string, `%` alone is an operator
    percent_probe: probe("percent", [on("(", enter("format")), fallback(enter("percent"))]),
    format: { rules: [match("%", TOKENS.function, leave())] },
    percent: { rules: [match("%", TOKENS.operator, leave())] },
    // a name in an expression: function before `(`, property before `:`
    ...escaping("word_probe", "word_plain", [
      on(NAME),
      on("(", enter("word_function")),
      on(":", enter("word_key")),
      fallback(enter("word_plain")),
    ]),
    word_function: word_state(TOKENS.function),
    // an old IE filter, `progid:` and a dotted name before `(`, is one call
    // the look-ahead starts after `progid:`
    progid_probe: probe("word_plain", [
      on([...WORD, "."]),
      on("(", enter("progid")),
      fallback(enter("word_plain")),
    ]),
    progid: { rules: [match([...WORD, ".", ":"], TOKENS.function), fallback(leave())] },
    word_key: word_state(TOKENS.property),
    word_plain: word_state(TOKENS.identifier),
    // a name that starts with an escape
    escaped_word: {
      rules: [
        match(HEX, TOKENS.identifier, goto("escaped_word_hex")),
        fallback({ token: TOKENS.identifier, ...goto("word_plain") }),
      ],
    },
    escaped_word_hex: {
      rules: [
        match(HEX, TOKENS.identifier),
        match(" ", TOKENS.identifier, goto("word_plain")),
        fallback(goto("word_plain")),
      ],
    },
    ...whole("keyword_end", "keyword_word", goto("word_probe")),
    keyword_word: { rules: [match(LETTER, TOKENS.keyword), fallback(leave())] },
    ...whole("boolean_end", "boolean_word", goto("word_probe")),
    boolean_word: { rules: [match(LETTER, TOKENS.boolean), fallback(leave())] },
    // `-` before a digit is a sign, before `-` a custom property's name,
    // before a name part of it, else an operator
    minus_probe: probe("minus_operator", [
      on([DIGIT, ...DECIMALS], enter("negative_number")),
      on("-", enter("dashed_name")),
      on(["_", LETTER, NON_ASCII, "\\"], goto("word_probe")),
      fallback(enter("minus_operator")),
    ]),
    negative_number: { rules: [match("-", TOKENS.number, goto("number"))] },
    minus_operator: { rules: [match("-", TOKENS.operator, leave())] },
    dashed_name: word_state(TOKENS.css_variable),

    // `url(` reads a string, a variable or the raw text up to `)` as the url
    url_probe: probe("url", [fallback(enter("url"))]),
    url: {
      rules: [match("url", TOKENS.function), match("(", TOKENS.punctuation, goto("url_start"))],
    },
    url_start: {
      rules: [
        match(")", TOKENS.punctuation, leave()),
        on("}", leave()),
        on(SPACE),
        ...STRINGS,
        INTERPOLATION,
        match(["@@", "@", "$"], TOKENS.variable, enter("variable_ref")),
        fallback(goto("url_body")),
      ],
    },
    url_body: {
      rules: [
        match(")", TOKENS.punctuation, leave()),
        on("}", leave()),
        match(["\\(", "\\)", "\\'", '\\"', "\\\\"], TOKENS.string),
        INTERPOLATION,
        ...STRINGS,
        match("(", TOKENS.punctuation, enter("parens")),
        on(SPACE),
        fallback({ token: TOKENS.string }),
      ],
    },

    // -----------------------------------------------------------------
    // selectors
    // -----------------------------------------------------------------
    selector: {
      rules: [
        match("{", TOKENS.punctuation, goto("block")),
        match(";", TOKENS.punctuation, leave()),
        on("}", leave()),
        on("when", enter("when_end")),
        ...selector_parts(),
      ],
    },
    ...whole("when_end", "guard_start", enter("element_name"), goto("guard_start")),
    guard_start: { rules: [match("when", TOKENS.keyword, goto("guard"))] },
    // a guard's conditions, up to the block
    guard: {
      rules: [
        match("{", TOKENS.punctuation, goto("block")),
        match(";", TOKENS.punctuation, leave()),
        on("}", leave()),
        match("(", TOKENS.punctuation, enter("selector_parens")),
        ...EXPRESSION,
      ],
    },
    // brackets in a selector, a guard or an at-rule's prelude: a `;` in them
    // separates a mixin's params, a brace gives the block back
    selector_parens: {
      rules: [
        match(")", TOKENS.punctuation, leave()),
        match("(", TOKENS.punctuation, enter("selector_parens")),
        on(["{", "}"], leave()),
        ...EXPRESSION,
      ],
    },
    // and in an at-rule's prelude a `.` starts a class, as in `@scope (.a)`
    prelude_parens: {
      rules: [
        match(")", TOKENS.punctuation, leave()),
        match("(", TOKENS.punctuation, enter("prelude_parens")),
        on(["{", "}"], leave()),
        ...NUMBERS,
        on(".", enter("class_probe")),
        ...EXPRESSION,
      ],
    },
    parent_suffix: name_state(TOKENS.selector_class),
    // `.name` or `#name` before `(` is a mixin's name, else a class or an id
    ...escaping("class_probe", "class_start", [
      on(NAME),
      on(INTERPOLATIONS, goto("class_interpolation")),
      on(SPACE, goto("class_gap")),
      on("(", enter("call_function")),
      fallback(enter("class_start")),
    ]),
    class_interpolation: probe("class_start", [
      on(WORD),
      on("}", goto("class_interpolation_end")),
      fallback(goto("class_probe")),
    ]),
    class_interpolation_end: then("class_start", "}", "class_probe", enter("class_start")),
    class_gap: probe("class_start", [
      on(SPACE),
      on("(", enter("call_function")),
      fallback(enter("class_start")),
    ]),
    class_start: {
      rules: [
        match(".", TOKENS.selector_class, goto("class_name")),
        match("#", TOKENS.selector_id, goto("id_name")),
      ],
    },
    class_name: name_state(TOKENS.selector_class),
    id_name: name_state(TOKENS.selector_id),
    element_name: name_state(TOKENS.selector),
    pseudo_name: {
      rules: [
        match(NAME, TOKENS.selector_pseudo),
        INTERPOLATION,
        escape(TOKENS.selector_pseudo),
        match("(", TOKENS.punctuation, goto("pseudo_args")),
        fallback(leave()),
      ],
    },
    // `:extend(.a all)` and `:not(.b)`
    pseudo_args: {
      rules: [
        match(")", TOKENS.punctuation, leave()),
        match("(", TOKENS.punctuation, enter("pseudo_args")),
        on(["{", "}"], leave()),
        match(";", TOKENS.punctuation),
        on("all", enter("all_end")),
        ...selector_parts(),
      ],
    },
    ...whole("all_end", "keyword_word", enter("element_name")),
    attribute: {
      rules: [
        match("]", TOKENS.punctuation, leave()),
        on([";", "{", "}"], leave()),
        on(SPACE),
        ...COMMENTS,
        ...STRINGS,
        JAVASCRIPT,
        INTERPOLATION,
        match("(", TOKENS.punctuation, enter("selector_parens")),
        match(["~=", "|=", "^=", "$=", "*=", "="], TOKENS.operator),
        match("~", TOKENS.operator),
        match([...NAME, "*", "|"], TOKENS.attribute),
        escape(TOKENS.attribute),
      ],
    },

    // -----------------------------------------------------------------
    // at-rules
    // -----------------------------------------------------------------
    // `@{name}` starts a selector too
    at_rule: {
      rules: [
        match("@{", TOKENS.punctuation, goto("selector_interpolation")),
        match("@", TOKENS.keyword, goto("at_name")),
      ],
    },
    selector_interpolation: {
      rules: [
        match(WORD, TOKENS.variable),
        match("}", TOKENS.punctuation, goto("selector")),
        fallback(goto("selector")),
      ],
    },
    at_name: {
      rules: [match(NAME, TOKENS.keyword), escape(TOKENS.keyword), fallback(goto("prelude"))],
    },
    prelude: prelude("prelude_parens"),
    prelude_word: name_state(TOKENS.keyword),
    import_rule: { rules: [match("@", TOKENS.keyword, goto("import_name"))] },
    import_name: { rules: [match(LETTER, TOKENS.keyword), fallback(goto("import_prelude"))] },
    import_prelude: prelude("import_options"),
    // `(reference, optional)`
    import_options: {
      rules: [
        match(")", TOKENS.punctuation, leave()),
        on([";", "{", "}"], leave()),
        on(SPACE),
        ...COMMENTS,
        ...STRINGS,
        match(",", TOKENS.punctuation),
        match(NAME, TOKENS.keyword),
      ],
    },

    // -----------------------------------------------------------------
    // comments and strings
    // -----------------------------------------------------------------
    line_comment: { rules: [on("\n", leave()), fallback({ token: TOKENS.comment })] },
    block_comment: {
      rules: [match("*/", TOKENS.comment, leave()), fallback({ token: TOKENS.comment })],
    },
    string_double: string_body('"'),
    string_single: string_body("'"),
    string_escape: { rules: [fallback({ token: TOKENS.string_escape, exit: true })] },
    ...ESCAPE_STATES,
  },
});
