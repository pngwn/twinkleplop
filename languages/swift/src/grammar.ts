// Swift grammar for twinkleplop syntax highlighting.
//
// Scope:
//   - Swift 5.9 and 6 source: reserved keywords everywhere, contextual
//     keywords only where they act as one (see below), attributes
//     (`@MainActor`, `@available(iOS 17, *)`, property wrappers), compiler
//     directives (`#if os(iOS)`, `#available`, `#warning`), freestanding
//     macros (`#stringify(x)`, `#Preview`), key paths (`\.a.b`), `$0` and
//     `$name`, backtick names, custom operators.
//   - Literals: strings with escapes (`\n`, `\u{1F600}`) and interpolation
//     (`\(expr)`, any code inside, nested strings included), multi-line
//     strings (`"""`), extended delimiters (`#"..."#`, `##"""..."""##`) where
//     only `\#` (as many `#` as the opener) starts an escape or `\#(...)`,
//     regex literals (`/a+/`, `#/a/b/#`, multi-line `#/` ... `/#`), numbers
//     (`1_000`, `1.5e-3`, `0xFF`, `0x1p3`, `0x1.8p-2`, `0o17`, `0b1010`).
//   - Comments: line, block (nested, `/* /* */ */`), doc comments (`///`,
//     `/** */`) with their callouts (`- Parameter name:`, `- Returns:`, a
//     `- name:` item under `- Parameters:`), and a `#!` line.
//   - Names by shape: a name followed by `(` (or by type arguments then `(`)
//     is a function, a capitalized name a class name. A closure's
//     parameters before `in` are parameters.
//
// Contextual keywords read as keywords only where they act as one, names
// everywhere else:
//   - declaration modifiers (`open`, `final`, `override`, `lazy`, `weak`,
//     `mutating`, `nonisolated`, `convenience`, `package`, ...) when another
//     modifier or a declaration word (`func`, `var`, `class`, `init`, ...)
//     follows on the same line, or their argument (`nonisolated(unsafe)`,
//     `unowned(safe)`, `package(set)`);
//   - `some`, `any`, `each`, `isolated`, `sending`, `borrowing` and
//     `consuming` before a type (a capitalized name, `(` or `[`);
//   - `await`, `consume`, `copy`, `discard` and `unsafe` before an
//     expression; `async` and `reasync` where they mark an effect;
//   - `get`, `set`, `willSet`, `didSet`, `_read` and `_modify` as accessors
//     (before `{`, `}`, another accessor, an effect, or `(name) {`);
//   - `actor` and `macro` before the name they declare; `weak` and
//     `unowned` before a name (capture lists);
//   - after `.`, `let`, `var` or `func`, and as an argument label before
//     `:`, a word is a name (`.default`, `f(for: x)`); `.init` and `.self`
//     stay keywords.
//
// How `/` is read: after a space, a line break, the start of the file or one
// of `( [ { , ; :`, a `/` not followed by a space starts a regex literal when
// a look-ahead finds its closing `/` on the same line, as the compiler's
// lexer decides: escapes (`\/`) are skipped, an unbalanced `)` outside a
// character class, a space before the closing `/`, a `/` or `*` after it,
// or the line end make the `/` an operator. The reader of an accepted regex
// stops at the same first unescaped `/`. Elsewhere `/` is division.
//
// How `<` is read: right after a name (no space), a look-ahead reads what a
// generic argument list may hold (names, `.`, `,`, `?`, `!`, `:`, `&`, `@`,
// `~`, `->`, `...`, digits, brackets, eight levels deep at most) to its
// `>`. If it gets there, the brackets are punctuation; otherwise `<` is an
// operator. The reader of an accepted list counts `<`, `(`, `[` and `>`,
// `)`, `]` the same way, so both end at the same `>`.
//
// Known limitations:
//   - Past 256 open levels of the core state stack (nested comments,
//     string interpolations, parentheses inside interpolations) the rest of
//     the file reads wrongly.
//   - An unclosed block comment, multi-line string or multi-line regex runs
//     to the end of the file.
//   - More than eight `#` around a string or regex: the outer `#` read as
//     punctuation, and a closer with eight or more (but fewer than the
//     opener's) `#` ends it early.
//   - `a<b, c>d` (no spaces) reads as generic arguments.
//   - A modifier at the end of a line (`public\nfunc f()`) reads as a name.
//   - A `/` after an operator character (`x=/a/`) is never a regex; a regex
//     starting with a space (`/ a/`, valid only in some positions) reads as
//     division.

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

// keywords everywhere (some read their own follow-on, see `code`)
export const RESERVED = [
  "Any",
  "as",
  "break",
  "case",
  "catch",
  "continue",
  "default",
  "defer",
  "deinit",
  "do",
  "else",
  "fallthrough",
  "for",
  "guard",
  "if",
  "in",
  "inout",
  "is",
  "operator",
  "repeat",
  "rethrows",
  "return",
  "self",
  "Self",
  "static",
  "super",
  "switch",
  "throw",
  "throws",
  "try",
  "where",
  "while",
];

// access levels: `private(set)` reads `set` as a keyword
const ACCESS = ["private", "fileprivate", "internal", "public"];

// a keyword when another modifier or a declaration word follows it
export const MODIFIERS = [
  "open",
  "package",
  "final",
  "override",
  "convenience",
  "required",
  "lazy",
  "dynamic",
  "optional",
  "indirect",
  "mutating",
  "nonmutating",
  "nonisolated",
  "distributed",
  "prefix",
  "postfix",
  "infix",
  "__consuming",
];

// what a modifier may stand before
const MODIFIER_TARGETS = [
  ...MODIFIERS,
  ...ACCESS,
  "weak",
  "unowned",
  "static",
  "class",
  "func",
  "var",
  "let",
  "init",
  "deinit",
  "subscript",
  "struct",
  "enum",
  "protocol",
  "extension",
  "typealias",
  "associatedtype",
  "case",
  "operator",
  "precedencegroup",
  "import",
  "actor",
  "macro",
  "get",
  "set",
  "willSet",
  "didSet",
  "_read",
  "_modify",
  "unsafeAddress",
  "unsafeMutableAddress",
  "mutate",
  "consuming",
  "borrowing",
];

