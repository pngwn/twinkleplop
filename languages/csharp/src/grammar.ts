// C# grammar for twinkleplop syntax highlighting.
//
// Scope:
//   - C# 12 source: reserved keywords everywhere, contextual keywords only
//     where they act as one (see below), attributes (`[Obsolete]`,
//     `[assembly: X]`, `[return: NotNull]`, `[A(1), B]`), preprocessor
//     directives (`#if DEBUG && !TRACE`, `#region Name`, `#nullable
//     enable`, `#pragma warning disable CS0168`), `@`-prefixed names
//     (`@class`), generics told apart from `<`, nullable `?`, `?.`, `??=`,
//     `!`, lambdas (`x => x * 2`, the parameter read as one), patterns
//     (`is not null`, `and`, `or`), switch expressions.
//   - Literals: strings with escapes (`\n`, `\x41`, `\u0041`,
//     `\U0001F600`), verbatim strings (`@"a""b"`), interpolated strings
//     (`$"{x,10:N2}"`, `$@"..."`, `@$"..."`) with any code in a hole,
//     nested strings included, raw strings (`"""..."""`, any count of three
//     to eight quotes, one line or many), raw interpolated strings
//     (`$$"""{{x}}"""`, one to four `$`, where only that many braces open
//     a hole), UTF-8 strings (`"a"u8`), chars (`'\n'`), numbers (`1_000`,
//     `0xFF`, `0b1010`, `1.5e-3`, `.5f`, suffixes `m f d u L UL`).
//   - Comments: line, block, and XML doc comments (`///`) with their tags
//     (`<param name="x">`, `<see cref="T"/>`) read as tags.
//   - Names by shape: a name followed by `(` (or by type arguments then
//     `(`) is a function; a name followed by a name (`Foo bar`, `Foo? bar`,
//     `Foo[] bar`), a name with type arguments, a name after `new`,
//     `class`, `struct`, `interface`, `enum` or `record`, and the names in
//     type arguments are class names; `namespace` and `using` names are
//     namespaces.
//
// Contextual keywords read as keywords only where they act as one, names
// everywhere else:
//   - `var` before a name or `(`; `dynamic`, `nint` and `nuint` before a
//     name, `?`, `[`, `>`, `,`, `)` or `*`;
//   - `async`, `partial`, `required`, `scoped`, `alias` and `record` before
//     a name (not before `is`, `in`, `with`, `when` and the like, which make
//     them a name); `async` also before `(`; `file` before `class`,
//     `static`, `sealed` or another declaration word;
//   - `await` and `when` before an expression; `not`, `and` and `or`
//     before a pattern (`is not null`, `> 0 and < 10`);
//   - `get` before `{`, `;` or `=>`; `set`, `init`, `add` and `remove`
//     likewise, and their body (braces, or `=>` to `;`) reads `value` as a
//     keyword;
//   - `where` before `T :` (a constraint, which also reads `unmanaged`,
//     `notnull`, `class` and `new()`), `with` before `{`, `nameof` before
//     `(`, `yield` before `return` or `break`, `global` before `::` or
//     `using`;
//   - `from` before `name in` (or `Type name in`) starts a query, which
//     reads `where`, `select`, `orderby`, `group`, `by`, `into`, `join`,
//     `on`, `equals`, `let`, `ascending` and `descending` as keywords until
//     its `;` or a bracket it did not open;
//   - after `.`, `?.`, `::` or `->` a word is always a name.
//
// How `<` is read: right after a name (no space), a look-ahead reads what a
// type argument list may hold (names, `.`, `,`, `?`, `::`, spaces, and
// brackets `<`, `(`, `[`, eight levels deep at most) to its `>`. If it gets
// there and no digit or quote follows the `>`, the brackets are
// punctuation; otherwise `<` is an operator. The reader of an accepted list
// counts `<`, `(`, `[` and `>`, `)`, `]` the same way, so both end at the
// same `>`.
//
// How `[` is read: at the start of a line or file, after `(` or `,`, or
// after another attribute, a `[` followed by a capitalized name (or a
// target such as `assembly:` and then one) and `(`, `]`, `,`, `.`, `<` or
// `::` is a candidate. Type arguments after the name (`[A<List<int>>]`) are
// read by the same look-ahead as other type arguments. A look-ahead skips to
// its `]` (strings and four levels of brackets inside) and accepts it as an
// attribute when a name, `[`, `(`, `@`, `/` or a line end follows;
// `[Key] = 1` and `[A, B];` stay brackets. Elsewhere it is a bracket.
//
// Known limitations:
//   - Past 256 open levels of the core state stack (interpolation holes,
//     brackets inside them, accessor braces) the rest of the file reads
//     wrongly.
//   - An unclosed block comment, verbatim string or multi-line raw string
//     runs to the end of the file, as in the compiler.
//   - A raw string with more than eight quotes, or a raw interpolated
//     string with more than four `$`, is not read as one.
//   - Unspaced `a<b, c>d` in call arguments reads as type arguments.
//   - A collection expression of capitalized names at the start of a line
//     or after `(` or `,`, followed by a line end or a name (`M(a,\n[Foo,
//     Bar]\n)`), reads as an attribute.
//   - A `[` that starts a line right after an expression (`x = a[i]\n
//     [Foo]`) reads as an attribute.
//   - Inside an interpolation hole of a one-line `$"..."` string a line
//     break ends the string (C# 11 allows holes over several lines).
//   - `value` inside an interpolation hole of a setter reads as a name, and
//     a lambda's parameters are read only for one unparenthesized name
//     right after `(` or `,` (`Select(x => x.Id)`).
//   - `/** */` comments read as plain block comments, without doc tags.

