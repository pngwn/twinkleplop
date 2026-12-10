// Java grammar for twinkleplop syntax highlighting.
//
// Scope:
//   - Java 21+ source: reserved keywords, the contextual ones (`var`,
//     `record`, `sealed`, `non-sealed`, `permits`, `yield`, `when`, and the
//     module-info words), annotations (`@Name`, `@a.b.Name`, `@interface`),
//     generics, lambdas and method references, switch expressions and
//     patterns, records and enums.
//   - Literals: strings, chars and text blocks (`"""`) with every escape
//     (`\n`, octal `\0`-`\377`, `\s`, `\u` with any number of `u`s, and the
//     line-ending `\` of a text block); decimal, hex, octal and binary
//     integers with `_` and `l`/`L`; decimal and hex floats (`1e3f`,
//     `0x1.8p3`, `.5d`).
//   - Comments: line, block, Javadoc `/** */` and Markdown doc lines `///`.
//     In doc comments a block tag at a line start (`@param`, `@return`, ...)
//     is a keyword, the name after `@param` a parameter, the type after
//     `@throws` / `@exception` a class name, and the tag of an inline
//     `{@code ...}` / `{@link ...}` a keyword.
//   - Names by shape: a name followed by `(` is a function, a capitalized
//     name a class name, an all-caps name (two letters or more) a constant,
//     unless a name follows it (`URL url`), then it is a class name. The
//     name after `new` is a class name, the name after `::` a function.
//
// How `<` is read: a look-ahead from the `<` reads what a type argument
// list may hold (names, `.`, `,`, `?`, `&`, `[]`, `@`, nested `<>`, up to
// eight deep) to a `>`. If it gets there, `<` and `>` are punctuation and
// `>>` closes two lists; otherwise `<` is the less-than operator. The
// look-ahead stops at the first other character, and the reader of a list
// it accepted reads the same characters, so both agree on where it ends.
//
// Known limitations:
//   - `a < b, c > d` in call arguments reads as a type argument list, as a
//     plain reading of the characters cannot tell.
//   - Type argument lists nested more than eight deep, or holding a comment,
//     read as operators.
//   - Unicode escapes outside literals (`\u0041` in a name) are not decoded,
//     and a `\u0022` inside a string is an escape, not its end.
//   - A keyword followed by a non-ASCII letter (`intà`) reads as the keyword.
//   - Capitalized enum constants (`Red`) read as class names, all-caps class
//     names after anything but `new` or before a name (`URL.of`) as
//     constants.
//   - A ternary `:` or a lambda `->` in a `case` guard ends the label early;
//     `when` after it reads as a name.
//   - Nested braces in an inline doc tag are followed three deep.
//   - `yield(` with no space reads as a method name, and a `yield` variable
//     before `+`, `-` or `(` in an expression as the keyword.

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

export const KEYWORDS = [
  "abstract",
  "assert",
  "break",
  "case",
  "catch",
  "class",
  "const",
  "continue",
  "default",
  "do",
  "else",
  "enum",
  "extends",
  "final",
  "finally",
  "for",
  "goto",
  "if",
  "implements",
  "import",
  "instanceof",
  "interface",
  "native",
  "new",
  "package",
  "private",
  "protected",
  "public",
  "return",
  "static",
  "strictfp",
  "super",
  "switch",
  "synchronized",
  "this",
  "throw",
  "throws",
  "transient",
  "try",
  "volatile",
  "while",
  // contextual, a keyword everywhere but after `.`
  "non-sealed",
];

export const PRIMITIVE_TYPES = [
  "boolean",
  "byte",
  "char",
  "double",
  "float",
  "int",
  "long",
  "short",
  "void",
];

// contextual keywords that are a keyword when a name follows them
// (`var x`, `record Point(`, `sealed interface`, `requires static m;`),
// and a name otherwise (`record.value()`, `var = 1`)
export const CONTEXTUAL_KEYWORDS = [
  "var",
  "record",
  "sealed",
  "permits",
  "module",
  "open",
  "requires",
  "transitive",
  "exports",
  "opens",
  "to",
  "uses",
  "provides",
  "with",
];