// a keyword before a type
export const TYPE_MODIFIERS = ["some", "any", "each", "isolated", "sending", "__owned", "__shared"];

// a keyword before a type or a declaration word: `borrowing T`, `consuming func`
export const OWNERSHIP = ["borrowing", "consuming"];

// a keyword before an expression
export const PREFIX_KEYWORDS = ["await", "consume", "copy", "discard", "unsafe", "yield"];

export const ACCESSORS = [
  "get",
  "set",
  "willSet",
  "didSet",
  "_read",
  "_modify",
  "mutate",
  "unsafeAddress",
  "unsafeMutableAddress",
];

// what may follow an accessor word and make it one
const ACCESSOR_FOLLOWERS = [...ACCESSORS, "async", "throws", "mutating", "nonmutating"];

// compiler directives
const POUND_KEYWORDS = [
  "#if",
  "#elseif",
  "#else",
  "#endif",
  "#available",
  "#unavailable",
  "#warning",
  "#error",
  "#sourceLocation",
];

// functions of a `#if` condition
const CONDITION_FUNCTIONS = [
  "os",
  "arch",
  "canImport",
  "targetEnvironment",
  "swift",
  "compiler",
  "hasFeature",
  "hasAttribute",
  "_endian",
  "_pointerBitWidth",
  "_runtime",
  "_hasAtomicBitWidth",
];

// availability arguments that are keywords alone: `@available(*, unavailable)`
const AVAILABILITY_WORDS = ["unavailable", "noasync", "deprecated"];

// doc comment callouts: `- Returns:`, `- Note:`. Swift reads them in any case
const CALLOUTS = [
  "Attention",
  "Author",
  "Authors",
  "Bug",
  "Complexity",
  "Copyright",
  "Date",
  "Experiment",
  "Important",
  "Invariant",
  "Localization",
  "Note",
  "Parameters",
  "Postcondition",
  "Precondition",
  "Remark",
  "Remarks",
  "Requires",
  "Returns",
  "SeeAlso",
  "Since",
  "Tag",
  "Throws",
  "ToDo",
  "Version",
  "Warning",
];
const both_cases = (words: string[]) => [
  ...words,
  ...words.map((w) => w[0].toLowerCase() + w.slice(1)),
];

// operator characters: a run of them is one custom operator
const OPERATOR_CHARS = ["=", "-", "+", "!", "*", "%", "<", ">", "&", "|", "^", "~", "?", "/"];

// the most `#` an extended delimiter is read with
const MAX_POUNDS = 8;

// ---------------------------------------------------------------------------
// character classes
// ---------------------------------------------------------------------------

// every code unit past ASCII, lone surrogates included, reads as part of a
// name: Swift names may hold any Unicode letter and emoji
const NON_ASCII = range([[0x80, 0xffff]]);
const WORD = [ALNUM, "_", NON_ASCII];
const WORD_START = [LETTER, "_", NON_ASCII];
const LOWER_START = [LOWER, "_", NON_ASCII];
const SPACE = [" ", "\t", "\f"];
const LINE_END = ["\n", "\r"];
const WS = [...SPACE, ...LINE_END];

// ---------------------------------------------------------------------------
// names: a look-ahead reads the name and what follows it, then one of the
// `as_*` states reads the name again with the type it settled on
// ---------------------------------------------------------------------------

const probe = (fallback_state: string, rules: GrammarRule[]): GrammarState => ({
  mode: "probe",
  fallback: fallback_state,
  rules,
});

// a name, then type arguments right after it: `Array<Int>`, `f<T>`
const name_as = (token: string): GrammarState => ({
  rules: [match(WORD, token), on("<", goto("generic_open")), fallback(leave())],
});

// a lowercase word, plain or contextual keyword: `direct` decides on the
// character right after it, `spaced` on the first one after spaces;
// otherwise the word is a function before `(` and a name
function word_probe(
  prefix: string,
  direct: GrammarRule[] = [],
  spaced: GrammarRule[] = [],
): Record<string, GrammarState> {
  const states: Record<string, GrammarState> = {
    [prefix]: probe("as_identifier", [
      ...direct,
      on(WORD),
      spaced.length ? on(SPACE, goto(`${prefix}_ws`)) : on(SPACE, enter("as_identifier")),
      on("(", enter("as_function")),
      on("<", enter("tc_0")),
      fallback(enter("as_identifier")),
    ]),
  };
  if (spaced.length)
    states[`${prefix}_ws`] = probe("as_identifier", [
      on(SPACE),
      ...spaced,
      fallback(enter("as_identifier")),
    ]);
  return states;
}

// a contextual keyword: `on` with a word boundary, into its look-ahead
const soft = (words: string[], state: string): GrammarRule => ({
  ...on(words, enter(state)),
  boundary: true,
});
const words_then = (words: string[], state: string): GrammarRule => ({
  ...on(words, enter(state)),
  boundary: true,
});

// what a type starts with: `some View`, `any _P`, `sending @escaping () -> T`
const TYPE_STARTS: GrammarRule[] = [
  words_then([...TYPE_MODIFIERS, "inout", "repeat"], "as_keyword"),
  on([UPPER, "_", "(", "[", "@"], enter("as_keyword")),
];

// operators after which a word is a name, not a contextual keyword
const NAME_AFTER = [
  "=",
  ".",
  ",",
  ")",
  "]",
  "}",
  ":",
  ";",
  "?",
  "!",
  "+",
  "-",
  "*",
  "/",
  "%",
  "<",
  ">",
  "&",
  "|",
  "^",
  "~",
];

