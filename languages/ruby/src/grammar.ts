// Ruby grammar.
//
// Reads a file the way Ruby's own lexer does in the common cases, so a
// string, symbol, regular expression, percent literal, heredoc or comment
// starts and ends where Ruby starts and ends it.
//
// Scope:
//   - keywords, `defined?`, `true`/`false` as booleans and `nil` as null.
//     Keywords after `.`, `&.` and `def` are method names, and a keyword
//     right before `:` is a hash key (`class: "x"`).
//   - method definitions: plain names with `?`, `!` or a setter `=`,
//     operator methods (`def <=>`, `def []=`, `def -@`), `def self.name`,
//     endless definitions (`def area = w * h`). The name is a function.
//   - symbols: `:name`, `:name?`, `:@ivar`, `:$global`, operator symbols
//     (`:<=>`, `:[]=`), quoted symbols with interpolation (`:"a#{b}"`), and
//     `name:` hash keys and keyword arguments (a reclassifier marks the key).
//   - strings in `"`, `'` and backticks, with escapes and `#{}`
//     interpolation, nested to any depth, and the `#@ivar`, `#@@cvar`,
//     `#$global` shorthands.
//   - percent literals `%() %q %Q %w %W %i %I %r %s %x` with any ASCII
//     punctuation delimiter, the four bracket pairs nesting.
//   - regular expressions in `/` and `%r` with flags, interpolation and
//     escapes. A `/` reads as a regular expression where Ruby expects an
//     operand: at the start of an expression, after an operator or keyword,
//     and after a method name and a space when no space follows (`puts /x/`).
//     Elsewhere it divides. `%`, `<<` and `?` are read the same way.
//   - heredoc openers `<<~ID`, `<<-ID`, `<<ID`, with quoted ids. The grammar
//     reads the opener; a reclassifier reads the bodies, several per line,
//     since a body's end depends on its opener's id.
//   - `?a` character literals with escapes (`?\n`, `?\C-a`, `?\u{1F600}`).
//   - numbers: `1_000`, `0x`, `0b`, `0o`, `0d`, floats with exponents, and
//     the `r`, `i` and `ri` suffixes.
//   - `@ivar`, `@@cvar`, `$global`, `$1`, `$~` and the other special globals.
//   - constants and `::`, the name after `class` or `module` as a class name.
//   - block parameters in `do |a, b|` and `{ |x| }`.
//   - `#` comments, `=begin`/`=end` at the start of a line, and `__END__`,
//     after which the rest of the file is data, read as a comment.
//   - safe navigation `&.`, pattern matching `in` and `=>`, lambdas `->`.
//
// Unfinished input:
//   - a string, symbol, regular expression, percent literal or heredoc runs
//     to its terminator or to the end of the input, as Ruby reads it, since
//     all of them can span lines. An open `#{` runs to its `}`.
//   - a `#` comment ends at the line end. Block parameters end at the line
//     end, a quoted heredoc id at the line end.
//
// Known limitations:
//   - Ruby decides `foo /x/` against `foo / x` by whether `foo` is a local
//     variable. The grammar does not track variables: a name, a space and
//     then `/`, `%`, `<<`, `?` or `:` with no space after starts a literal.
//   - a heredoc opened inside a string that is still open at the end of the
//     opener's line leaves that string closed after the body.
//   - percent literals with a delimiter outside ASCII, symbols whose first
//     character is outside ASCII (`:é`) and punctuation globals inside a
//     string shorthand (`"#$!"`) are not read.
//   - a capitalized method call with no parentheses (`Integer "1"`) is a
//     constant, as Ruby cannot tell either without knowing the methods.
//   - the grammar alone reads a heredoc's opener but not its body, and
//     keys as a name and a colon; the reclassifiers make the body a string
//     and `name:` or `"name":` a property.
//   - the state stack holds 256 frames: past 256 open braces, strings or
//     brackets the colors are wrong, though nothing throws.

import { enter, fallback, goto, keyword, leave, match, on, range } from "@twinkleplop/core";
import * as TOKENS from "@twinkleplop/core/tokens";
import { define_grammar } from "@twinkleplop/core/compile";
import type { GrammarRule, GrammarState } from "@twinkleplop/core";

// the opener of a heredoc, `<<~ID`: the reclassifier finds the body from it
// and gives it the string token
export const HEREDOC_OPEN = "heredoc_open";
// the `:` after a name that makes it a hash key, `a: 1`; the reclassifier
// turns the name and the colon into a property
export const LABEL_COLON = "label_colon";