const OPERATORS = [
  ">>>=",
  "<<=",
  ">>=",
  ">>>",
  "<<",
  ">>",
  "->",
  "++",
  "--",
  "&&",
  "||",
  "==",
  "!=",
  "<=",
  ">=",
  "+=",
  "-=",
  "*=",
  "/=",
  "&=",
  "|=",
  "^=",
  "%=",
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
  "=",
  ">",
  "?",
  ":",
];

const PUNCTUATION = ["(", ")", "[", "]", "{", "}", ";", ",", "...", "@"];

const DOT_FLOAT_STARTS = [".0", ".1", ".2", ".3", ".4", ".5", ".6", ".7", ".8", ".9"];

// ---------------------------------------------------------------------------
// character classes
// ---------------------------------------------------------------------------

// every code unit past ASCII, lone surrogates included, reads as part of a
// name: Java names may hold any Unicode letter
const NON_ASCII = range([[0x80, 0xffff]]);
const WORD = [ALNUM, "_", "$", NON_ASCII];
const WORD_START = [LETTER, "_", "$", NON_ASCII];
const SPACE = [" ", "\t", "\f"];
const WS = [" ", "\t", "\f", "\n", "\r"];
const LINE_END = ["\n", "\r"];

// ---------------------------------------------------------------------------
// names: a look-ahead reads the name and what follows it, then one of the
// `as_*` states reads the name again with the type it settled on
// ---------------------------------------------------------------------------

type Exit = (state: string) => Partial<GrammarRule>;

// `exit` is how a look-ahead hands over: `enter` from a state that stays
// under the name, `goto` from one the name replaces (after `.`)
function name_probes(prefix: string, exit: Exit): Record<string, GrammarState> {
  return {
    // `_` alone is the unnamed variable, a keyword
    [`${prefix}under`]: {
      mode: "probe",
      fallback: "as_keyword",
      rules: [on(WORD, goto(`${prefix}low`)), fallback(exit("as_keyword"))],
    },
    // started with a lowercase letter, `_` or `$`
    [`${prefix}low`]: {
      mode: "probe",
      fallback: "as_identifier",
      rules: [
        on(WORD),
        on(WS, goto(`${prefix}low_ws`)),
        on("(", exit("as_function")),
        fallback(exit("as_identifier")),
      ],
    },
    [`${prefix}low_ws`]: {
      mode: "probe",
      fallback: "as_identifier",
      rules: [on(WS), on("(", exit("as_function")), fallback(exit("as_identifier"))],
    },
    // one capital letter so far
    [`${prefix}up`]: {
      mode: "probe",
      fallback: "as_class",
      rules: [on(UPPER, goto(`${prefix}caps`)), on([DIGIT, "_", "$"]), fallback(exit("as_class"))],
    },
    // capitals, digits and `_` only, two capitals or more
    [`${prefix}caps`]: {
      mode: "probe",
      fallback: "as_constant",
      rules: [
        on([UPPER, DIGIT, "_", "$"]),
        on(LOWER, exit("as_class")),
        on(NON_ASCII, exit("as_class")),
        on(WS, goto(`${prefix}caps_ws`)),
        fallback(exit("as_constant")),
      ],
    },
    [`${prefix}caps_ws`]: {
      mode: "probe",
      fallback: "as_constant",
      rules: [on(WS), on(WORD_START, exit("as_class")), fallback(exit("as_constant"))],
    },
  };
}

// the rules that start a name look-ahead
const names = (prefix: string): GrammarRule[] => [
  on(UPPER, enter(`${prefix}up`)),
  on("_", enter(`${prefix}under`)),
  on([LOWER, "$", NON_ASCII], enter(`${prefix}low`)),
];

const name_as = (token: string): GrammarState => ({
  rules: [match(WORD, token), fallback(leave())],
});