const soft_probes: Record<string, GrammarState> = {
  ...word_probe("n_low"),
  // `final class`, `override func`, `nonisolated(unsafe) var`
  ...word_probe(
    "kw_mod",
    [on("(", enter("mod_args"))],
    [words_then(MODIFIER_TARGETS, "as_keyword"), on("@", enter("as_keyword"))],
  ),
  // `unowned(unsafe)`, `package(set)`: one word, then `)`
  mod_args: probe("as_function", [
    on(SPACE),
    { ...on(["unsafe", "safe", "set", "nonsending"], enter("mod_args_close")), boundary: true },
    fallback(enter("as_function")),
  ]),
  mod_args_close: probe("as_function", [
    on(SPACE),
    on(")", enter("as_keyword")),
    fallback(enter("as_function")),
  ]),
  // `[weak self]`, `weak var`
  ...word_probe(
    "kw_weak",
    [on("(", enter("mod_args"))],
    [
      words_then(["in", "is", "as"], "as_identifier"),
      on([...WORD_START, "`"], enter("as_keyword")),
    ],
  ),
  // `some View`, `any (P & Q)`, `borrowing [Int]`
  ...word_probe("kw_type", [], TYPE_STARTS),
  ...word_probe("kw_own", [], [...TYPE_STARTS, words_then(MODIFIER_TARGETS, "as_keyword")]),
  // `await f()`, `consume x`: anything that starts an expression
  ...word_probe(
    "kw_prefix",
    [],
    [
      words_then(["in", "is", "as"], "as_identifier"),
      on(["!=", "+ ", "- ", "& ", "! "], enter("as_identifier")),
      on([...NAME_AFTER.filter((c) => !".&!+-".includes(c)), ...LINE_END], enter("as_identifier")),
      fallback(enter("as_keyword")),
    ],
  ),
  // `async throws`, `async ->`, `async let`, `() async)`
  ...word_probe(
    "kw_async",
    [on([")", ",", "{", ...LINE_END], enter("as_keyword"))],
    [
      on("->", enter("as_keyword")),
      on(NAME_AFTER, enter("as_identifier")),
      fallback(enter("as_keyword")),
    ],
  ),
  // `get {`, `{ get set }`, `set(value) {`, `get async throws {`
  ...word_probe(
    "kw_acc",
    [on(["{", "}", ...LINE_END], enter("as_keyword")), on("(", enter("acc_args"))],
    [
      on(["{", "}", ...LINE_END], enter("as_keyword")),
      words_then(ACCESSOR_FOLLOWERS, "as_keyword"),
    ],
  ),
  acc_args: probe("as_function", [
    on(SPACE),
    on(WORD_START, enter("acc_arg")),
    fallback(enter("as_function")),
  ]),
  acc_arg: probe("as_function", [
    on(WORD),
    on(SPACE, enter("acc_arg_end")),
    on(")", enter("acc_close")),
    fallback(enter("as_function")),
  ]),
  acc_arg_end: probe("as_function", [
    on(SPACE),
    on(")", enter("acc_close")),
    fallback(enter("as_function")),
  ]),
  acc_close: probe("as_function", [
    on(SPACE),
    on("{", enter("as_keyword")),
    fallback(enter("as_function")),
  ]),
  kw_label: probe("as_keyword", [
    on("::", enter("as_keyword")),
    on(":", enter("as_identifier")),
    fallback(enter("as_keyword")),
  ]),
  // `actor Name`, `macro name(...)`
  ...word_probe(
    "kw_decl",
    [],
    [
      words_then(["in", "is", "as"], "as_identifier"),
      on([...WORD_START, "`"], enter("as_keyword")),
    ],
  ),
};

// the rules that start a name look-ahead
const names: GrammarRule[] = [
  on("`", enter("bt_name")),
  match(UPPER, TOKENS.class_name, enter("as_class")),
  on(LOWER_START, enter("n_low")),
];

const backtick_states: Record<string, GrammarState> = {
  // `` `a name` ``: a function before `(`
  bt_name: probe("as_bt_identifier", [
    on("`", enter("bt_after")),
    on(LINE_END, enter("as_bt_identifier")),
  ]),
  bt_after: probe("as_bt_identifier", [
    on("(", enter("as_bt_function")),
    fallback(enter("as_bt_identifier")),
  ]),
};
function backtick_as(token: string): Record<string, GrammarState> {
  return {
    [`as_bt_${token}`]: {
      rules: [match("`", token, goto(`bt_body_${token}`)), fallback(leave())],
    },
    [`bt_body_${token}`]: {
      rules: [match("`", token, leave()), on(LINE_END, leave()), fallback({ token })],
    },
  };
}

// ---------------------------------------------------------------------------
// generic arguments: the look-ahead from `<`, one pair of states per depth.
// `<`, `(` and `[` open a level, `>`, `)` and `]` close one; the reader
// counts the same way. A move that reads its character is an `enter`: in a
// look-ahead a `goto` without a token does not read it. The stack it grows
// is dropped when the look-ahead ends
// ---------------------------------------------------------------------------

const GENERIC_DEPTH = 8;

// `accept` is entered on the `>` that closes the outer list, `reject` on
// anything a list cannot hold
function generic_probes(
  prefix: string,
  accept: string,
  reject: string,
): Record<string, GrammarState> {
  const states: Record<string, GrammarState> = {};
  for (let d = 0; d < GENERIC_DEPTH; d++) {
    const close: GrammarRule[] =
      d === 0
        ? [on(">=", enter(reject)), on(">", enter(accept))]
        : [on([">", ")", "]"], enter(`${prefix}${d - 1}`))];
    const open: GrammarRule =
      d + 1 < GENERIC_DEPTH
        ? on(["<", "(", "["], enter(`${prefix}${d + 1}`))
        : on(["<", "(", "["], enter(reject));
    states[`${prefix}${d}`] = probe(reject, [
      on(WS),
      on(["->", "..."]),
      on(["&&", "||", "<=", "==", "!=", "..<", "??"], enter(reject)),
      ...close,
      open,
      on([".", ",", "?", "!", "&", "@", ":", "~", DIGIT]),
      on(WORD_START, enter(`${prefix}w${d}`)),
      fallback(enter(reject)),
    ]);
    // in a name
    states[`${prefix}w${d}`] = probe(reject, [on(WORD), fallback(goto(`${prefix}${d}`))]);
  }
  return states;
}

// ---------------------------------------------------------------------------
// regex literals: the look-ahead from a bare `/`, as the compiler's lexer
// reads one. `g` states are outside a character class, `k` states inside
// one; the number is the depth of open groups, `over` past the last
// counted one. Only the first unescaped `/` can close it
// ---------------------------------------------------------------------------