// every code unit outside ASCII: Ruby takes any of them in a name
const WIDE: [number, number] = [0x80, 0xffff];
// the two halves of a character past U+FFFF
const HIGH = range([[0xd800, 0xdbff]]);
const LOW = range([[0xdc00, 0xdfff]]);
const NAME_START = range([["a", "z"], ["A", "Z"], ["_", "_"], WIDE]);
const NAME_CHAR = range([["a", "z"], ["A", "Z"], ["0", "9"], ["_", "_"], WIDE]);
const LOWER_START = range([["a", "z"], ["_", "_"], WIDE]);
const UPPER = range([["A", "Z"]]);
const DIGIT = range([["0", "9"]]);
const HEX = range([
  ["0", "9"],
  ["a", "f"],
  ["A", "F"],
]);
const OCTAL = range([["0", "7"]]);
const ASCII_NAME_START = [..."abcdefghijklmnopqrstuvwxyz", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ", "_"];

const SPACE = [" ", "\t", "\f", "\v", "\r"];
const BLANKS = [...SPACE, "\n"];
// what may follow the `:` of a symbol
const SYMBOL_STARTS = [NAME_START, '"', "'", "@", "$", ..."[<=>!~+-*/%&|^`"];

// keywords by what may follow them
const VALUE_KEYWORDS = ["end", "self", "redo", "retry", "__FILE__", "__LINE__", "__ENCODING__"];
const ARGUMENT_KEYWORDS = ["super", "yield"];
const EXPRESSION_KEYWORDS = [
  ...["BEGIN", "END", "and", "begin", "break", "case", "else", "elsif", "ensure"],
  ...["for", "if", "in", "next", "not", "or", "rescue", "return", "then", "unless"],
  ...["until", "when", "while"],
];
const ALL_KEYWORDS = [
  ...VALUE_KEYWORDS,
  ...ARGUMENT_KEYWORDS,
  ...EXPRESSION_KEYWORDS,
  ...["class", "module", "def", "do", "alias", "undef", "true", "false", "nil"],
];
// `if: x` is a hash key. Not for the names that can come before `::`
const KEYWORD_LABELS = ALL_KEYWORDS.filter(
  (k) => !["self", "true", "false", "nil", "__FILE__", "__LINE__", "__ENCODING__"].includes(k),
).map((k) => `${k}:`);

const KEYWORD_METHODS = ALL_KEYWORDS.flatMap((k) => [`${k}?`, `${k}!`]);

// the operators a method can be named after, longest first is up to the
// compiler
const OPERATOR_METHODS = [
  ...["[]=", "[]", "<=>", "===", "==", "=~", "!~", "!=", "!", "~", "+@", "-@", "!@", "~@"],
  ...["**", "+", "-", "*", "/", "%", "<<", ">>", "<=", ">=", "<", ">", "&", "|", "^", "`"],
];

const PUNCTUATION = ["(", "[", ",", ";"];
const OPERATORS = [
  ...["**=", "**", "*=", "*", "+=", "+", "-=", "-", "->", "===", "==", "=~", "=>", "=", "!="],
  ...["!~", "!", "<=>", "<=", "<<=", ">=", ">>=", ">>", ">", "<", "&&=", "&&", "&=", "&"],
  ...["||=", "||", "|=", "|", "^=", "^", "~", "...", ".."],
];
// operators that are not literal openers where an operand is expected
const ALWAYS_OPERATORS = OPERATORS;
// and the ones that are, read as operators after an operand
const VALUE_OPERATORS = ["/=", "/", "%=", "%", "<<", "?"];

// special globals: `$~`, `$!`, `$0` and the rest. `$-w` is below
const GLOBAL_SPECIALS = [..."~*$?!@/\\;,.=:<>\"&'`+"].map((c) => `$${c}`);

// percent literal delimiters: brackets nest, the rest close themselves
const BRACKETS: [string, string, string][] = [
  ["(", ")", "paren"],
  ["[", "]", "bracket"],
  ["{", "}", "brace"],
  ["<", ">", "angle"],
];
const SAME_DELIMITERS = [..."!\"#$%&'*+,-./:;=?@^`|~"];
const delimiter_name = (d: string) => `x${d.charCodeAt(0).toString(16)}`;

// percent literal kinds: the token, whether `#{}` interpolates, whether the
// close takes regex flags
type Kind = { token: string; interp: boolean; regex?: boolean };
const KINDS: Record<string, Kind> = {
  istr: { token: TOKENS.string, interp: true },
  rstr: { token: TOKENS.string, interp: false },
  isym: { token: TOKENS.constant, interp: true },
  rsym: { token: TOKENS.constant, interp: false },
  regex: { token: TOKENS.regex, interp: true, regex: true },
};
const PERCENT_TYPES: [string, string][] = [
  ["Q", "istr"],
  ["W", "istr"],
  ["x", "istr"],
  ["q", "rstr"],
  ["w", "rstr"],
  ["I", "isym"],
  ["i", "rsym"],
  ["s", "rsym"],
  ["r", "regex"],
];

const states: Record<string, GrammarState> = {};
const add = (name: string, rules: GrammarRule[], extra: Partial<GrammarState> = {}) => {
  states[name] = { rules, ...extra };
};

// -------------------------------------------------------------------------
// code, once at the top level and once inside `{ }` and `#{ }`
// -------------------------------------------------------------------------
//
// Each container has the same modes. `line` is the start of a line, `beg`
// where an operand is expected, `arg` right after a name, `argsp` after a
// name and a space, `end` after an operand, `dot` after `.`, `&.` or `::`.
// A literal is entered from the `lit` mode, so it returns to `lit` and goes
// on as after an operand; a `?` from the `chr` mode, which goes on as where
// an operand is expected, since it was either a character or `? :`.

function container(c: string, inside: boolean) {
  const s = (mode: string) => `${c}_${mode}`;
  const close: GrammarRule = inside
    ? match("}", TOKENS.punctuation, leave())
    : match("}", TOKENS.punctuation, goto(s("end")));

  const common: GrammarRule[] = [
    close,
    match("#", TOKENS.comment, enter("comment")),
    on(SPACE),
    on("\n", goto(s("line"))),
    on(["\\\n", "\\\r\n"]),
  ];

  // after `.` and `&.` a method name, after `::` a constant or a method
  const navigation: GrammarRule[] = [
    match(["&.", "."], TOKENS.punctuation, goto(s("dot"))),
    match("::", TOKENS.punctuation, goto(s("scope"))),
  ];

  // what starts with a name character: never right after a name, whose
  // characters these would cut short
  const names: GrammarRule[] = [
    // `next?`, `in?(list)`, `save!` are method names
    match(KEYWORD_METHODS, TOKENS.identifier, goto(s("arg"))),
    keyword(VALUE_KEYWORDS, goto(s("value"))),
    keyword(ARGUMENT_KEYWORDS, goto(s("arg"))),
    keyword(EXPRESSION_KEYWORDS, goto(s("beg"))),
    match("defined?", TOKENS.keyword, goto(s("beg"))),
    keyword(["true", "false"], goto(s("value")), TOKENS.boolean),
    keyword(["nil"], goto(s("value")), TOKENS["null"]),
    keyword(["def"], goto(s("fname"))),
    keyword(["class", "module"], goto(s("cls"))),
    keyword(["do"], goto(s("do"))),
    keyword(["alias"], goto(s("alias"))),
    keyword(["undef"], goto(s("undef"))),
    match(LOWER_START, TOKENS.identifier, goto(s("arg"))),
    match(UPPER, TOKENS.constant, goto(s("const"))),
    match(["0x", "0X", "0b", "0B", "0o", "0O", "0d", "0D"], TOKENS.number, goto(s("radix"))),
    match(DIGIT, TOKENS.number, goto(s("num"))),
  ];
  const others: GrammarRule[] = [
    match(["@@", "@"], TOKENS.variable, goto(s("var"))),
    match(GLOBAL_SPECIALS, TOKENS.variable, goto(s("end"))),
    match(["$-", "$"], TOKENS.variable, goto(s("var"))),
    on(['"', "'", "`"], goto(s("quote"))),
    on("{", goto(s("brace"))),
    match([")", "]"], TOKENS.punctuation, goto(s("end"))),
    match(PUNCTUATION, TOKENS.punctuation, goto(s("beg"))),
    ...navigation,
  ];

  // where an operand is expected: literal openers come first
  const operand: GrammarRule[] = [
    match(KEYWORD_LABELS, TOKENS.property, goto(s("beg"))),
    on(["/", "%", "<"], goto(s("lit"))),
    on(":", enter(s("colon"))),
    on("?", goto(s("chr"))),
    ...names,
    ...others,
    match(ALWAYS_OPERATORS, TOKENS.operator, goto(s("beg"))),
  ];

  // after an operand: `/`, `%`, `<<` and `?` are operators
  const operator: GrammarRule[] = [
    ...others,
    match(VALUE_OPERATORS, TOKENS.operator, goto(s("beg"))),
    match(ALWAYS_OPERATORS, TOKENS.operator, goto(s("beg"))),
    match(":", TOKENS.punctuation, goto(s("beg"))),
  ];

  add(s("line"), [
    on("\n"),
    // `=begin` and `=end` stand alone or before a space
    match("=begin\n", TOKENS.comment, enter("embdoc_line")),
    match(["=begin ", "=begin\t", "=begin\r"], TOKENS.comment, enter("embdoc")),
    keyword(["__END__"], goto("data")),
    fallback(goto(s("beg"))),
  ]);
  add(s("beg"), [...common, ...operand]);
  add(s("argsp"), [
    // `foo / 2` and `foo %= 2` divide, `foo /x/` is a regular expression
    on(["/", "%"], enter(s("spaced"))),
    ...common,
    ...operand,
  ]);
  add(s("arg"), [
    on(SPACE, goto(s("argsp"))),
    // `empty?`, `save!`, but `a != b`
    match(["?", "!"], TOKENS.identifier),
    match(NAME_CHAR, TOKENS.identifier),
    match(":", LABEL_COLON, goto(s("beg"))),
    ...common,
    ...operator,
  ]);
  add(s("end"), [...common, ...names, ...operator]);
  const after_dot = (constant: boolean): GrammarRule[] => [
    on(SPACE),
    on("\n"),
    match("#", TOKENS.comment, enter("comment")),
    ...(constant ? [match(UPPER, TOKENS.constant, goto(s("const")))] : []),
    match(NAME_START, TOKENS.identifier, goto(s("arg"))),
    match(OPERATOR_METHODS, TOKENS.identifier, goto(s("arg"))),
    fallback(goto(s("beg"))),
  ];
  add(s("dot"), after_dot(false));
  add(s("scope"), after_dot(true));
  add(s("const"), [
    match(NAME_CHAR, TOKENS.constant),
    match("::", TOKENS.punctuation, goto(s("scope"))),
    match(":", LABEL_COLON, goto(s("beg"))),
    fallback(goto(s("end"))),
  ]);
  // after `self`, `nil` and the other keywords that are values: `self::X`
  // is a scope, `self: x` a key
  add(s("value"), [
    match("::", TOKENS.punctuation, goto(s("scope"))),
    match(":", LABEL_COLON, goto(s("beg"))),
    fallback(goto(s("end"))),
  ]);
  add(s("var"), [match(NAME_CHAR, TOKENS.variable), fallback(goto(s("end")))]);

  // numbers
  const exponent = ["e", "E"].flatMap((e) =>
    ["", "+", "-"].flatMap((sign) => [..."0123456789"].map((d) => e + sign + d)),
  );
  const suffix = keyword(["r", "i", "ri"], goto(s("end")), TOKENS.number);
  add(s("num"), [
    match([DIGIT, "_"], TOKENS.number),
    match(
      [..."0123456789"].map((d) => `.${d}`),
      TOKENS.number,
      goto(s("frac")),
    ),
    match(exponent, TOKENS.number, goto(s("exp"))),
    suffix,
    fallback(goto(s("end"))),
  ]);
  add(s("frac"), [
    match([DIGIT, "_"], TOKENS.number),
    match(exponent, TOKENS.number, goto(s("exp"))),
    suffix,
    fallback(goto(s("end"))),
  ]);
  add(s("exp"), [match([DIGIT, "_"], TOKENS.number), suffix, fallback(goto(s("end")))]);
  add(s("radix"), [match([HEX, "_"], TOKENS.number), suffix, fallback(goto(s("end")))]);

  // after `def`: the name, maybe after `self.` or `Const.`
  add(s("fname"), [
    on(SPACE),
    keyword(["self"], goto(s("frecv"))),
    match(UPPER, TOKENS.constant, goto(s("frecv"))),
    match(LOWER_START, TOKENS["function"], goto(s("fafter"))),
    match(OPERATOR_METHODS, TOKENS["function"], goto(s("arg"))),
    fallback(goto(s("beg"))),
  ]);
  add(s("frecv"), [
    match(NAME_CHAR, TOKENS.constant),
    match(".", TOKENS.punctuation, goto(s("fname"))),
    fallback(goto(s("end"))),
  ]);
  add(s("fafter"), [
    match(NAME_CHAR, TOKENS["function"]),
    match(["?", "!"], TOKENS["function"], goto(s("arg"))),
    match(["===", "==", "=~", "=>"], TOKENS.operator, goto(s("beg"))),
    // `def name=(value)` is a setter, `def name = value` is endless
    match("=", TOKENS["function"], goto(s("arg"))),
    match(".", TOKENS.punctuation, goto(s("fname"))),
    fallback(goto(s("arg"))),
  ]);

  // after `class` or `module`: `class << self`, `class A::B < C`
  add(s("cls"), [
    on(SPACE),
    match("<<", TOKENS.operator, goto(s("beg"))),
    match("::", TOKENS.punctuation),
    match(UPPER, TOKENS.class_name, goto(s("clsname"))),
    fallback(goto(s("beg"))),
  ]);
  add(s("clsname"), [
    match(NAME_CHAR, TOKENS.class_name),
    match("::", TOKENS.punctuation, goto(s("cls"))),
    fallback(goto(s("end"))),
  ]);

  // after `alias` and `undef`: method names, which Ruby reads as symbols,
  // and globals
  // `alias new old`, `undef a, b`: each name is entered from its own state,
  // so a name is read once and what follows the second goes on as code
  const method_name: GrammarRule[] = [
    match(":", TOKENS.constant, enter("symbol")),
    match(NAME_START, TOKENS.constant, enter("symbol_name")),
    match(GLOBAL_SPECIALS, TOKENS.variable, enter("alias_after")),
    match(["$-", "$"], TOKENS.variable, enter("alias_global")),
    match(OPERATOR_METHODS, TOKENS.constant, enter("alias_after")),
  ];
  const name_starts = [NAME_START, ":", "$", ..."[<=>!~+-*/%&|^`"];
  add(s("alias"), [on(SPACE), on(name_starts, goto(s("alias_first"))), fallback(goto(s("end")))]);
  add(s("alias_first"), [
    ...method_name,
    on(SPACE, goto(s("alias_second"))),
    fallback(goto(s("end"))),
  ]);
  add(s("alias_second"), [
    on(SPACE),
    on(name_starts, goto(s("alias_last"))),
    fallback(goto(s("end"))),
  ]);
  add(s("alias_last"), [...method_name, fallback(goto(s("end")))]);
  add(s("undef"), [on(SPACE), on(name_starts, goto(s("undef_name"))), fallback(goto(s("end")))]);
  add(s("undef_name"), [
    ...method_name,
    match(",", TOKENS.punctuation, goto(s("undef"))),
    fallback(goto(s("end"))),
  ]);

  // after `do`: block parameters
  add(s("do"), [
    on(SPACE),
    match("||", TOKENS.punctuation, goto(s("beg"))),
    match("|", TOKENS.punctuation, enter("params")),
    fallback(goto(s("beg"))),
  ]);

  // literal openers, returning here to go on as after an operand
  // a literal is entered from a state of its kind and returns to it, which
  // goes on as after an operand. Only the same kind can follow at once:
  // `"a" "b"` is one string, `"a"/2` divides. A quoted string with `:`
  // right after it is a hash key
  add(s("lit"), [
    on(['"', "'", "`"], goto(s("quote"))),
    on("/", goto(s("slash"))),
    on("%", goto(s("percent"))),
    on("<", goto(s("heredoc"))),
    on(":", goto(s("sym"))),
    fallback(goto(s("end"))),
  ]);
  add(s("quote"), [
    ...QUOTE_OPENERS,
    match("::", TOKENS.punctuation, goto(s("scope"))),
    match(":", LABEL_COLON, goto(s("beg"))),
    fallback(goto(s("end"))),
  ]);
  add(s("slash"), [match("/", TOKENS.regex, enter("regex")), fallback(goto(s("end")))]);
  add(s("percent"), [...PERCENT_OPENERS, fallback(goto(s("end")))]);
  add(s("heredoc"), [...HEREDOC_OPENERS, fallback(goto(s("end")))]);
  add(s("sym"), [match(":", TOKENS.constant, enter("symbol")), fallback(goto(s("end")))]);
  // after `?` where an operand is expected: a character, then no name
  // character, is a literal (`?a`, `?\n`) and goes on as an operand; a
  // space or a longer name makes the `?` the operator of `a ? b : c`. The
  // probe reads at most two characters
  add(s("chr"), [on("?", enter(s("chr_probe"))), fallback(goto(s("end")))]);
  add(s("chr_operator"), [match("?", TOKENS.operator, goto(s("beg")))]);
  add(
    s("chr_probe"),
    [
      on("\\", enter("chr_literal")),
      on(BLANKS, goto(s("chr_operator"))),
      on(HIGH, enter(s("chr_probe_low"))),
      on(NAME_CHAR, enter(s("chr_probe_next"))),
      fallback(enter("chr_literal")),
    ],
    { mode: "probe", fallback: "chr_operator" },
  );
  add(s("chr_probe_low"), [on(LOW, enter(s("chr_probe_next"))), fallback(enter("chr_literal"))], {
    mode: "probe",
    fallback: "chr_literal",
  });
  add(
    s("chr_probe_next"),
    [on(NAME_CHAR, goto(s("chr_operator"))), fallback(enter("chr_literal"))],
    { mode: "probe", fallback: "chr_literal" },
  );

  // after `:` where an operand is expected: a symbol if a name, quote or
  // operator follows, else a colon. After a name and a space, `/` and `%`
  // with a space or `=` after them are operators
  add(s("colon"), [on(SYMBOL_STARTS, goto(s("lit"))), fallback(goto(s("end")))], {
    mode: "probe",
    fallback: s("end"),
  });
  add(s("spaced"), [on([...BLANKS, "="], goto(s("end"))), fallback(goto(s("lit")))], {
    mode: "probe",
    fallback: s("end"),
  });
  add(s("brace"), [match("{", TOKENS.punctuation, enter("brace_start")), fallback(goto(s("end")))]);
}

// -------------------------------------------------------------------------
// literal openers, shared by both containers
// -------------------------------------------------------------------------

const QUOTE_OPENERS = [
  match('"', TOKENS.string, enter("dq")),
  match("'", TOKENS.string, enter("sq")),
  match("`", TOKENS.string, enter("bt")),
];
const PERCENT_OPENERS = [
  ...PERCENT_TYPES.map(([letter, kind]) =>
    match(`%${letter}`, KINDS[kind].token, enter(`pct_${kind}`)),
  ),
  match("%", TOKENS.string, enter("pct_istr")),
];
const HEREDOC_OPENERS = [
  match(["<<~", "<<-"], HEREDOC_OPEN, enter("heredoc_id")),
  match(
    ASCII_NAME_START.map((c) => `<<${c}`),
    HEREDOC_OPEN,
    enter("heredoc_name"),
  ),
  match('<<"', HEREDOC_OPEN, enter("heredoc_dq")),
  match("<<'", HEREDOC_OPEN, enter("heredoc_sq")),
  match("<<`", HEREDOC_OPEN, enter("heredoc_bt")),
];

container("top", false);
container("nest", true);

// after `{` and `#{`: block parameters, then code until the `}`
add("brace_start", [
  on(SPACE),
  match("||", TOKENS.punctuation, goto("nest_beg")),
  match("|", TOKENS.punctuation, enter("params")),
  fallback(goto("nest_beg")),
]);

add("alias_global", [match(NAME_CHAR, TOKENS.variable), fallback(leave())]);
add("alias_after", [fallback(leave())]);

add("params", [
  on(SPACE),
  match(NAME_START, TOKENS.parameter, goto("param")),
  match("|", TOKENS.punctuation, leave()),
  match(["(", ")", ",", ";"], TOKENS.punctuation),
  match(["**", "*", "&"], TOKENS.operator),
  match("=", TOKENS.operator, enter("param_value")),
  match(":", TOKENS.punctuation, enter("param_value")),
  fallback(leave()),
]);
// a default value after `=` or a keyword's `:`: a name, constant, number,
// symbol or string, up to the `,` or `|` after it
add("param_value", [
  on(SPACE),
  match(["::", ".", "(", ")", "[", "]"], TOKENS.punctuation),
  match(UPPER, TOKENS.constant, enter("param_constant")),
  match(NAME_START, TOKENS.identifier, enter("param_name")),
  match(DIGIT, TOKENS.number, enter("param_number")),
  match(":", TOKENS.constant, enter("symbol")),
  match('"', TOKENS.string, enter("dq")),
  match("'", TOKENS.string, enter("sq")),
  fallback(leave()),
]);
add("param_constant", [match(NAME_CHAR, TOKENS.constant), fallback(leave())]);
add("param_name", [match(NAME_CHAR, TOKENS.identifier), fallback(leave())]);
add("param_number", [match([DIGIT, "_", "."], TOKENS.number), fallback(leave())]);
add("param", [match(NAME_CHAR, TOKENS.parameter), fallback(goto("params"))]);

// -------------------------------------------------------------------------
// comments and data
// -------------------------------------------------------------------------

add("comment", [on("\n", leave()), fallback({ token: TOKENS.comment })]);

add("embdoc", [
  match("\n", TOKENS.comment, goto("embdoc_line")),
  fallback({ token: TOKENS.comment }),
]);
add("embdoc_line", [
  match("=end\n", TOKENS.comment, leave()),
  match(["=end ", "=end\t", "=end\r"], TOKENS.comment, goto("embdoc_tail")),
  fallback(goto("embdoc")),
]);
add("embdoc_tail", [on("\n", leave()), fallback({ token: TOKENS.comment })]);

add("data", [fallback({ token: TOKENS.comment })]);

// -------------------------------------------------------------------------
// escapes
// -------------------------------------------------------------------------

const ESCAPE = TOKENS.string_escape;
add("escape", [
  match("u{", ESCAPE, goto("escape_ubrace")),
  match("u", ESCAPE, goto("escape_u1")),
  match("x", ESCAPE, goto("escape_x1")),
  match(OCTAL, ESCAPE, goto("escape_o1")),
  match(["C-", "M-", "c"], ESCAPE, goto("escape_control")),
  match(HIGH, ESCAPE, goto("escape_low")),
  fallback({ token: ESCAPE, ...leave() }),
]);
add("escape_ubrace", [match([HEX, " "], ESCAPE), match("}", ESCAPE, leave()), fallback(leave())]);
add("escape_u1", [match(HEX, ESCAPE, goto("escape_u2")), fallback(leave())]);
add("escape_u2", [match(HEX, ESCAPE, goto("escape_u3")), fallback(leave())]);
add("escape_u3", [match(HEX, ESCAPE, goto("escape_u4")), fallback(leave())]);
add("escape_u4", [match(HEX, ESCAPE, leave()), fallback(leave())]);
add("escape_x1", [match(HEX, ESCAPE, goto("escape_x2")), fallback(leave())]);
add("escape_x2", [match(HEX, ESCAPE, leave()), fallback(leave())]);
add("escape_o1", [match(OCTAL, ESCAPE, goto("escape_o2")), fallback(leave())]);
add("escape_o2", [match(OCTAL, ESCAPE, leave()), fallback(leave())]);
add("escape_control", [match("\\", ESCAPE, goto("escape")), ...states.escape.rules!.slice(5)]);
add("escape_low", [match(LOW, ESCAPE, leave()), fallback(leave())]);

// in a regular expression the escape keeps the regex token
add("regex_escape", [
  match(HIGH, TOKENS.regex, goto("regex_low")),
  fallback({ token: TOKENS.regex, ...leave() }),
]);
add("regex_low", [match(LOW, TOKENS.regex, leave()), fallback(leave())]);

// -------------------------------------------------------------------------
// strings, symbols, regular expressions
// -------------------------------------------------------------------------

// `#{` and the `#@ivar` shorthand
const INTERPOLATION: GrammarRule[] = [
  match("#{", TOKENS.punctuation, enter("brace_start")),
  // `#@ivar`, `#@@cvar`, `#$global`: a `#@` with no name after it is text
  match(
    [
      ...ASCII_NAME_START.flatMap((c) => [`#@@${c}`, `#@${c}`, `#$${c}`]),
      ...[..."0123456789"].map((c) => `#$${c}`),
    ],
    TOKENS.variable,
    enter("interp_var_run"),
  ),
];
add("interp_var_run", [match(NAME_CHAR, TOKENS.variable), fallback(leave())]);

const escape_rule = (token: string) =>
  token === TOKENS.regex
    ? match("\\", TOKENS.regex, enter("regex_escape"))
    : match("\\", ESCAPE, enter("escape"));

// a raw literal escapes only a backslash and its own delimiters
const raw_escapes = (delimiters: string[]) =>
  match(
    ["\\", ...delimiters].map((d) => `\\${d}`),
    ESCAPE,
  );

// the closing delimiter, then flags for a regular expression
const closing = (close: string, kind: Kind) =>
  match(close, kind.token, kind.regex ? goto("regex_flags") : leave());

const body = (kind: Kind, delimiters: string[]) => [
  ...(kind.interp ? [escape_rule(kind.token), ...INTERPOLATION] : [raw_escapes(delimiters)]),
  fallback({ token: kind.token }),
];

add("dq", [closing('"', KINDS.istr), ...body(KINDS.istr, ['"'])]);
add("bt", [closing("`", KINDS.istr), ...body(KINDS.istr, ["`"])]);
add("sq", [closing("'", KINDS.rstr), ...body(KINDS.rstr, ["'"])]);
add("regex", [closing("/", KINDS.regex), ...body(KINDS.regex, ["/"])]);
add("regex_flags", [match([..."mixounse"], TOKENS.regex), fallback(leave())]);

// after `:`: a name, an operator, `@ivar`, `$global` or a quoted symbol
add("symbol", [
  match('"', TOKENS.constant, goto("dsym")),
  match("'", TOKENS.constant, goto("ssym")),
  match(GLOBAL_SPECIALS, TOKENS.constant, leave()),
  match(["@@", "@", "$"], TOKENS.constant, goto("symbol_name")),
  match(NAME_START, TOKENS.constant, goto("symbol_name")),
  match(OPERATOR_METHODS, TOKENS.constant, leave()),
  fallback(leave()),
]);
add("symbol_name", [
  match(NAME_CHAR, TOKENS.constant),
  match(["?", "!"], TOKENS.constant, leave()),
  // `:name=` is a setter, but not in `:a=>1` or `:a==b`
  on(["==", "=~", "=>"], leave()),
  match("=", TOKENS.constant, leave()),
  fallback(leave()),
]);
add("dsym", [closing('"', KINDS.isym), ...body(KINDS.isym, ['"'])]);
add("ssym", [closing("'", KINDS.rsym), ...body(KINDS.rsym, ["'"])]);

// percent literals: after `%q` and the others, the delimiter picks the state
for (const [kind_name, kind] of Object.entries(KINDS)) {
  const rules: GrammarRule[] = [];
  for (const [open, close, name] of BRACKETS) {
    const state = `pct_${kind_name}_${name}`;
    const nest = `${state}_nest`;
    rules.push(match(open, kind.token, goto(state)));
    const inner = body(kind, [open, close]);
    add(state, [closing(close, kind), match(open, kind.token, enter(nest)), ...inner]);
    add(nest, [match(close, kind.token, leave()), match(open, kind.token, enter(nest)), ...inner]);
  }
  for (const d of SAME_DELIMITERS) {
    const state = `pct_${kind_name}_${delimiter_name(d)}`;
    rules.push(match(d, kind.token, goto(state)));
    add(state, [closing(d, kind), ...body(kind, [d])]);
  }
  add(`pct_${kind_name}`, [...rules, fallback(leave())]);
}

// -------------------------------------------------------------------------
// heredoc openers: the id, bare or quoted. The body is the reclassifier's
// -------------------------------------------------------------------------

add("heredoc_id", [
  match('"', HEREDOC_OPEN, goto("heredoc_dq")),
  match("'", HEREDOC_OPEN, goto("heredoc_sq")),
  match("`", HEREDOC_OPEN, goto("heredoc_bt")),
  match(NAME_START, HEREDOC_OPEN, goto("heredoc_name")),
  fallback(leave()),
]);
add("heredoc_name", [match(NAME_CHAR, HEREDOC_OPEN), fallback(leave())]);
for (const [quote, name] of [
  ['"', "dq"],
  ["'", "sq"],
  ["`", "bt"],
]) {
  add(`heredoc_${name}`, [
    match(quote, HEREDOC_OPEN, leave()),
    on("\n", leave()),
    fallback({ token: HEREDOC_OPEN }),
  ]);
}

// -------------------------------------------------------------------------
// `?a` character literals
// -------------------------------------------------------------------------
//
// After `?` where an operand is expected: a character, then no name
// character, is a literal (`?a`, `?\n`); a space or a longer name makes the
// `?` an operator. The probe reads at most two characters.

// the end of the input after `?`
add("chr_operator", [match("?", TOKENS.operator, leave())]);
add("chr_literal", [match("?", TOKENS.string, goto("chr_body"))]);
add("chr_body", [
  match("\\", ESCAPE, goto("escape")),
  match(HIGH, TOKENS.string, goto("chr_low")),
  fallback({ token: TOKENS.string, ...leave() }),
]);
add("chr_low", [match(LOW, TOKENS.string, leave()), fallback(leave())]);

// the compiler takes each character outside ASCII by one rule of a state
// only: the first rule that names it keeps it, as for the characters inside
const code = (c: string | number) => (typeof c === "number" ? c : c.charCodeAt(0));
for (const state of Object.values(states)) {
  let taken: [number, number][] = [];
  state.rules = state.rules!.flatMap((rule) => {
    if (rule.range === undefined) return [rule];
    const pairs = (rule.range as [string | number, string | number][]).map(
      ([a, b]) => [code(a), code(b)] as [number, number],
    );
    let kept: [number, number][] = [];
    for (const [a, b] of pairs) {
      if (b < 128) {
        kept.push([a, b]);
        continue;
      }
      let parts: [number, number][] = [[a, b]];
      for (const [x, y] of taken) {
        parts = parts.flatMap(([p, q]): [number, number][] =>
          y < p || x > q
            ? [[p, q]]
            : [
                ...(p < x ? [[p, x - 1] as [number, number]] : []),
                ...(q > y ? [[y + 1, q] as [number, number]] : []),
              ],
        );
      }
      kept = kept.concat(parts);
    }
    taken = taken.concat(kept.filter(([, b]) => b >= 128));
    if (kept.length === 0 && rule.match === undefined) return [];
    const next: GrammarRule = { ...rule };
    if (kept.length === 0) delete next.range;
    else next.range = kept;
    return [next];
  });
}

export default define_grammar({ name: "ruby", states });

// the same states entered in the body of a heredoc that interpolates, for
// the reclassifier that reads heredoc bodies
export const heredoc_body_grammar = define_grammar({
  name: "ruby",
  states: { heredoc_body: { rules: body(KINDS.istr, []) }, ...states },
});