// ---------------------------------------------------------------------------
// type arguments: the look-ahead from `<`, one pair of states per depth.
// A move that reads its character is an `enter`: in a look-ahead a `goto`
// without a token does not read it. The stack it grows is dropped when the
// look-ahead ends
// ---------------------------------------------------------------------------

const TYPE_ARGS_DEPTH = 8;

function type_args_probes(): Record<string, GrammarState> {
  const states: Record<string, GrammarState> = {};
  for (let d = 0; d < TYPE_ARGS_DEPTH; d++) {
    // the closing `>` of the outer list: `>>`, `>=` and the like after it
    // are an operator, so the `<` was a comparison
    const close: GrammarRule[] =
      d === 0
        ? [
            on([">>", ">=", ">>=", ">>>", ">>>="], enter("lt_operator")),
            on(">", enter("type_args_open")),
          ]
        : [on(">", enter(`ta_after_${d - 1}`))];
    const open: GrammarRule =
      d + 1 < TYPE_ARGS_DEPTH ? on("<", enter(`ta_${d + 1}`)) : on("<", enter("lt_operator"));
    const shared: GrammarRule[] = [
      on(WS),
      on(["&&", "&=", "<<", "<=", "->"], enter("lt_operator")),
      ...close,
      open,
      on([".", ",", "?", "&", "[", "]", "@"], enter(`ta_${d}`)),
    ];
    // between names: a name may start here, a digit may not
    states[`ta_${d}`] = {
      mode: "probe",
      fallback: "lt_operator",
      rules: [...shared, on(WORD_START, goto(`ta_after_${d}`)), fallback(enter("lt_operator"))],
    };
    // in or after a name
    states[`ta_after_${d}`] = {
      mode: "probe",
      fallback: "lt_operator",
      rules: [...shared, on(WORD), fallback(enter("lt_operator"))],
    };
  }
  return states;
}

// ---------------------------------------------------------------------------
// doc comments: `/** */` (block) and `///` lines (line)
// ---------------------------------------------------------------------------

const INLINE_TAG_DEPTH = 3;

function doc_states(prefix: string, block: boolean): Record<string, GrammarState> {
  // where a doc comment ends: `*/` for a block, the line end for a line
  const end: GrammarRule[] = block
    ? [match("*/", TOKENS.comment, leave())]
    : [on(LINE_END, leave())];
  const newline: GrammarRule[] = block ? [match("\n", TOKENS.comment, goto(`${prefix}start`))] : [];
  const body = goto(`${prefix}body`);
  const states: Record<string, GrammarState> = {
    // a line start: an `@` here opens a block tag
    [`${prefix}start`]: {
      rules: [
        ...end,
        match(block ? [...SPACE, "\n", "\r", "*"] : SPACE, TOKENS.comment),
        keyword(["@param"], goto(`${prefix}param`)),
        keyword(["@throws", "@exception"], goto(`${prefix}throws`)),
        match("@", TOKENS.keyword, goto(`${prefix}tag`)),
        fallback(body),
      ],
    },
    [`${prefix}tag`]: {
      rules: [match([ALNUM, "-", "_", "."], TOKENS.keyword), fallback(body)],
    },
    [`${prefix}param`]: {
      rules: [
        match(SPACE, TOKENS.comment),
        match([...WORD, "<"], TOKENS.parameter, goto(`${prefix}param_name`)),
        fallback(body),
      ],
    },
    [`${prefix}param_name`]: {
      rules: [match([...WORD, ">"], TOKENS.parameter), fallback(body)],
    },
    [`${prefix}throws`]: {
      rules: [
        match(SPACE, TOKENS.comment),
        match(WORD_START, TOKENS.class_name, goto(`${prefix}throws_name`)),
        fallback(body),
      ],
    },
    [`${prefix}throws_name`]: {
      rules: [match([...WORD, "."], TOKENS.class_name), fallback(body)],
    },
    [`${prefix}body`]: {
      rules: [
        ...end,
        ...newline,
        match("{", TOKENS.comment, enter(`${prefix}inline`)),
        fallback({ token: TOKENS.comment }),
      ],
    },
    // after a `{`: an inline tag when an `@` follows
    [`${prefix}inline`]: {
      rules: [match("@", TOKENS.keyword, goto(`${prefix}inline_name`)), fallback(leave())],
    },
    [`${prefix}inline_name`]: {
      rules: [match(LETTER, TOKENS.keyword), fallback(goto(`${prefix}inline_1`))],
    },
  };
  // the inline tag's text, its braces followed a few deep; the end of the
  // doc comment unwinds every level without reading it
  const unwind: GrammarRule[] = block ? [on("*/", leave())] : [on(LINE_END, leave())];
  for (let d = 1; d <= INLINE_TAG_DEPTH; d++) {
    states[`${prefix}inline_${d}`] = {
      rules: [
        ...unwind,
        match("}", TOKENS.comment, leave()),
        d < INLINE_TAG_DEPTH
          ? match("{", TOKENS.comment, enter(`${prefix}inline_${d + 1}`))
          : match("{", TOKENS.comment),
        fallback({ token: TOKENS.comment }),
      ],
    };
  }
  return states;
}