const REGEX_DEPTH = 4;
const REGEX_ESCAPES = ["\\\\", "\\/", "\\(", "\\)", "\\[", "\\]", "\\ ", "\\\t"];

function regex_probes(): Record<string, GrammarState> {
  const states: Record<string, GrammarState> = {};
  const levels = [...Array.from({ length: REGEX_DEPTH }, (_, d) => String(d)), "over"];
  levels.forEach((level, d) => {
    const shared: GrammarRule[] = [
      on(REGEX_ESCAPES),
      on([" /", "\t/", "//", "/*"], enter("rx_none")),
      on("/", enter("rx_bare")),
      on(LINE_END, enter("rx_none")),
    ];
    const deeper = level === "over" || d + 1 === REGEX_DEPTH ? "over" : String(d + 1);
    const shallower = level === "over" ? "over" : d === 0 ? null : String(d - 1);
    states[`rxp_g${level}`] = probe("rx_none", [
      ...shared,
      on("(", enter(`rxp_g${deeper}`)),
      on(")", enter(shallower === null ? "rx_none" : `rxp_g${shallower}`)),
      on("[", enter(`rxp_k${level}`)),
    ]);
    states[`rxp_k${level}`] = probe("rx_none", [...shared, on("]", enter(`rxp_g${level}`))]);
  });
  return states;
}

// ---------------------------------------------------------------------------
// gaps: after a space, a line break, the start of the file or one of
// `( [ { , ; :`, where a `/` may start a regex. A gap after `(` or `,` also
// reads an argument label (`for:`), one after `{` a closure's parameters
// ---------------------------------------------------------------------------

// comments: `/**/` is an empty block comment, not a doc comment. A gap
// turns into the comment (`goto`), code pushes it
function comment_rules(move: (state: string) => Partial<GrammarRule>): GrammarRule[] {
  return [
    match("/**/", TOKENS.comment),
    match("/**", TOKENS.comment, move("bdoc_start")),
    match("///", TOKENS.comment, move("doc_start")),
    match("//", TOKENS.comment, move("line_comment")),
    match("/*", TOKENS.comment, move("block_comment")),
  ];
}

function gap_rules(line: boolean): GrammarRule[] {
  return [
    on(line ? SPACE : WS),
    ...comment_rules(goto),
    on(["/ ", "/\t", "/\n", "/\r", "/="], leave()),
    on("/", enter("rxp_g0")),
  ];
}

// reserved words that may be an argument label: `} catch: {`, `f(for: x)`
const LABEL_WORDS = RESERVED.filter((w) => !["default", "self", "Self", "Any"].includes(w));

// words that start a statement: a closure's parameters hold none of them
const STATEMENT_WORDS = [
  ...RESERVED.filter(
    (w) => !["inout", "throws", "rethrows", "self", "Self", "Any", "as", "in"].includes(w),
  ),
  "func",
  "let",
  "var",
  "class",
  "struct",
  "enum",
  "protocol",
  "extension",
  "import",
  "init",
  "subscript",
  "true",
  "false",
  "nil",
];

// closure parameters: a capture list, names, types, effects and `->`, to
// `in` on the same line
const closure_probes: Record<string, GrammarState> = {
  cl_p: probe("cl_sig", [
    on(SPACE),
    on(["in:", "in :"], goto("gap_leave")),
    { ...on("in", enter("cl_sig")), boundary: true },
    { ...on(STATEMENT_WORDS, goto("gap_leave")), boundary: true },
    on(WORD_START, enter("cl_w")),
    on(["->", "...", ",", "(", ")", ":", ".", "?", "!", "<", ">", "[", "]", "&", "@", "="]),
    fallback(goto("gap_leave")),
  ]),
  cl_w: probe("cl_sig", [on(WORD), fallback(goto("cl_p"))]),
};

// argument labels: `name:` right after `(` or `,`, or `label name:` in a
// parameter list, keywords included
const label_probes: Record<string, GrammarState> = {
  lbl_p: probe("as_identifier", [
    on(WORD),
    on("::", goto("gap_leave")),
    on(":", enter("as_label_name")),
    on(SPACE, enter("lbl_ws")),
    fallback(goto("gap_leave")),
  ]),
  lbl_ws: probe("as_identifier", [
    on(SPACE),
    on(LOWER_START, enter("lbl_second")),
    fallback(goto("gap_leave")),
  ]),
  lbl_second: probe("as_identifier", [
    on(WORD),
    on(SPACE, enter("lbl_end")),
    on("::", goto("gap_leave")),
    on(":", enter("as_label_name")),
    fallback(goto("gap_leave")),
  ]),
  lbl_end: probe("as_identifier", [
    on(SPACE),
    on("::", goto("gap_leave")),
    on(":", enter("as_label_name")),
    fallback(goto("gap_leave")),
  ]),
};

const gap_states: Record<string, GrammarState> = {
  gap: { rules: [...gap_rules(false), fallback(leave())] },
  gap_s: { rules: [...gap_rules(true), fallback(leave())] },
  arg_gap: {
    rules: [
      ...gap_rules(false),
      { ...on(["let", "var", "inout"], leave()), boundary: true },
      on(LOWER_START, enter("lbl_p")),
      fallback(leave()),
    ],
  },
  brace_gap: {
    rules: [
      ...gap_rules(false),
      { ...on(STATEMENT_WORDS, leave()), boundary: true },
      on(["[", "(", ...WORD_START], enter("cl_p")),
      fallback(leave()),
    ],
  },
  shebang: {
    rules: [on(LINE_END, goto("main")), fallback({ token: TOKENS.comment })],
  },
  gap_leave: { rules: [fallback(leave())] },
  ...closure_probes,
  ...label_probes,
  as_label_name: { rules: [match(WORD, TOKENS.identifier), fallback(leave())] },
};

// ---------------------------------------------------------------------------
// strings: `n` is the number of `#` around it. Only `\` with as many `#`
// starts an escape or an interpolation, only the quote with as many `#`
// closes it
// ---------------------------------------------------------------------------