import {
  ALNUM,
  DIGIT,
  HEX,
  LETTER,
  LOWER,
  UPPER,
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

import { define_grammar } from "@twinkleplop/core/compile";
import * as TOKENS from "@twinkleplop/core/tokens";

// ---------------------------------------------------------------------------
// word lists
// ---------------------------------------------------------------------------

// keywords everywhere (a few read their own follow-on, see `code`)
export const RESERVED = [
  "abstract",
  "as",
  "base",
  "break",
  "case",
  "catch",
  "checked",
  "const",
  "continue",
  "default",
  "delegate",
  "do",
  "else",
  "event",
  "explicit",
  "extern",
  "finally",
  "fixed",
  "for",
  "foreach",
  "goto",
  "if",
  "implicit",
  "in",
  "internal",
  "is",
  "lock",
  "operator",
  "out",
  "override",
  "params",
  "private",
  "protected",
  "public",
  "readonly",
  "ref",
  "return",
  "sealed",
  "sizeof",
  "stackalloc",
  "static",
  "switch",
  "this",
  "throw",
  "try",
  "typeof",
  "unchecked",
  "unsafe",
  "virtual",
  "volatile",
  "while",
];

// the built-in type names
export const PREDEFINED = [
  "bool",
  "byte",
  "char",
  "decimal",
  "double",
  "float",
  "int",
  "long",
  "object",
  "sbyte",
  "short",
  "string",
  "uint",
  "ulong",
  "ushort",
  "void",
];

// keywords that declare a type: the name after them is a class name
const TYPE_DECLARATIONS = ["class", "struct", "interface", "enum"];

// LINQ query words, keywords inside a query only
export const QUERY_WORDS = [
  "from",
  "where",
  "select",
  "group",
  "by",
  "into",
  "orderby",
  "ascending",
  "descending",
  "join",
  "on",
  "equals",
  "let",
];

// words after a name that keep it a name: `x is T`, `r with { }`,
// `a and b`, query words (`c descending`)
const NOT_A_DECLARATION = [
  "is",
  "as",
  "in",
  "switch",
  "with",
  "when",
  "and",
  "or",
  "not",
  ...QUERY_WORDS,
];

// words that cannot start an expression: `when` before one is a name
const BINARY_WORDS = [
  "is",
  "as",
  "in",
  "switch",
  "with",
  "when",
  "and",
  "or",
  "equals",
  "on",
  "by",
  "into",
  "ascending",
  "descending",
];

// what `file` must stand before to be a modifier
const FILE_TARGETS = [
  "class",
  "struct",
  "interface",
  "enum",
  "record",
  "delegate",
  "static",
  "sealed",
  "abstract",
  "partial",
  "readonly",
  "unsafe",
  "ref",
];

// attribute targets: `[assembly: X]`
const ATTRIBUTE_TARGETS = [
  "assembly",
  "module",
  "field",
  "event",
  "method",
  "param",
  "property",
  "return",
  "type",
  "typevar",
];

// ---------------------------------------------------------------------------
// character classes
// ---------------------------------------------------------------------------

// every code unit past ASCII, lone surrogates included, reads as part of a
// name: C# names may hold any Unicode letter
const NON_ASCII = range([[0x80, 0xffff]]);
const WORD = [ALNUM, "_", NON_ASCII];
const WORD_START = [LETTER, "_", NON_ASCII];
const SPACE = [" ", "\t", "\f", "\v"];
const LINE_END = ["\n", "\r"];
const WS = [...SPACE, ...LINE_END];
const HIGH_SURROGATE = range([[0xd800, 0xdbff]]);
const LOW_SURROGATE = range([[0xdc00, 0xdfff]]);
const BYTE_ORDER_MARK = range([[0xfeff, 0xfeff]]);

// the most quotes around a raw string and `$` before one
const MAX_QUOTES = 8;
const MAX_DOLLARS = 4;

const OPERATORS = [
  "??=",
  ">>>=",
  ">>=",
  "<<=",
  ">>>",
  "=>",
  "==",
  "!=",
  "<=",
  ">=",
  "&&",
  "||",
  "++",
  "--",
  "+=",
  "-=",
  "*=",
  "/=",
  "%=",
  "&=",
  "|=",
  "^=",
  "??",
  "<<",
  ">>",
  "..",
  "=",
  "<",
  ">",
  "+",
  "-",
  "*",
  "/",
  "%",
  "&",
  "|",
  "^",
  "!",
  "~",
  "?",
];

const NUMBER_SUFFIXES = ["u", "U", "l", "L", "f", "F", "d", "D", "m", "M"];
const INTEGER_SUFFIXES = ["u", "U", "l", "L"];

// ---------------------------------------------------------------------------
// names: a look-ahead reads the name and what follows it, then one of the
// `as_*` states reads the name again with the type it settled on
// ---------------------------------------------------------------------------

const probe = (fallback_state: string, rules: GrammarRule[]): GrammarState => ({
  mode: "probe",
  fallback: fallback_state,
  rules,
});

// `on` with a word boundary: the whole word, not the start of a longer one
const words_then = (words: string[], state: string): GrammarRule => ({
  ...on(words, enter(state)),
  boundary: true,
});

// a name, then type arguments right after it: `List<int>`, `F<T>(`
const name_as = (token: string): GrammarState => ({
  rules: [match(WORD, token), on("<", goto("generic_open")), fallback(leave())],
});

const name_probes: Record<string, GrammarState> = {
  np: probe("as_identifier", [
    on(WORD),
    on("(", enter("as_function")),
    on("<", enter("tc_0")),
    on(SPACE, enter("np_ws")),
    on("?", enter("np_q")),
    on("[", enter("np_arr")),
    fallback(enter("as_identifier")),
  ]),
  // `Foo bar`: a declaration, `Foo` its type
  np_ws: probe("as_identifier", [
    on(SPACE),
    words_then(NOT_A_DECLARATION, "as_identifier"),
    on([...WORD_START, "@"], enter("as_class")),
    fallback(enter("as_identifier")),
  ]),
  // `Foo? bar`, `Foo?[] bar`
  np_q: probe("as_identifier", [
    on(SPACE, enter("np_ws")),
    on("[", enter("np_arr")),
    fallback(enter("as_identifier")),
  ]),
  // `Foo[] bar`, `Foo[,] bar`, `Foo[][] bar`
  np_arr: probe("as_identifier", [
    on([",", " "]),
    on("]", enter("np_arr_end")),
    fallback(enter("as_identifier")),
  ]),
  np_arr_end: probe("as_identifier", [
    on("[", enter("np_arr")),
    on("?", enter("np_q")),
    on(SPACE, enter("np_ws")),
    fallback(enter("as_identifier")),
  ]),
};

// a contextual keyword: `direct` decides on the character right after it,
// `spaced` on the first one after spaces (`ws`); otherwise the word is a
// function before `(` and a name
function word_probe(
  prefix: string,
  direct: GrammarRule[],
  spaced: GrammarRule[],
  ws: Parameters<typeof on>[0] = SPACE,
): Record<string, GrammarState> {
  return {
    [prefix]: probe("as_identifier", [
      ...direct,
      on(ws, enter(`${prefix}_ws`)),
      on("(", enter("as_function")),
      fallback(enter("as_identifier")),
    ]),
    [`${prefix}_ws`]: probe("as_identifier", [on(ws), ...spaced, fallback(enter("as_identifier"))]),
  };
}

// what an expression may start with: `await x`, `when (a)`, `await "a"`
const EXPRESSION_STARTS = [...WORD_START, "@", "(", "[", '"', "'", "$", DIGIT];

// a word that a name stands before: not `is`, `with`, `descending`, ...
const before_name = (state: string): GrammarRule[] => [
  words_then(NOT_A_DECLARATION, "as_identifier"),
  on([...WORD_START, "@"], enter(state)),
];

// `from` look-aheads, one set per kind of query (see `query_states`)
function from_probes(prefix: string, accept: string): Record<string, GrammarState> {
  return {
    ...word_probe(prefix, [], [on(WORD_START, enter(`${prefix}_n1`))]),
    // `from x in`, `from Type x in`
    [`${prefix}_n1`]: probe("as_identifier", [
      on(WORD),
      on(SPACE, enter(`${prefix}_s1`)),
      fallback(enter("as_identifier")),
    ]),
    [`${prefix}_s1`]: probe("as_identifier", [
      on(SPACE),
      words_then(["in"], accept),
      on(WORD_START, enter(`${prefix}_n2`)),
      fallback(enter("as_identifier")),
    ]),
    [`${prefix}_n2`]: probe("as_identifier", [
      on(WORD),
      on(SPACE, enter(`${prefix}_s2`)),
      fallback(enter("as_identifier")),
    ]),
    [`${prefix}_s2`]: probe("as_identifier", [
      on(SPACE),
      words_then(["in"], accept),
      fallback(enter("as_identifier")),
    ]),
  };
}

const soft_probes: Record<string, GrammarState> = {
  // `var x`, `var (a, b)`: the word after it is the name it declares
  ...word_probe("kw_var", [], [on([...WORD_START, "@", "("], enter("as_keyword"))]),
  // `dynamic x`, `(dynamic)x`, `nint?`
  ...word_probe(
    "kw_type",
    [on(["?", "[", ">", ",", ")", "*"], enter("as_keyword"))],
    before_name("as_keyword"),
  ),
  // `async Task F()`, `async () =>`, `async x =>`
  ...word_probe("kw_async", [], [...before_name("as_keyword"), on("(", enter("as_keyword"))], WS),
  // `delegate* unmanaged[Cdecl]<int, void>`
  ...word_probe("kw_callconv", [on(["[", "<"], enter("as_keyword"))], []),
  // `partial class`, `required string Name`, `scoped ref`, `extern alias X`
  ...word_probe("kw_mod", [], before_name("as_keyword")),
  // `file class C`
  ...word_probe("kw_file", [], [words_then(FILE_TARGETS, "as_keyword")]),
  // `record Point(int X)`, `record struct P`: the name after it is a type
  ...word_probe("kw_record", [], before_name("as_kw_type")),
  // `await x`, `when x > 0`
  ...word_probe(
    "kw_prefix",
    [on("(", enter("as_keyword"))],
    [
      words_then(BINARY_WORDS, "as_identifier"),
      on("!=", enter("as_identifier")),
      on([...EXPRESSION_STARTS, "!"], enter("as_keyword")),
    ],
    WS,
  ),
  // `is not null`, `> 0 and < 10`, `A or B`
  ...word_probe(
    "kw_pattern",
    [on("(", enter("as_keyword"))],
    [
      words_then(
        NOT_A_DECLARATION.filter((w) => w !== "not"),
        "as_identifier",
      ),
      on(["<<", ">>", "=>"], enter("as_identifier")),
      on([...EXPRESSION_STARTS, "{", "<", ">", "-"], enter("as_keyword")),
    ],
    WS,
  ),
  // `get;`, `get {`, `get =>`
  ...word_probe(
    "kw_get",
    [on(["{", "=>"], enter("as_keyword")), on(";", enter("accessor_semicolon"))],
    [on(["{", "=>"], enter("as_keyword")), on(";", enter("accessor_semicolon"))],
    WS,
  ),
  // `get; set; }`, `get; private init; }`; not `return set;`
  accessor_semicolon: probe("as_identifier", [
    on(WS),
    on(["}", "["], enter("as_keyword")),
    words_then(["get", "set", "init", "private", "protected", "internal", "public"], "as_keyword"),
    fallback(enter("as_identifier")),
  ]),
  // `set;`, `set { ... value ... }`, `init => x = value;`
  ...word_probe(
    "kw_set",
    [
      on("{", enter("as_accessor_block")),
      on("=>", enter("as_accessor_arrow")),
      on(";", enter("accessor_semicolon")),
    ],
    [
      on("{", enter("as_accessor_block")),
      on("=>", enter("as_accessor_arrow")),
      on(";", enter("accessor_semicolon")),
    ],
    WS,
  ),
  // `r with { X = 1 }`
  ...word_probe("kw_with", [on("{", enter("as_keyword"))], [on("{", enter("as_keyword"))], WS),
  // `nameof(x)`
  ...word_probe("kw_nameof", [on("(", enter("as_keyword"))], [on("(", enter("as_keyword"))]),
  // `yield return`, `yield break`
  ...word_probe("kw_yield", [], [words_then(["return", "break"], "as_keyword")]),
  // `global::System`, `global using`
  ...word_probe(
    "kw_global",
    [on("::", enter("as_keyword"))],
    [words_then(["using"], "as_keyword")],
  ),
  // `where T : class`
  ...word_probe("kw_where", [], [on(WORD_START, enter("kw_where_name"))]),
  kw_where_name: probe("as_identifier", [
    on(WORD),
    on(SPACE, enter("kw_where_space")),
    on("::", enter("as_identifier")),
    on(":", enter("as_where")),
    fallback(enter("as_identifier")),
  ]),
  kw_where_space: probe("as_identifier", [
    on(SPACE),
    on("::", enter("as_identifier")),
    on(":", enter("as_where")),
    fallback(enter("as_identifier")),
  ]),
  ...from_probes("kw_from", "as_from"),
  ...from_probes("kw_from_s", "as_from_s"),
};

// ---------------------------------------------------------------------------
// type arguments: the look-ahead from `<`, one pair of states per depth.
// `<`, `(` and `[` open a level, `>`, `)` and `]` close one; the reader
// counts the same way. A move that reads its character is an `enter`: in a
// look-ahead a `goto` without a token does not read it. The stack it grows
// is dropped when the look-ahead ends
// ---------------------------------------------------------------------------

const GENERIC_DEPTH = 8;

// `after` decides on the character after the `>` that closes the outer
// list, `reject` is entered on anything a list cannot hold
function generic_probes(
  prefix: string,
  after: GrammarRule[],
  reject: string,
): Record<string, GrammarState> {
  const states: Record<string, GrammarState> = {};
  for (let d = 0; d < GENERIC_DEPTH; d++) {
    const close: GrammarRule[] =
      d === 0
        ? [on(">=", enter(reject)), on(">", enter(`${prefix}after`)), on([")", "]"], enter(reject))]
        : [on(">=", enter(reject)), on([">", ")", "]"], enter(`${prefix}${d - 1}`))];
    const open: GrammarRule =
      d + 1 < GENERIC_DEPTH
        ? on(["<", "(", "["], enter(`${prefix}${d + 1}`))
        : on(["<", "(", "["], enter(reject));
    states[`${prefix}${d}`] = probe(reject, [
      on(WS),
      on("::"),
      ...close,
      open,
      // a digit or `|` only inside brackets: an attribute's argument,
      // `<[A(1)] T>`, `<[A(B.C | B.D)] T>`
      on(d === 0 ? [".", ",", "?"] : [".", ",", "?", "|", DIGIT]),
      on(WORD_START, enter(`${prefix}w${d}`)),
      fallback(enter(reject)),
    ]);
    // in a name
    states[`${prefix}w${d}`] = probe(reject, [on(WORD), fallback(goto(`${prefix}${d}`))]);
  }
  states[`${prefix}after`] = probe(reject, [on([DIGIT, '"', "'"], enter(reject)), ...after]);
  return states;
}

// the reader of an accepted list: names in it are class names, but a
// lowercase one (a tuple element's name)
const generic_states: Record<string, GrammarState> = {
  generic_open: { rules: [on("<", enter("ga_0")), fallback(leave())] },
  ...generic_probes("ga_", [fallback(enter("generic_args_open"))], "lt_operator"),
  // after the `>` of `Name<...>`: a call when `(` follows, else a type
  ...generic_probes(
    "tc_",
    [on("(", enter("as_function")), fallback(enter("as_class"))],
    "as_identifier",
  ),
  lt_operator: { rules: [match("<", TOKENS.operator, leave()), fallback(leave())] },
  generic_args_open: {
    rules: [match("<", TOKENS.punctuation, goto("generic_args")), fallback(leave())],
  },
  generic_args: {
    rules: [
      on(WS),
      match("?", TOKENS.operator),
      match("::", TOKENS.operator),
      match([">", ")", "]"], TOKENS.punctuation, leave()),
      on("[", enter("generic_bracket")),
      match(["<", "("], TOKENS.punctuation, enter("generic_args")),
      match([".", ","], TOKENS.punctuation),
      match(DIGIT, TOKENS.number),
      keyword([...PREDEFINED, "in", "out", "dynamic", "nint", "nuint", "global"]),
      match([UPPER, "_", NON_ASCII], TOKENS.class_name, enter("rest_class")),
      match(LOWER, TOKENS.identifier, enter("rest_identifier")),
      fallback(leave()),
    ],
  },
  // `<[A(x)] T>`: an attribute; `int[]`, `[,]`: a level
  generic_bracket: probe("generic_level", [
    on(UPPER, enter("attribute")),
    fallback(enter("generic_level")),
  ]),
  generic_level: {
    rules: [match("[", TOKENS.punctuation, goto("generic_args")), fallback(leave())],
  },
  rest_class: { rules: [match(WORD, TOKENS.class_name), fallback(leave())] },
  rest_identifier: { rules: [match(WORD, TOKENS.identifier), fallback(leave())] },
};

// ---------------------------------------------------------------------------
// gaps: after `(` or `,` a lambda's single parameter (`x =>`) or an
// attribute; at the start of a line a directive or an attribute. After `,`
// only a lowercase name can be a parameter: `A => 1, B => 2` are switch arms
// ---------------------------------------------------------------------------

const gap_states: Record<string, GrammarState> = {
  arg_gap: {
    rules: [
      on(SPACE),
      on("[", enter("attr_probe")),
      on(WORD_START, enter("lambda_probe")),
      fallback(leave()),
    ],
  },
  comma_gap: {
    rules: [
      on(SPACE),
      on("[", enter("attr_probe")),
      on(LOWER, enter("lambda_probe")),
      fallback(leave()),
    ],
  },
  // `{ [Key] public int Id;`: an attribute on the line of a `{`
  brace_gap: { rules: [on(SPACE), on("[", enter("attr_probe")), fallback(leave())] },
  line_gap: {
    rules: [
      on(WS),
      match("#", TOKENS.keyword, goto("directive")),
      on("[", enter("attr_probe")),
      fallback(leave()),
    ],
  },
  gap_leave: { rules: [fallback(leave())] },
  // a name and spaces that end the input: the look-ahead could not decide,
  // and going back to the gap would start it again, so the word is read
  // here. A contextual keyword with nothing after it is a name
  gap_last_word: {
    rules: [
      keyword([...RESERVED, ...PREDEFINED, ...TYPE_DECLARATIONS, "namespace", "using", "new"]),
      keyword(["true", "false"], {}, TOKENS.boolean),
      keyword(["null"], {}, TOKENS.null),
      match(WORD, TOKENS.identifier),
      fallback(leave()),
    ],
  },
  lambda_probe: probe("gap_last_word", [
    on(WORD),
    on(SPACE, enter("lambda_space")),
    on("=>", enter("as_parameter")),
    fallback(goto("gap_leave")),
  ]),
  lambda_space: probe("gap_last_word", [
    on(SPACE),
    on("=>", enter("as_parameter")),
    fallback(goto("gap_leave")),
  ]),
};

// `[Obsolete]`, `[assembly: X]`, `[A(1), B]`: a capitalized name (after a
// target), then everything to the `]` that closes it, which a name, `[`,
// `(`, a comment or the line end follows. `[Key] = 1` (an index in an
// initializer) and `[A, B];` (a collection) are brackets
const ATTRIBUTE_DEPTH = 4;

function attribute_scans(): Record<string, GrammarState> {
  const states: Record<string, GrammarState> = {};
  for (let d = 0; d < ATTRIBUTE_DEPTH; d++) {
    const deeper = d + 1 < ATTRIBUTE_DEPTH ? `attr_scan_${d + 1}` : "attribute";
    states[`attr_scan_${d}`] = probe("attribute", [
      on(LINE_END, enter("attribute")),
      on(["(", "["], enter(deeper)),
      d === 0 ? on("]", enter("attr_after")) : on([")", "]"], enter(`attr_scan_${d - 1}`)),
      ...(d === 0 ? [on(")", enter("plain_bracket"))] : []),
      on('"', enter(`attr_text_${d}`)),
    ]);
    // a string: its brackets do not count
    states[`attr_text_${d}`] = probe("attribute", [
      on(LINE_END, enter("attribute")),
      on(["\\\\", '\\"']),
      on('"', enter(`attr_scan_${d}`)),
    ]);
  }
  return states;
}

// what may follow an attribute's name, or the `>` of its type arguments
const attr_name_end: GrammarRule[] = [
  on("(", enter("attr_scan_1")),
  on(",", enter("attr_scan_0")),
  on("]", enter("attr_after")),
  on(SPACE, enter("attr_probe_name_space")),
  fallback(enter("plain_bracket")),
];

const attribute_states: Record<string, GrammarState> = {
  attr_probe: probe("attribute", [
    on(SPACE),
    on(UPPER, enter("attr_probe_name")),
    on(LOWER, enter("attr_probe_target")),
    fallback(enter("plain_bracket")),
  ]),
  attr_probe_target: probe("attribute", [
    on(WORD),
    on(SPACE, enter("attr_probe_target_space")),
    on("::", enter("attr_probe_name")),
    on(":", enter("attr_probe_after_target")),
    fallback(enter("plain_bracket")),
  ]),
  attr_probe_target_space: probe("attribute", [
    on(SPACE),
    on("::", enter("plain_bracket")),
    on(":", enter("attr_probe_after_target")),
    fallback(enter("plain_bracket")),
  ]),
  attr_probe_after_target: probe("attribute", [
    on(WS),
    on(UPPER, enter("attr_probe_name")),
    fallback(enter("plain_bracket")),
  ]),
  attr_probe_name: probe("attribute", [
    on([...WORD, ".", "::"]),
    on("<", enter("attr_ga_0")),
    ...attr_name_end,
  ]),
  // `[A<List<int>>(1)]`: type arguments, read as the reader reads them
  ...generic_probes("attr_ga_", attr_name_end, "plain_bracket"),
  attr_probe_name_space: probe("attribute", [
    on(SPACE),
    on("(", enter("attr_scan_1")),
    on(",", enter("attr_scan_0")),
    on("]", enter("attr_after")),
    fallback(enter("plain_bracket")),
  ]),
  ...attribute_scans(),
  attr_after: probe("attribute", [
    on(SPACE),
    on(["==", "=>"], enter("attribute")),
    on("=", enter("plain_bracket")),
    on([...WORD_START, "[", "(", "@", "/", ...LINE_END], enter("attribute")),
    fallback(enter("plain_bracket")),
  ]),
  plain_bracket: { rules: [match("[", TOKENS.punctuation, leave()), fallback(leave())] },
  attribute: {
    rules: [match("[", TOKENS.punctuation, goto("attribute_body")), fallback(leave())],
  },
  attribute_body: {
    rules: [
      on(WS),
      keyword(ATTRIBUTE_TARGETS),
      match("::", TOKENS.operator),
      match([":", ".", ","], TOKENS.punctuation),
      match(WORD_START, TOKENS.decorator, enter("attribute_name")),
      match("(", TOKENS.punctuation, enter("nest")),
      match("]", TOKENS.punctuation, leave()),
      fallback(leave()),
    ],
  },
  attribute_name: {
    rules: [
      match([...WORD, "."], TOKENS.decorator),
      on("<", goto("generic_open")),
      fallback(leave()),
    ],
  },
};

// ---------------------------------------------------------------------------
// preprocessor directives: `#` to the line end
// ---------------------------------------------------------------------------

// the end of a directive's line, and a comment before it
const directive_end: GrammarRule[] = [
  on(LINE_END, goto("line_gap")),
  on(SPACE),
  match("//", TOKENS.comment, enter("line_comment")),
];

const directive_states: Record<string, GrammarState> = {
  directive: {
    rules: [
      ...directive_end,
      keyword(["if", "elif"], goto("pp_condition")),
      keyword(["region", "endregion", "error", "warning"], goto("pp_message")),
      keyword(["define", "undef"], goto("pp_symbol")),
      keyword(["pragma"], goto("pp_pragma")),
      keyword(["nullable"], goto("pp_nullable")),
      keyword(["line", "r", "load"], goto("pp_line")),
      keyword(["else", "endif"], goto("pp_rest")),
      fallback(goto("pp_rest")),
    ],
  },
  // `#if DEBUG && !(A || B)`
  pp_condition: {
    rules: [
      ...directive_end,
      match(["&&", "||", "==", "!=", "!"], TOKENS.operator),
      match(["(", ")"], TOKENS.punctuation),
      keyword(["true", "false"], {}, TOKENS.boolean),
      match(WORD_START, TOKENS.constant, enter("as_constant")),
      fallback(),
    ],
  },
  // `#region Name`, `#error text`
  pp_message: {
    rules: [on(LINE_END, goto("line_gap")), on(SPACE), fallback({ token: TOKENS.string })],
  },
  pp_symbol: {
    rules: [...directive_end, match(WORD_START, TOKENS.constant, enter("as_constant")), fallback()],
  },
  // `#pragma warning disable CS0168, 414`
  pp_pragma: {
    rules: [
      ...directive_end,
      keyword(["warning", "disable", "restore", "checksum", "enable"]),
      match(DIGIT, TOKENS.number, enter("decimal")),
      match('"', TOKENS.string, enter("string")),
      match(",", TOKENS.punctuation),
      match(WORD_START, TOKENS.constant, enter("as_constant")),
      fallback(),
    ],
  },
  pp_nullable: {
    rules: [
      ...directive_end,
      keyword(["enable", "disable", "restore", "annotations", "warnings"]),
      fallback(),
    ],
  },
  // `#line 200 "file.cs"`, `#line default`
  pp_line: {
    rules: [
      ...directive_end,
      keyword(["default", "hidden"]),
      match(DIGIT, TOKENS.number, enter("decimal")),
      match('"', TOKENS.string, enter("string")),
      match(["(", ")", ",", "-", ":"], TOKENS.punctuation),
      fallback(),
    ],
  },
  pp_rest: { rules: [...directive_end, fallback()] },
};

// ---------------------------------------------------------------------------
// comments
// ---------------------------------------------------------------------------

const comment_rules: GrammarRule[] = [
  match("////", TOKENS.comment, enter("line_comment")),
  match("///", TOKENS.comment, enter("doc_comment")),
  match("//", TOKENS.comment, enter("line_comment")),
  match("/*", TOKENS.comment, enter("block_comment")),
];

const comment_states: Record<string, GrammarState> = {
  line_comment: { rules: [on(LINE_END, leave()), fallback({ token: TOKENS.comment })] },
  block_comment: {
    rules: [match("*/", TOKENS.comment, leave()), fallback({ token: TOKENS.comment })],
  },
  // `/// <param name="x">text</param>`
  doc_comment: {
    rules: [
      on(LINE_END, leave()),
      on("<", enter("doc_tag_probe")),
      fallback({ token: TOKENS.comment }),
    ],
  },
  // `<` starts a tag before a letter or `/`, else it is text
  doc_tag_probe: probe("doc_less_than", [
    on([LETTER, "_", "/"], enter("doc_tag")),
    fallback(enter("doc_less_than")),
  ]),
  doc_less_than: { rules: [match("<", TOKENS.comment, leave()), fallback(leave())] },
  doc_tag: {
    rules: [match(["</", "<"], TOKENS.punctuation, goto("doc_tag_name")), fallback(leave())],
  },
  doc_tag_name: {
    rules: [match([...WORD, ":", "-", "."], TOKENS.tag_name), fallback(goto("doc_tag_body"))],
  },
  doc_tag_body: {
    rules: [
      on(LINE_END, leave()),
      on(SPACE),
      match(["/>", ">"], TOKENS.punctuation, leave()),
      match("=", TOKENS.punctuation),
      match('"', TOKENS.string, enter("doc_value_double")),
      match("'", TOKENS.string, enter("doc_value_single")),
      match(WORD_START, TOKENS.attr_name, enter("doc_attr_name")),
      fallback({ token: TOKENS.comment }),
    ],
  },
  doc_attr_name: {
    rules: [match([...WORD, ":", "-", "."], TOKENS.attr_name), fallback(leave())],
  },
  doc_value_double: {
    rules: [
      match('"', TOKENS.string, leave()),
      on(LINE_END, leave()),
      fallback({ token: TOKENS.string }),
    ],
  },
  doc_value_single: {
    rules: [
      match("'", TOKENS.string, leave()),
      on(LINE_END, leave()),
      fallback({ token: TOKENS.string }),
    ],
  },
};

// ---------------------------------------------------------------------------
// strings. A one-line string ends at the line end; verbatim and many-line
// raw strings go on to their closing quote
// ---------------------------------------------------------------------------

// the openers: longer ones win (`$$"""` before `$"` before `"`)
function string_openers(): GrammarRule[] {
  const rules: GrammarRule[] = [];
  for (let n = 3; n <= MAX_QUOTES; n++) {
    const quotes = '"'.repeat(n);
    rules.push(match(quotes, TOKENS.string, enter(`raw_0_${n}`)));
    for (let d = 1; d <= MAX_DOLLARS; d++) {
      rules.push(match("$".repeat(d) + quotes, TOKENS.string, enter(`raw_${d}_${n}`)));
    }
  }
  rules.push(match(['$@"', '@$"'], TOKENS.string, enter("verbatim_interpolated")));
  rules.push(match('$"', TOKENS.string, enter("interpolated")));
  rules.push(match('@"', TOKENS.string, enter("verbatim")));
  rules.push(match('"', TOKENS.string, enter("string")));
  rules.push(match("'", TOKENS.string, enter("char")));
  return rules;
}

// `\n`, `\x41`, `\u0041`, `\U0001F600`
const escape_rule = match("\\", TOKENS.string_escape, enter("escape"));

function hex_escape_states(): Record<string, GrammarState> {
  const states: Record<string, GrammarState> = {};
  for (let n = 1; n <= 8; n++) {
    states[`hex_${n}`] = {
      rules: [
        match(HEX, TOKENS.string_escape, n > 1 ? goto(`hex_${n - 1}`) : leave()),
        fallback(leave()),
      ],
    };
  }
  return states;
}

// a raw string: `d` dollars, `n` quotes. After the opener only spaces then
// a line break make it a many-line string
function raw_string_states(): Record<string, GrammarState> {
  const states: Record<string, GrammarState> = {};
  for (let d = 0; d <= MAX_DOLLARS; d++) {
    for (let n = 3; n <= MAX_QUOTES; n++) {
      const name = `${d}_${n}`;
      const close = match('"'.repeat(n), TOKENS.string, d === 0 ? goto("u8_suffix") : leave());
      // a run of more than `d` braces: the first ones are text, the last
      // `d` open a hole
      const holes: GrammarRule[] =
        d === 0
          ? []
          : [
              on("{".repeat(d + 1), enter("brace_run")),
              match("{".repeat(d), TOKENS.punctuation, enter(`hole_m${d}`)),
            ];
      states[`raw_${name}`] = {
        rules: [
          match(SPACE, TOKENS.string),
          match(LINE_END, TOKENS.string, goto(`raw_lines_${name}`)),
          fallback(goto(`raw_line_${name}`)),
        ],
      };
      states[`raw_line_${name}`] = {
        rules: [close, ...holes, on(LINE_END, leave()), fallback({ token: TOKENS.string })],
      };
      states[`raw_lines_${name}`] = {
        rules: [close, ...holes, fallback({ token: TOKENS.string })],
      };
    }
  }
  return states;
}

const string_states: Record<string, GrammarState> = {
  string: {
    rules: [
      escape_rule,
      match('"', TOKENS.string, goto("u8_suffix")),
      on(LINE_END, leave()),
      fallback({ token: TOKENS.string }),
    ],
  },
  verbatim: {
    rules: [
      match('""', TOKENS.string_escape),
      match('"', TOKENS.string, goto("u8_suffix")),
      fallback({ token: TOKENS.string }),
    ],
  },
  interpolated: {
    rules: [
      match(["{{", "}}"], TOKENS.string_escape),
      match("{", TOKENS.punctuation, enter("hole_s")),
      escape_rule,
      match('"', TOKENS.string, leave()),
      on(LINE_END, leave()),
      fallback({ token: TOKENS.string }),
    ],
  },
  verbatim_interpolated: {
    rules: [
      match(["{{", "}}", '""'], TOKENS.string_escape),
      match("{", TOKENS.punctuation, enter("hole_m1")),
      match('"', TOKENS.string, leave()),
      fallback({ token: TOKENS.string }),
    ],
  },
  char: {
    rules: [
      escape_rule,
      match("'", TOKENS.string, leave()),
      on(LINE_END, leave()),
      fallback({ token: TOKENS.string }),
    ],
  },
  // `"a"u8`
  u8_suffix: { rules: [keyword(["u8", "U8"], leave(), TOKENS.string), fallback(leave())] },
  escape: {
    rules: [
      on(LINE_END, leave()),
      match(["u", "x"], TOKENS.string_escape, goto("hex_4")),
      match("U", TOKENS.string_escape, goto("hex_8")),
      match(HIGH_SURROGATE, TOKENS.string_escape, goto("escape_low")),
      fallback({ token: TOKENS.string_escape, exit: true }),
    ],
  },
  escape_low: {
    rules: [match(LOW_SURROGATE, TOKENS.string_escape, leave()), fallback(leave())],
  },
  ...hex_escape_states(),
  ...raw_string_states(),
  // the look-ahead for a run of braces longer than a hole's opener: it
  // gives up at once, so the first brace reads as text
  brace_run: probe("brace_lead", [fallback(enter("brace_lead"))]),
  brace_lead: { rules: [match("{", TOKENS.string, leave()), fallback(leave())] },
  // `{x:N2}`: the format after `:`, to the hole's closer
  format_s: {
    rules: [
      match("}", TOKENS.punctuation, leave()),
      on(['"', ...LINE_END], leave()),
      escape_rule,
      fallback({ token: TOKENS.string }),
    ],
  },
};

for (let d = 1; d <= MAX_DOLLARS; d++) {
  string_states[`format_m${d}`] = {
    rules: [
      match("}".repeat(d), TOKENS.punctuation, leave()),
      on(['"', ...LINE_END], leave()),
      fallback({ token: TOKENS.string }),
    ],
  };
}

// ---------------------------------------------------------------------------
// numbers
// ---------------------------------------------------------------------------

const number_states: Record<string, GrammarState> = {
  decimal: {
    rules: [
      match(["_", DIGIT], TOKENS.number),
      on(".", enter("dot_probe")),
      match(["e", "E"], TOKENS.number, goto("exponent")),
      match(NUMBER_SUFFIXES, TOKENS.number, goto("number_suffix")),
      fallback(leave()),
    ],
  },
  // `1.5` goes on with the fraction, `1.ToString()` and `1..5` end the
  // number at the `.`
  dot_probe: probe("number_dot_end", [
    on(DIGIT, goto("number_dot")),
    fallback(goto("number_done")),
  ]),
  number_dot: { rules: [match(".", TOKENS.number, goto("fraction")), fallback(leave())] },
  number_done: { rules: [fallback(leave())] },
  // a `.` that ends the input
  number_dot_end: { rules: [match(".", TOKENS.punctuation, leave()), fallback(leave())] },
  fraction: {
    rules: [
      match(["_", DIGIT], TOKENS.number),
      match(["e", "E"], TOKENS.number, goto("exponent")),
      match(NUMBER_SUFFIXES, TOKENS.number, goto("number_suffix")),
      fallback(leave()),
    ],
  },
  exponent: {
    rules: [match(["+", "-", DIGIT], TOKENS.number, goto("exponent_digits")), fallback(leave())],
  },
  exponent_digits: {
    rules: [
      match(["_", DIGIT], TOKENS.number),
      match(NUMBER_SUFFIXES, TOKENS.number, goto("number_suffix")),
      fallback(leave()),
    ],
  },
  hex: {
    rules: [
      match(["_", HEX], TOKENS.number),
      match(INTEGER_SUFFIXES, TOKENS.number, goto("number_suffix")),
      fallback(leave()),
    ],
  },
  binary: {
    rules: [
      match(["_", "0", "1"], TOKENS.number),
      match(INTEGER_SUFFIXES, TOKENS.number, goto("number_suffix")),
      fallback(leave()),
    ],
  },
  number_suffix: { rules: [match(INTEGER_SUFFIXES, TOKENS.number), fallback(leave())] },
};

// ---------------------------------------------------------------------------
// code. Most brackets do not nest; a context says which ones it follows,
// what ends it and which words are keywords in it:
//   main         the file
//   nest         `(`, `[` or `{` inside an attribute, a hole or a query
//   nest_s       the same inside a one-line hole: a line break ends it
//   accessor     the braces of `set`, `init`, `add` or `remove`
//   accessor_x   `set => ...;`
//   hole_s       `{` in a `$"..."` string: a line break ends it
//   hole_m1..4   `{` in `$@"..."` or a raw string with that many `$`
//   query        a LINQ query, to `;` or a bracket it did not open
//   query_s      the same inside a one-line hole
// ---------------------------------------------------------------------------

interface Context {
  first: GrammarRule[];
  brackets: GrammarRule[];
  line: boolean;
  value: boolean;
  query: boolean;
  directives: boolean;
}

const NESTING = (nest: string): GrammarRule[] => [
  match(["(", "[", "{"], TOKENS.punctuation, enter(nest)),
  match([")", "]", "}"], TOKENS.punctuation, leave()),
];

const CONTEXTS: Record<string, Context> = {
  main: {
    first: [],
    brackets: [
      match("(", TOKENS.punctuation, enter("arg_gap")),
      match("{", TOKENS.punctuation, enter("brace_gap")),
      match([")", "[", "]", "}"], TOKENS.punctuation),
    ],
    line: false,
    value: false,
    query: false,
    directives: true,
  },
  nest: {
    first: [],
    brackets: NESTING("nest"),
    line: false,
    value: false,
    query: false,
    directives: true,
  },
  nest_s: {
    first: [],
    brackets: NESTING("nest_s"),
    line: true,
    value: false,
    query: false,
    directives: false,
  },
  accessor: {
    first: [],
    brackets: [
      match("(", TOKENS.punctuation, enter("arg_gap")),
      match("{", TOKENS.punctuation, enter("accessor")),
      match("}", TOKENS.punctuation, leave()),
      match([")", "[", "]"], TOKENS.punctuation),
    ],
    line: false,
    value: true,
    query: false,
    directives: true,
  },
  accessor_x: {
    first: [match(";", TOKENS.punctuation, leave()), on("}", leave())],
    brackets: [
      match("(", TOKENS.punctuation, enter("arg_gap")),
      match("{", TOKENS.punctuation, enter("accessor")),
      match([")", "[", "]"], TOKENS.punctuation),
    ],
    line: false,
    value: true,
    query: false,
    directives: true,
  },
  hole_s: {
    first: [
      match("}", TOKENS.punctuation, leave()),
      match(":", TOKENS.punctuation, goto("format_s")),
    ],
    brackets: [
      match(["(", "[", "{"], TOKENS.punctuation, enter("nest_s")),
      match([")", "]"], TOKENS.punctuation),
    ],
    line: true,
    value: false,
    query: false,
    directives: false,
  },
  query: {
    first: [on([")", "]", "}", ";"], leave())],
    brackets: [match(["(", "[", "{"], TOKENS.punctuation, enter("nest"))],
    line: false,
    value: false,
    query: true,
    directives: true,
  },
  query_s: {
    first: [on([")", "]", "}", ";"], leave())],
    brackets: [match(["(", "[", "{"], TOKENS.punctuation, enter("nest_s"))],
    line: true,
    value: false,
    query: true,
    directives: false,
  },
};

for (let d = 1; d <= MAX_DOLLARS; d++) {
  CONTEXTS[`hole_m${d}`] = {
    first: [
      match("}".repeat(d), TOKENS.punctuation, leave()),
      match(":", TOKENS.punctuation, goto(`format_m${d}`)),
    ],
    brackets: [
      match(["(", "[", "{"], TOKENS.punctuation, enter("nest")),
      match([")", "]", "}"], TOKENS.punctuation),
    ],
    line: false,
    value: false,
    query: false,
    directives: false,
  };
}

function code(ctx: Context): GrammarRule[] {
  return [
    ...ctx.first,
    on(SPACE),
    ctx.line ? on(LINE_END, leave()) : on(LINE_END, enter("line_gap")),

    ...comment_rules,

    // literals
    ...string_openers(),
    match(["0x", "0X"], TOKENS.number, enter("hex")),
    match(["0b", "0B"], TOKENS.number, enter("binary")),
    match(DIGIT, TOKENS.number, enter("decimal")),
    match(
      [..."0123456789"].map((c) => `.${c}`),
      TOKENS.number,
      enter("fraction"),
    ),

    ctx.directives
      ? match("#", TOKENS.keyword, enter("directive"))
      : match("#", TOKENS.punctuation),
    match("@", TOKENS.identifier, enter("at_name")),
    match("$", TOKENS.punctuation),

    // brackets
    ...ctx.brackets,
    match(",", TOKENS.punctuation, enter("comma_gap")),
    match([";", ":"], TOKENS.punctuation),

    match(["?.", "::", "->"], TOKENS.operator, enter("after_dot")),
    match(".", TOKENS.punctuation, enter("after_dot")),
    match(OPERATORS, TOKENS.operator),

    // keywords that read what follows them
    keyword(TYPE_DECLARATIONS, enter("after_type")),
    keyword(["namespace"], enter("after_namespace")),
    keyword(["using"], enter("after_using")),
    keyword(["new"], enter("after_new")),
    keyword(["true", "false"], {}, TOKENS.boolean),
    keyword(["null"], {}, TOKENS.null),
    keyword([...RESERVED, ...PREDEFINED]),
    ...(ctx.value ? [keyword(["value"])] : []),
    ...(ctx.query ? [keyword(QUERY_WORDS)] : []),

    // contextual keywords
    words_then(["var"], "kw_var"),
    words_then(["dynamic", "nint", "nuint"], "kw_type"),
    words_then(["async"], "kw_async"),
    words_then(["partial", "required", "scoped", "alias"], "kw_mod"),
    words_then(["file"], "kw_file"),
    words_then(["record"], "kw_record"),
    words_then(["await", "when"], "kw_prefix"),
    words_then(["not", "and", "or"], "kw_pattern"),
    words_then(["get"], "kw_get"),
    words_then(["managed", "unmanaged"], "kw_callconv"),
    words_then(["set", "init", "add", "remove"], "kw_set"),
    words_then(["with"], "kw_with"),
    words_then(["nameof"], "kw_nameof"),
    words_then(["yield"], "kw_yield"),
    words_then(["global"], "kw_global"),
    words_then(["where"], "kw_where"),
    words_then(["from"], ctx.line ? "kw_from_s" : "kw_from"),

    on(WORD_START, enter("np")),
  ];
}

const code_states: Record<string, GrammarState> = {};
for (const [name, ctx] of Object.entries(CONTEXTS)) code_states[name] = { rules: code(ctx) };

export default define_grammar({
  name: "csharp",
  states: {
    // the first state: an attribute or byte order mark at the very start,
    // then the file
    boot: {
      rules: [
        on([...SPACE, BYTE_ORDER_MARK]),
        on("[", enter("attr_probe")),
        fallback(goto("main")),
      ],
    },
    ...code_states,
    ...gap_states,
    ...attribute_states,
    ...directive_states,

    // after `.`: a member name, never a keyword
    after_dot: {
      rules: [
        keyword(["this", "operator"], leave()),
        match("@", TOKENS.identifier, goto("at_name")),
        on(WORD_START, enter("np")),
        fallback(leave()),
      ],
    },

    // `@class`: a name, never a keyword
    at_name: { rules: [match(WORD, TOKENS.identifier), fallback(leave())] },

    // `class Name`, `record struct Name`
    after_type: {
      rules: [
        on(SPACE),
        keyword(["struct", "class"]),
        match("@", TOKENS.class_name, goto("as_class")),
        match(WORD_START, TOKENS.class_name, goto("as_class")),
        fallback(leave()),
      ],
    },
    as_kw_type: { rules: [match(WORD, TOKENS.keyword), fallback(goto("after_type"))] },

    // `namespace A.B`
    after_namespace: {
      rules: [
        on(SPACE),
        match(WORD_START, TOKENS.namespace, goto("as_namespace")),
        fallback(leave()),
      ],
    },
    as_namespace: { rules: [match([...WORD, "."], TOKENS.namespace), fallback(leave())] },

    // `using System.Text;`, `using static A.B;`, `using X = A.B;`; a
    // declaration (`using var x`, `using Stream s =`, `using (`) is code
    after_using: {
      rules: [
        on(SPACE),
        keyword(["static", "unsafe"]),
        match("=", TOKENS.operator),
        { ...on(["var", "await", "ref", "scoped"], leave()), boundary: true },
        on(WORD_START, enter("using_probe")),
        fallback(leave()),
      ],
    },
    using_probe: probe("as_namespace", [
      on([...WORD, "."]),
      on(SPACE, enter("using_space")),
      on("<", goto("gap_leave")),
      fallback(enter("as_namespace")),
    ]),
    using_space: probe("as_namespace", [
      on(SPACE),
      on([...WORD_START, "@"], goto("gap_leave")),
      fallback(enter("as_namespace")),
    ]),

    // `new Name(...)`: a class name; `new()`, `new[]`, `new int[3]` are code
    after_new: {
      rules: [
        on(SPACE),
        keyword(["nint", "nuint", "dynamic"], leave()),
        {
          ...on(
            [...PREDEFINED, ...RESERVED, "async", "partial", "required", "record", "var"],
            leave(),
          ),
          boundary: true,
        },
        on(WORD_START, goto("as_class")),
        fallback(leave()),
      ],
    },

    // `where T : class, IComparable<T>, new()`
    as_where: { rules: [match(WORD, TOKENS.keyword), fallback(goto("where_clause"))] },
    where_clause: {
      rules: [
        on(SPACE),
        keyword(["class", "struct", "unmanaged", "notnull", "default", "new"]),
        match(["(", ")", ":", ",", "."], TOKENS.punctuation),
        match("?", TOKENS.operator),
        { ...on(["where"], leave()), boundary: true },
        match(WORD_START, TOKENS.class_name, enter("as_class")),
        fallback(leave()),
      ],
    },

    // `from x in xs`: the query reads its words as keywords
    as_from: { rules: [match(WORD, TOKENS.keyword), fallback(goto("query"))] },
    as_from_s: { rules: [match(WORD, TOKENS.keyword), fallback(goto("query_s"))] },

    // accessors: the word, then its body
    as_accessor_block: {
      rules: [match(WORD, TOKENS.keyword), fallback(goto("accessor_open"))],
    },
    accessor_open: {
      rules: [on(WS), match("{", TOKENS.punctuation, goto("accessor")), fallback(leave())],
    },
    as_accessor_arrow: {
      rules: [match(WORD, TOKENS.keyword), fallback(goto("accessor_arrow"))],
    },
    accessor_arrow: {
      rules: [on(WS), match("=>", TOKENS.operator, goto("accessor_x")), fallback(leave())],
    },

    ...name_probes,
    ...soft_probes,
    ...generic_states,

    as_identifier: { rules: [match(WORD, TOKENS.identifier), fallback(leave())] },
    as_function: name_as(TOKENS.function),
    as_class: name_as(TOKENS.class_name),
    as_constant: { rules: [match(WORD, TOKENS.constant), fallback(leave())] },
    as_keyword: { rules: [match(WORD, TOKENS.keyword), fallback(leave())] },
    as_parameter: { rules: [match(WORD, TOKENS.parameter), fallback(leave())] },

    ...comment_states,
    ...string_states,
    ...number_states,
  },
});