// ---------------------------------------------------------------------------
// code
// ---------------------------------------------------------------------------

const contextual = (words: string[]): GrammarRule => ({
  ...on(words, enter("contextual_probe")),
  boundary: true,
});

// the rules every code state shares. `in_case` is the label of a `case`,
// where `when` is a keyword and `->` or `:` ends the label
function code(in_case: boolean): GrammarRule[] {
  return [
    on(WS),

    // comments: `/**/` is an empty block comment, not a doc comment
    match("/**/", TOKENS.comment),
    match("/**", TOKENS.comment, enter("doc_start")),
    match("///", TOKENS.comment, enter("line_doc_start")),
    match("//", TOKENS.comment, enter("line_comment")),
    match("/*", TOKENS.comment, enter("block_comment")),

    // literals
    match('"""', TOKENS.string, enter("text_block")),
    match('"', TOKENS.string, enter("string")),
    match("'", TOKENS.string, enter("char")),
    match(DOT_FLOAT_STARTS, TOKENS.number, enter("fraction")),
    match(["0x", "0X"], TOKENS.number, enter("hex")),
    match(["0b", "0B"], TOKENS.number, enter("binary")),
    match(DIGIT, TOKENS.number, enter("decimal")),

    // annotations
    keyword(["@interface"]),
    match("@", TOKENS.decorator, enter("annotation")),

    ...(in_case
      ? [
          match(["->", ":"], TOKENS.operator, leave()),
          on([";", "{", "}"], leave()),
          keyword(["when"]),
          keyword(["case"]),
        ]
      : [keyword(["case"], enter("case_label"))]),

    match("::", TOKENS.operator, enter("after_colons")),
    on("<", enter("ta_0")),
    match(OPERATORS, TOKENS.operator),
    match(".", TOKENS.punctuation, enter("after_dot")),
    match(PUNCTUATION, TOKENS.punctuation),

    keyword(["new"], enter("after_new")),
    keyword(KEYWORDS),
    keyword(PRIMITIVE_TYPES),
    keyword(["true", "false"], {}, TOKENS.boolean),
    keyword(["null"], {}, TOKENS.null),
    contextual(CONTEXTUAL_KEYWORDS),
    { ...on("yield", enter("yield_probe")), boundary: true },

    ...names("p_"),
  ];
}