function string_states(): Record<string, GrammarState> {
  const states: Record<string, GrammarState> = {};
  for (let n = 0; n <= MAX_POUNDS; n++) {
    const pounds = "#".repeat(n);
    const escapes = (interp: string): GrammarRule[] => [
      match(`\\${pounds}(`, TOKENS.punctuation, enter(interp)),
      match(`\\${pounds}u{`, TOKENS.string_escape, enter("unicode_escape")),
      match(`\\${pounds}`, TOKENS.string_escape, enter("escape")),
    ];
    states[`str_${n}`] = {
      rules: [
        ...escapes("interp_s"),
        match(`"${pounds}`, TOKENS.string, leave()),
        on(LINE_END, leave()),
        fallback({ token: TOKENS.string }),
      ],
    };
    states[`mstr_${n}`] = {
      rules: [
        ...escapes("interp_m"),
        match(`"""${pounds}`, TOKENS.string, leave()),
        fallback({ token: TOKENS.string }),
      ],
    };
  }
  return states;
}

// the openers, longest first: `##"` before `#"` before `"`. After `#""` a
// look-ahead decides: `#"""` starts a multi-line string unless a `"#`
// closes it on the same line (`#"""#` is a one-line string holding `"`)
function string_openers(): GrammarRule[] {
  const rules: GrammarRule[] = [];
  for (let n = MAX_POUNDS; n >= 1; n--) {
    const pounds = "#".repeat(n);
    rules.push(on(`${pounds}""`, enter(`raw_quotes_${n}`)));
    rules.push(match(`${pounds}"`, TOKENS.string, enter(`str_${n}`)));
  }
  rules.push(match('"""', TOKENS.string, enter("mstr_0")));
  rules.push(match('"', TOKENS.string, enter("str_0")));
  return rules;
}

function raw_quote_states(): Record<string, GrammarState> {
  const states: Record<string, GrammarState> = {};
  for (let n = 1; n <= MAX_POUNDS; n++) {
    const pounds = "#".repeat(n);
    states[`raw_quotes_${n}`] = probe(`as_str_${n}`, [
      on(`"${pounds}`, enter(`as_str_${n}`)),
      on('"', enter(`raw_line_${n}`)),
      fallback(enter(`as_str_${n}`)),
    ]);
    states[`raw_line_${n}`] = probe(`as_mstr_${n}`, [
      on(`"${pounds}`, enter(`as_str_${n}`)),
      on(LINE_END, enter(`as_mstr_${n}`)),
    ]);
    states[`as_str_${n}`] = {
      rules: [match(`${pounds}"`, TOKENS.string, goto(`str_${n}`)), fallback(leave())],
    };
    states[`as_mstr_${n}`] = {
      rules: [match(`${pounds}"""`, TOKENS.string, goto(`mstr_${n}`)), fallback(leave())],
    };
  }
  return states;
}

// `#/.../#`: one line, or many when only spaces follow the opener on its line
function regex_states(): Record<string, GrammarState> {
  const states: Record<string, GrammarState> = {};
  for (let n = 1; n <= MAX_POUNDS; n++) {
    const close = match(`/${"#".repeat(n)}`, TOKENS.regex, leave());
    const escape = match("\\", TOKENS.regex, enter("regex_escape"));
    states[`xrx_start_${n}`] = {
      rules: [
        match(SPACE, TOKENS.regex),
        match(LINE_END, TOKENS.regex, goto(`xrx_lines_${n}`)),
        fallback(goto(`xrx_${n}`)),
      ],
    };
    states[`xrx_${n}`] = {
      rules: [escape, close, on(LINE_END, leave()), fallback({ token: TOKENS.regex })],
    };
    states[`xrx_lines_${n}`] = {
      rules: [escape, close, fallback({ token: TOKENS.regex })],
    };
  }
  return states;
}

function regex_openers(): GrammarRule[] {
  const rules: GrammarRule[] = [];
  for (let n = MAX_POUNDS; n >= 1; n--) {
    rules.push(match(`${"#".repeat(n)}/`, TOKENS.regex, enter(`xrx_start_${n}`)));
  }
  return rules;
}

// ---------------------------------------------------------------------------
// code. Braces and brackets do not nest; only an interpolation follows its
// parentheses, to find the `)` that closes it. A context says how `(` and
// `)` read and whether a line break ends it:
//   main        the file
//   interp_m    `\(` in a multi-line string
//   iparen_m    `(` inside it
//   interp_s    `\(` in a one-line string: a line break ends it
//   iparen_s    `(` inside it
// ---------------------------------------------------------------------------

interface Context {
  parens: GrammarRule[];
  line: boolean;
}

const CONTEXTS: Record<string, Context> = {
  main: {
    parens: [match("(", TOKENS.punctuation, enter("arg_gap")), match(")", TOKENS.punctuation)],
    line: false,
  },
  interp_m: {
    parens: [
      match("(", TOKENS.punctuation, enter("iparen_m")),
      match(")", TOKENS.punctuation, leave()),
    ],
    line: false,
  },
  iparen_m: {
    parens: [
      match("(", TOKENS.punctuation, enter("iparen_m")),
      match(")", TOKENS.punctuation, leave()),
    ],
    line: false,
  },
  interp_s: {
    parens: [
      match("(", TOKENS.punctuation, enter("iparen_s")),
      match(")", TOKENS.punctuation, leave()),
    ],
    line: true,
  },
  iparen_s: {
    parens: [
      match("(", TOKENS.punctuation, enter("iparen_s")),
      match(")", TOKENS.punctuation, leave()),
    ],
    line: true,
  },
};

const DOLLAR_DIGITS = [..."0123456789"].map((c) => `$${c}`);

const POUND_MACRO_STARTS = [..."abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_"].map(
  (c) => `#${c}`,
);

function code(ctx: Context): GrammarRule[] {
  const gap = ctx.line ? "gap_s" : "gap";
  const arg = ctx.line ? "gap_s" : "arg_gap";
  const brace = ctx.line ? "gap_s" : "brace_gap";
  return [
    ...(ctx.line ? [on(LINE_END, leave())] : []),
    on(ctx.line ? SPACE : WS, enter(gap)),

    ...comment_rules(enter),

    // literals
    ...string_openers(),
    ...regex_openers(),
    match(["0x"], TOKENS.number, enter("hex")),
    match(["0o"], TOKENS.number, enter("octal")),
    match(["0b"], TOKENS.number, enter("binary")),
    match(DIGIT, TOKENS.number, enter("decimal")),

    // `#if`, `#available(...)`, `#stringify(...)`
    keyword(["#if", "#elseif"], enter("condition")),
    keyword(["#available", "#unavailable"], enter("availability")),
    keyword(POUND_KEYWORDS),
    match(POUND_MACRO_STARTS, TOKENS.function, enter("macro_name")),
    match("#", TOKENS.punctuation),

    match("@", TOKENS.decorator, enter("attribute")),
    match(DOLLAR_DIGITS, TOKENS.variable, enter("dollar")),
    match("$", TOKENS.identifier, enter("dollar_name")),
    match("\\", TOKENS.operator),

    // brackets
    ...ctx.parens,
    match("{", TOKENS.punctuation, enter(brace)),
    match("[", TOKENS.punctuation, enter(gap)),
    match(["}", "]"], TOKENS.punctuation),
    match(",", TOKENS.punctuation, enter(arg)),
    match([";", ":"], TOKENS.punctuation, enter(gap)),

    match(["...", "..<"], TOKENS.operator),
    match("->", TOKENS.operator),
    match(".", TOKENS.punctuation, enter("after_dot")),
    match(OPERATOR_CHARS, TOKENS.operator),

    // keywords that read what follows them
    keyword(["func"], enter("after_func")),
    keyword(["let", "var"], enter("after_binding")),
    keyword(["class"], enter("after_class")),
    keyword(
      ["struct", "enum", "protocol", "extension", "typealias", "associatedtype"],
      enter("after_type"),
    ),
    keyword(["import"], enter("after_import")),
    keyword(["precedencegroup"], enter("after_group")),
    keyword(["case"], enter("after_case")),
    keyword(["init", "subscript"], enter("after_init")),
    keyword(ACCESS, enter("access")),
    soft(LABEL_WORDS, "kw_label"),
    keyword(RESERVED),
    keyword(["true", "false"], {}, TOKENS.boolean),
    keyword(["nil"], {}, TOKENS.null),

    // contextual keywords
    soft(MODIFIERS, "kw_mod"),
    soft(["weak", "unowned"], "kw_weak"),
    soft(TYPE_MODIFIERS, "kw_type"),
    soft(OWNERSHIP, "kw_own"),
    soft(PREFIX_KEYWORDS, "kw_prefix"),
    soft(["async", "reasync"], "kw_async"),
    soft(ACCESSORS, "kw_acc"),
    soft(["actor", "macro"], "kw_decl"),

    ...names,
  ];
}

// doc comments: `- Parameter name:`, `- Returns:` and `- name:` items. A
// block doc comment nests other block comments
function doc_states(prefix: string, line: boolean): Record<string, GrammarState> {
  const body = `${prefix}_body`;
  const ends: GrammarRule[] = line
    ? [on(LINE_END, leave())]
    : [
        match("*/", TOKENS.comment, leave()),
        match("/*", TOKENS.comment, enter("block_comment")),
        match(LINE_END, TOKENS.comment, goto(`${prefix}_start`)),
      ];
  return {
    [`${prefix}_start`]: {
      rules: [
        ...ends,
        match(line ? SPACE : [...SPACE, "*"], TOKENS.comment),
        match(line ? ["- ", "+ ", "* "] : ["- ", "+ "], TOKENS.comment, goto(`${prefix}_item`)),
        fallback(goto(body)),
      ],
    },
    [`${prefix}_item`]: {
      rules: [
        ...ends,
        match(SPACE, TOKENS.comment),
        keyword(both_cases(["Parameter"]), goto(`${prefix}_param`)),
        keyword(both_cases(CALLOUTS), goto(body)),
        on(LOWER_START, enter(`${prefix}_name`)),
        fallback(goto(body)),
      ],
    },
    // `- name:` under `- Parameters:`
    [`${prefix}_name`]: probe(body, [
      on(WORD),
      on(":", goto(`${prefix}_as_param`)),
      fallback(goto(body)),
    ]),
    [`${prefix}_as_param`]: {
      rules: [match(WORD, TOKENS.parameter), fallback(goto(body))],
    },
    [`${prefix}_param`]: {
      rules: [
        ...ends,
        match(SPACE, TOKENS.comment),
        match(WORD, TOKENS.parameter, goto(`${prefix}_as_param`)),
        fallback(goto(body)),
      ],
    },
    [body]: {
      rules: [...ends, fallback({ token: TOKENS.comment })],
    },
  };
}

const number_states: Record<string, GrammarState> = {
  decimal: {
    rules: [
      match(["_", DIGIT], TOKENS.number),
      on(".", enter("dot_probe")),
      match(["e", "E"], TOKENS.number, goto("exponent")),
      fallback(leave()),
    ],
  },
  // `1.5` goes on with the fraction, `1.description` and `1..<2` end the
  // number at the `.`
  dot_probe: probe("number_dot_end", [
    on(DIGIT, goto("number_dot")),
    fallback(goto("number_done")),
  ]),
  number_dot: {
    rules: [match(".", TOKENS.number, goto("fraction")), fallback(leave())],
  },
  number_done: { rules: [fallback(leave())] },
  // a `.` that ends the input
  number_dot_end: { rules: [match(".", TOKENS.punctuation, leave()), fallback(leave())] },
  fraction: {
    rules: [
      match(["_", DIGIT], TOKENS.number),
      match(["e", "E"], TOKENS.number, goto("exponent")),
      fallback(leave()),
    ],
  },
  exponent: {
    rules: [match(["+", "-", DIGIT], TOKENS.number, goto("exponent_digits")), fallback(leave())],
  },
  exponent_digits: {
    rules: [match(["_", DIGIT], TOKENS.number), fallback(leave())],
  },
  // `0x1.8p3`: a `.` with hex digits and a `p` exponent after it; else
  // `0xFF.description` ends at the `.`
  hex: {
    rules: [
      match(["_", HEX], TOKENS.number),
      on(".", enter("hex_dot_probe")),
      match(["p", "P"], TOKENS.number, goto("exponent")),
      fallback(leave()),
    ],
  },
  hex_dot_probe: probe("number_dot_end", [
    on(["_", HEX]),
    on(["p", "P"], goto("hex_dot")),
    fallback(goto("number_done")),
  ]),
  hex_dot: {
    rules: [match(".", TOKENS.number, goto("hex_fraction")), fallback(leave())],
  },
  hex_fraction: {
    rules: [
      match(["_", HEX], TOKENS.number),
      match(["p", "P"], TOKENS.number, goto("exponent")),
      fallback(leave()),
    ],
  },
  octal: {
    rules: [match(["_", range([[0x30, 0x37]])], TOKENS.number), fallback(leave())],
  },
  binary: {
    rules: [match(["_", "0", "1"], TOKENS.number), fallback(leave())],
  },
};