// one escape after a `\`, shared by strings, chars and text blocks
const escape_states: Record<string, GrammarState> = {
  escape: {
    rules: [
      // a `\` at a line end: the end of a string or char reads the line
      // end, a text block reads it as text
      on(LINE_END, leave()),
      match("u", TOKENS.string_escape, goto("escape_u")),
      match(range([["0", "3"]]), TOKENS.string_escape, goto("escape_octal_2")),
      match(range([["4", "7"]]), TOKENS.string_escape, goto("escape_octal_1")),
      fallback({ token: TOKENS.string_escape, exit: true }),
    ],
  },
  // `\u`, `\uu`, ... then four hex digits
  escape_u: {
    rules: [
      match("u", TOKENS.string_escape),
      match(HEX, TOKENS.string_escape, goto("escape_hex_3")),
      fallback(leave()),
    ],
  },
  escape_hex_3: {
    rules: [match(HEX, TOKENS.string_escape, goto("escape_hex_2")), fallback(leave())],
  },
  escape_hex_2: {
    rules: [match(HEX, TOKENS.string_escape, goto("escape_hex_1")), fallback(leave())],
  },
  escape_hex_1: {
    rules: [match(HEX, TOKENS.string_escape, leave()), fallback(leave())],
  },
  // up to two more octal digits after `\0`-`\3`, one more after `\4`-`\7`
  escape_octal_2: {
    rules: [
      match(range([["0", "7"]]), TOKENS.string_escape, goto("escape_octal_1")),
      fallback(leave()),
    ],
  },
  escape_octal_1: {
    rules: [match(range([["0", "7"]]), TOKENS.string_escape, leave()), fallback(leave())],
  },
};

const number_end = (suffixes: string[]): GrammarRule[] => [
  match(suffixes, TOKENS.number, leave()),
  fallback(leave()),
];

export default define_grammar({
  name: "java",
  states: {
    main: { rules: code(false) },

    // after `case`, to the `->` or `:` that ends the label
    case_label: { rules: code(true) },

    // after `.`: a member name, never a contextual keyword
    after_dot: {
      rules: [
        on(WS),
        keyword(["class", "this", "super", "new"], leave()),
        ...names("m_"),
        fallback(leave()),
      ],
    },

    // after `::`: a method name or `new`
    after_colons: {
      rules: [
        on(WS),
        keyword(["new"], leave()),
        match(WORD_START, TOKENS.function, goto("as_function")),
        fallback(leave()),
      ],
    },

    // after `new`: a capitalized name is a class name, whatever its shape
    after_new: {
      rules: [on(WS), match(UPPER, TOKENS.class_name, goto("as_class")), fallback(leave())],
    },

    // a word that is a keyword only when a name follows it
    contextual_probe: {
      mode: "probe",
      fallback: "as_identifier",
      rules: [
        on(WORD),
        on(WS, goto("contextual_probe_ws")),
        on("(", enter("as_function")),
        fallback(enter("as_identifier")),
      ],
    },
    contextual_probe_ws: {
      mode: "probe",
      fallback: "as_identifier",
      rules: [
        on(WS),
        // `to instanceof T`: a name before an operator word
        { ...on("instanceof", enter("as_identifier")), boundary: true },
        on(WORD_START, enter("as_keyword")),
        on("(", enter("as_function")),
        fallback(enter("as_identifier")),
      ],
    },

    // `yield`: a keyword when a value follows it (`yield x;`, `yield -1;`,
    // `yield (T) x;`), a name when what follows ends or continues a name
    // (`int yield = 1;`, `yield[0]`). A `(` right after it, with no space,
    // is a method declaration (`void yield()`): a call needs a qualifier
    yield_probe: {
      mode: "probe",
      fallback: "as_keyword",
      rules: [
        on(WORD),
        on(WS, goto("yield_probe_ws")),
        on("(", enter("as_function")),
        on(["!=", "+=", "-=", "++", "--", "->"], enter("as_identifier")),
        on(['"', "'", "!", "~", "-", "+"], enter("as_keyword")),
        fallback(enter("as_identifier")),
      ],
    },
    yield_probe_ws: {
      mode: "probe",
      fallback: "as_keyword",
      rules: [
        on(WS),
        { ...on("instanceof", enter("as_identifier")), boundary: true },
        on(["!=", "+=", "-=", "->"], enter("as_identifier")),
        on([...WORD_START, DIGIT, '"', "'", "!", "~", "-", "+", "("], enter("as_keyword")),
        fallback(enter("as_identifier")),
      ],
    },

    ...name_probes("p_", enter),
    ...name_probes("m_", goto),
    as_identifier: name_as(TOKENS.identifier),
    as_function: name_as(TOKENS.function),
    as_class: name_as(TOKENS.class_name),
    as_constant: name_as(TOKENS.constant),
    as_keyword: name_as(TOKENS.keyword),

    // `@Name`, `@a.b.Name`
    annotation: {
      rules: [match([...WORD, "."], TOKENS.decorator), fallback(leave())],
    },

    // `<`: a type argument list or the less-than operator
    ...type_args_probes(),
    lt_operator: {
      rules: [match("<", TOKENS.operator, leave()), fallback(leave())],
    },
    type_args_open: {
      rules: [match("<", TOKENS.punctuation, goto("type_args")), fallback(leave())],
    },
    type_args: {
      rules: [
        on(WS),
        match(">", TOKENS.punctuation, leave()),
        match("<", TOKENS.punctuation, enter("type_args")),
        match([".", ",", "[", "]"], TOKENS.punctuation),
        match(["?", "&"], TOKENS.operator),
        match("@", TOKENS.decorator, enter("annotation")),
        keyword(["extends", "super"]),
        keyword(PRIMITIVE_TYPES),
        ...names("p_"),
        fallback(leave()),
      ],
    },

    // comments
    line_comment: {
      rules: [on(LINE_END, leave()), fallback({ token: TOKENS.comment })],
    },
    block_comment: {
      rules: [match("*/", TOKENS.comment, leave()), fallback({ token: TOKENS.comment })],
    },
    ...doc_states("doc_", true),
    ...doc_states("line_doc_", false),

    // literals
    string: {
      rules: [
        match("\\", TOKENS.string_escape, enter("escape")),
        match('"', TOKENS.string, leave()),
        on(LINE_END, leave()),
        fallback({ token: TOKENS.string }),
      ],
    },
    char: {
      rules: [
        match("\\", TOKENS.string_escape, enter("escape")),
        match("'", TOKENS.string, leave()),
        on(LINE_END, leave()),
        fallback({ token: TOKENS.string }),
      ],
    },
    text_block: {
      rules: [
        match("\\", TOKENS.string_escape, enter("escape")),
        match('"""', TOKENS.string, leave()),
        fallback({ token: TOKENS.string }),
      ],
    },
    ...escape_states,

    // numbers: entered once, phases move with goto, every end leaves
    decimal: {
      rules: [
        match(["_", DIGIT], TOKENS.number),
        match(".", TOKENS.number, goto("fraction")),
        match(["e", "E"], TOKENS.number, goto("exponent")),
        ...number_end(["l", "L", "f", "F", "d", "D"]),
      ],
    },
    fraction: {
      rules: [
        match(["_", DIGIT], TOKENS.number),
        match(["e", "E"], TOKENS.number, goto("exponent")),
        ...number_end(["f", "F", "d", "D"]),
      ],
    },
    exponent: {
      rules: [match(["+", "-", DIGIT], TOKENS.number, goto("exponent_digits")), fallback(leave())],
    },
    exponent_digits: {
      rules: [match(["_", DIGIT], TOKENS.number), ...number_end(["f", "F", "d", "D"])],
    },
    hex: {
      rules: [
        match(["_", HEX], TOKENS.number),
        match(".", TOKENS.number, goto("hex_fraction")),
        match(["p", "P"], TOKENS.number, goto("exponent")),
        ...number_end(["l", "L"]),
      ],
    },
    hex_fraction: {
      rules: [
        match(["_", HEX], TOKENS.number),
        match(["p", "P"], TOKENS.number, goto("exponent")),
        fallback(leave()),
      ],
    },
    binary: {
      rules: [match(["_", "0", "1"], TOKENS.number), ...number_end(["l", "L"])],
    },
  },
});