const code_states: Record<string, GrammarState> = {};
for (const [name, ctx] of Object.entries(CONTEXTS)) code_states[name] = { rules: code(ctx) };

export default define_grammar({
  name: "swift",
  states: {
    // the first state: a `#!` line, then the file
    start: {
      rules: [match("#!", TOKENS.comment, goto("shebang")), fallback(goto("main"))],
    },
    ...gap_states,
    ...code_states,

    // after `.`: a member name, never a keyword but `init` and `self`; a
    // digit is a tuple index
    after_dot: {
      rules: [
        keyword(["init", "self", "Self", "Type", "Protocol"], leave()),
        match(DIGIT, TOKENS.number),
        ...names,
        fallback(leave()),
      ],
    },

    // after `func`: the name being declared, an operator's included
    after_func: {
      rules: [
        on(SPACE),
        on("`", goto("as_bt_function")),
        match(WORD_START, TOKENS.function, goto("as_function")),
        match([...OPERATOR_CHARS, "."], TOKENS.operator, goto("func_operator")),
        fallback(leave()),
      ],
    },
    func_operator: {
      rules: [
        match([...OPERATOR_CHARS, "."], TOKENS.operator),
        on("<", goto("generic_open")),
        fallback(leave()),
      ],
    },

    // after `let` or `var`: the names being bound, never keywords
    after_binding: {
      rules: [
        on(SPACE),
        keyword(["self"], leave()),
        on("`", goto("as_bt_identifier")),
        match(UPPER, TOKENS.class_name, goto("as_class")),
        match(LOWER_START, TOKENS.identifier, goto("as_identifier")),
        fallback(leave()),
      ],
    },

    // `class Name`, or `class` as a modifier: `class func`, `class var`
    after_class: {
      rules: [
        on(SPACE),
        { ...on(MODIFIER_TARGETS, leave()), boundary: true },
        match(WORD_START, TOKENS.class_name, goto("as_class")),
        fallback(leave()),
      ],
    },
    after_type: {
      rules: [
        on(SPACE),
        on("`", goto("as_bt_identifier")),
        match(WORD_START, TOKENS.class_name, goto("as_class")),
        fallback(leave()),
      ],
    },

    // `import Foundation`, `import struct Module.Name`
    after_import: {
      rules: [
        on(SPACE),
        keyword(["struct", "class", "enum", "protocol", "func", "var", "let", "typealias"]),
        match(WORD_START, TOKENS.namespace, goto("as_namespace")),
        fallback(leave()),
      ],
    },
    as_namespace: {
      rules: [match([...WORD, "."], TOKENS.namespace), fallback(leave())],
    },

    // `precedencegroup Name { associativity: left higherThan: B }`
    after_group: {
      rules: [
        on(SPACE),
        match(WORD_START, TOKENS.class_name, enter("as_class")),
        match("{", TOKENS.punctuation, goto("group_body")),
        fallback(leave()),
      ],
    },
    group_body: {
      rules: [
        on(WS),
        match("//", TOKENS.comment, enter("line_comment")),
        match("/*", TOKENS.comment, enter("block_comment")),
        keyword([
          "associativity",
          "higherThan",
          "lowerThan",
          "assignment",
          "left",
          "right",
          "none",
        ]),
        keyword(["true", "false"], {}, TOKENS.boolean),
        match([":", ","], TOKENS.punctuation),
        match(WORD_START, TOKENS.class_name, enter("as_class")),
        match("}", TOKENS.punctuation, leave()),
        fallback(leave()),
      ],
    },

    // `case name`: an enum case, never a keyword
    after_case: {
      rules: [
        on(SPACE),
        { ...on([...RESERVED, "let", "var", "true", "false", "nil"], leave()), boundary: true },
        on(LOWER_START, enter("n_low")),
        fallback(leave()),
      ],
    },

    // `init?`, `init<T>(...)`
    after_init: {
      rules: [on("<", goto("generic_open")), fallback(leave())],
    },

    // `private(set)`
    access: {
      rules: [match("(", TOKENS.punctuation, goto("access_args")), fallback(leave())],
    },
    access_args: {
      rules: [
        on(SPACE),
        keyword(["set"]),
        match(")", TOKENS.punctuation, leave()),
        fallback(leave()),
      ],
    },

    // `#if os(iOS) && DEBUG`: to the line end
    condition: {
      rules: [
        on(LINE_END, leave()),
        on(SPACE),
        match("//", TOKENS.comment, enter("line_comment")),
        match("/*", TOKENS.comment, enter("block_comment")),
        match(["&&", "||", "!", ">=", "<", "==", "!=", ">", "<="], TOKENS.operator),
        match(["(", ")", ",", "."], TOKENS.punctuation),
        match(DIGIT, TOKENS.number, enter("decimal")),
        keyword(["true", "false"], {}, TOKENS.boolean),
        keyword(CONDITION_FUNCTIONS, {}, TOKENS.function),
        match([...WORD_START, "$"], TOKENS.constant, enter("as_constant")),
        fallback(leave()),
      ],
    },

    // `#available(iOS 17, *)`, `@available(macOS, deprecated: 13)`
    availability: {
      rules: [match("(", TOKENS.punctuation, goto("availability_args")), fallback(leave())],
    },
    availability_args: {
      rules: [
        on(WS),
        keyword(AVAILABILITY_WORDS),
        { ...on(STATEMENT_WORDS, leave()), boundary: true },
        on(WORD_START, enter("avail_word")),
        match("*", TOKENS.operator),
        match(DIGIT, TOKENS.number),
        match([",", ":", "."], TOKENS.punctuation),
        ...string_openers(),
        match(")", TOKENS.punctuation, leave()),
        fallback(leave()),
      ],
    },

    // a platform before its version, a label: `iOS 17`, `message:`
    avail_word: probe("as_identifier", [
      on(WORD),
      on(SPACE, enter("avail_word_ws")),
      on(":", enter("as_keyword")),
      fallback(enter("as_identifier")),
    ]),
    avail_word_ws: probe("as_identifier", [
      on(SPACE),
      on(DIGIT, enter("as_keyword")),
      fallback(enter("as_identifier")),
    ]),

    // `#selector`, `#Preview`
    macro_name: { rules: [match(WORD, TOKENS.function), fallback(leave())] },

    // `@MainActor`, `@available(...)`, `@Module.Wrapper`
    attribute: {
      rules: [
        keyword(["available", "backDeployed"], goto("availability"), TOKENS.decorator),
        match([...WORD, "."], TOKENS.decorator),
        fallback(leave()),
      ],
    },

    // `$0`, `$name`
    dollar: { rules: [match(WORD, TOKENS.variable), fallback(leave())] },
    dollar_name: { rules: [match(WORD, TOKENS.identifier), fallback(leave())] },

    // a closure's parameters, accepted by `cl_p`
    cl_sig: {
      rules: [
        on(WS),
        keyword(["in"], leave()),
        keyword([
          "weak",
          "unowned",
          "self",
          "Self",
          "Any",
          "async",
          "throws",
          "rethrows",
          "inout",
          "some",
          "any",
          "sending",
          "borrowing",
          "consuming",
        ]),
        match("@", TOKENS.decorator, enter("attribute")),
        match(".", TOKENS.punctuation, enter("after_dot")),
        match(UPPER, TOKENS.class_name, enter("as_class")),
        match(LOWER_START, TOKENS.parameter, enter("as_parameter")),
        match(["->", "...", "?", "!", "=", "&"], TOKENS.operator),
        match(["(", ")", "[", "]", ",", ":", "<", ">"], TOKENS.punctuation),
        fallback(leave()),
      ],
    },

    ...soft_probes,
    ...backtick_states,
    ...backtick_as(TOKENS.identifier),
    ...backtick_as(TOKENS.function),

    // `<`: generic arguments or an operator
    generic_open: {
      rules: [on("<", enter("ga_0")), fallback(leave())],
    },
    ...generic_probes("ga_", "generic_args_open", "lt_operator"),
    ...generic_probes("tc_", "tc_close", "as_identifier"),
    // after the `>` of `name<...>`: a call when `(` follows
    tc_close: probe("as_identifier", [
      on("(", enter("as_function")),
      fallback(enter("as_identifier")),
    ]),
    lt_operator: {
      rules: [match("<", TOKENS.operator, leave()), fallback(leave())],
    },
    generic_args_open: {
      rules: [match("<", TOKENS.punctuation, goto("generic_args")), fallback(leave())],
    },
    generic_args: {
      rules: [
        on(WS),
        match(["->", "...", "?", "!", "&", "~"], TOKENS.operator),
        match([">", ")", "]"], TOKENS.punctuation, leave()),
        match(["<", "(", "["], TOKENS.punctuation, enter("generic_args")),
        match(".", TOKENS.punctuation, enter("after_dot")),
        match([",", ":"], TOKENS.punctuation),
        match("@", TOKENS.decorator, enter("attribute")),
        keyword([
          "some",
          "any",
          "each",
          "repeat",
          "inout",
          "throws",
          "async",
          "sending",
          "Any",
          "Self",
        ]),
        match(DIGIT, TOKENS.number),
        match(UPPER, TOKENS.class_name, enter("as_class")),
        match(LOWER_START, TOKENS.identifier, enter("as_identifier")),
        fallback(leave()),
      ],
    },

    as_identifier: name_as(TOKENS.identifier),
    as_function: name_as(TOKENS.function),
    as_class: name_as(TOKENS.class_name),
    as_constant: { rules: [match(WORD, TOKENS.constant), fallback(leave())] },
    as_keyword: { rules: [match(WORD, TOKENS.keyword), fallback(leave())] },
    as_parameter: { rules: [match(WORD, TOKENS.parameter), fallback(leave())] },

    // comments
    line_comment: {
      rules: [on(LINE_END, leave()), fallback({ token: TOKENS.comment })],
    },
    block_comment: {
      rules: [
        match("/*", TOKENS.comment, enter("block_comment")),
        match("*/", TOKENS.comment, leave()),
        fallback({ token: TOKENS.comment }),
      ],
    },
    ...doc_states("doc", true),
    ...doc_states("bdoc", false),

    // strings
    ...string_states(),
    ...raw_quote_states(),
    escape: {
      rules: [on(LINE_END, leave()), fallback({ token: TOKENS.string_escape, exit: true })],
    },
    unicode_escape: {
      rules: [
        match(HEX, TOKENS.string_escape),
        match("}", TOKENS.string_escape, leave()),
        fallback(leave()),
      ],
    },

    // regex literals
    ...regex_probes(),
    rx_none: { rules: [match("/", TOKENS.operator, leave()), fallback(leave())] },
    rx_bare: { rules: [match("/", TOKENS.regex, goto("rx_body")), fallback(leave())] },
    rx_body: {
      rules: [
        match("\\", TOKENS.regex, enter("regex_escape")),
        match("/", TOKENS.regex, leave()),
        on(LINE_END, leave()),
        fallback({ token: TOKENS.regex }),
      ],
    },
    regex_escape: {
      rules: [on(LINE_END, leave()), fallback({ token: TOKENS.regex, exit: true })],
    },
    ...regex_states(),

    ...number_states,
  },
});
