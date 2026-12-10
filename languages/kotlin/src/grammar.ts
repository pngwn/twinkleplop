// Kotlin grammar for twinkleplop syntax highlighting.
//
// Scope:
//   - Kotlin 2.x source and scripts (`.kt`, `.kts`): hard keywords
//     everywhere, soft and modifier keywords only where they act as one
//     (see below), annotations with use-site targets (`@file:`, `@get:`,
//     `@field:[A B]`), labels (`loop@`, `return@forEach`, `this@Outer`),
//     `::` references, lambdas with their parameters, backtick names.
//   - Literals: strings with escapes (`\n`, `\$`, `A`) and templates
//     (`$name`, `${expr}` with any code inside, nested strings included),
//     raw strings (`"""`) with templates, multi-dollar strings (`$$"..."`,
//     `$$$"""..."""`) where only that many dollars start a template, chars,
//     numbers (`1_000L`, `0xFF`, `0b1010`, `1.5e-3f`, `1u`, `1UL`).
//   - Comments: line, block (nested, `/* /* */ */`), KDoc `/** */` with its
//     block tags (`@param name`, `@property name`, `@throws Type`, ...),
//     and a `#!` line.
//   - Names by shape: a name followed by `(` or `{` (a trailing lambda) is a
//     function, a capitalized name a class name, an all-caps name (two
//     letters or more) a constant. `it` is a builtin. Lambda parameters
//     before `->` are parameters.
//
// Soft keywords read as keywords only where they act as one, names
// everywhere else:
//   - modifiers (`data`, `sealed`, `open`, `inline`, `value`, `companion`,
//     `private`, `override`, ...) when another modifier or `class`, `fun`,
//     `val`, `var`, `object`, `interface`, `typealias`, `constructor`,
//     `get` or `set` follows on the same line;
//   - `by`, `where`, `import`, `out`, `vararg`, `noinline`, `crossinline`,
//     `reified` when a name follows on the same line; `suspend` when a name
//     or `(` follows;
//   - `catch` and `constructor` before `(`, `init` and `finally` before `{`;
//   - `get` and `set` as property accessors (`get() =`, `set(v) {`) or after
//     a modifier (`private set`), and `field` inside an accessor;
//   - after `.` or `fun` a word is always a name.
//
// How `<` is read: a look-ahead from the `<` reads what a type argument
// list may hold (names, `.`, `,`, `?`, `*`, `&`, `:`, `@`, `->`, `(`, `)`
// and nested `<`, eight brackets deep at most) to a `>`. If it gets there,
// the brackets are punctuation; otherwise `<` is the less-than operator.
// The reader of a list it accepted reads the same characters and counts
// `<`/`(` and `>`/`)` the same way, so both agree on where the list ends.
// A name before such a list followed by `(` or `{` is a function
// (`listOf<Int>()`).
//
// Known limitations:
//   - `a < b, c > d` in call arguments reads as a type argument list.
//   - Type argument lists nested more than eight brackets deep, or holding a
//     comment, read as operators.
//   - A modifier at the end of a line (`private\nfun f()`) reads as a name.
//   - `field` is a keyword only in the accessor's own line (`get() =`) or
//     its braces; an accessor whose `=` expression goes on past the line end
//     reads the rest as ordinary code.
//   - More than five dollars before a string (`$$$$$$"`) are not read as a
//     multi-dollar prefix.
//   - `by` before an infix call on a name (`name by project.name`) reads as
//     a keyword; `finally {` and `catch(` after `}` read as keywords even
//     when they are a call.
//   - An annotation with arguments inside a type argument list
//     (`List<@A(X::class) Int>`) reads the `<` as an operator.
//   - Nesting past 256 levels (braces, templates, comments) colors what
//     follows wrongly.
//   - Names by shape: `UUID.randomUUID()` reads `UUID` as a constant, a
//     capitalized function (`Greeting()`) as a class name.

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

export const HARD_KEYWORDS = [
  "as?",
  "as",
  "class",
  "do",
  "else",
  "for",
  "if",
  "in",
  "interface",
  "is",
  "object",
  "package",
  "throw",
  "try",
  "typealias",
  "typeof",
  "val",
  "var",
  "while",
];

// hard keywords a label may follow: `return@forEach`, `this@Outer`
export const JUMP_KEYWORDS = ["return", "break", "continue", "this", "super"];

// a keyword when another modifier or a declaration word follows it
export const MODIFIERS = [
  "abstract",
  "actual",
  "annotation",
  "companion",
  "const",
  "data",
  "enum",
  "expect",
  "external",
  "final",
  "infix",
  "inline",
  "inner",
  "internal",
  "lateinit",
  "open",
  "operator",
  "override",
  "private",
  "protected",
  "public",
  "sealed",
  "tailrec",
  "value",
];

// what a modifier may stand before
const MODIFIER_TARGETS = [
  ...MODIFIERS,
  "class",
  "interface",
  "object",
  "fun",
  "val",
  "var",
  "typealias",
  "constructor",
  "get",
  "set",
  "suspend",
  "vararg",
  "noinline",
  "crossinline",
];

// a keyword when a name follows it on the same line
export const NAME_KEYWORDS = [
  "where",
  "import",
  "out",
  "vararg",
  "noinline",
  "crossinline",
  "reified",
];

const OPERATORS = [
  "===",
  "!==",
  "..<",
  "?:",
  "!!",
  "->",
  "..",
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
  "%=",
  "++",
  "--",
  "+",
  "-",
  "*",
  "/",
  "%",
  "!",
  "=",
  ">",
  "?",
  "&",
];

const PUNCTUATION = ["[", "]", ",", ";"];

const DOT_FLOAT_STARTS = [".0", ".1", ".2", ".3", ".4", ".5", ".6", ".7", ".8", ".9"];

// ---------------------------------------------------------------------------
// character classes
// ---------------------------------------------------------------------------

// every code unit past ASCII, lone surrogates included, reads as part of a
// name: Kotlin names may hold any Unicode letter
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

const name_as = (token: string): GrammarState => ({
  rules: [match(WORD, token), fallback(leave())],
});

const probe = (fallback_state: string, rules: GrammarRule[]): GrammarState => ({
  mode: "probe",
  fallback: fallback_state,
  rules,
});

// a lowercase word, plain or soft keyword: `direct` decides on the
// character right after it, `spaced` on the first one after spaces;
// otherwise the word is a function before `(` or `{`, a label before `@`,
// and a name
function word_probe(
  prefix: string,
  direct: GrammarRule[] = [],
  spaced: GrammarRule[] = [],
): Record<string, GrammarState> {
  return {
    [prefix]: probe("as_identifier", [
      ...direct,
      on(WORD),
      on(SPACE, goto(`${prefix}_ws`)),
      on(["(", "{"], enter("as_function")),
      on("@", enter("as_label")),
      on("<", enter("tc_0")),
      fallback(enter("as_identifier")),
    ]),
    [`${prefix}_ws`]: probe("as_identifier", [
      ...spaced,
      on(SPACE),
      on("{", enter("as_function")),
      fallback(enter("as_identifier")),
    ]),
  };
}

const name_probes: Record<string, GrammarState> = {
  ...word_probe("n_low"),
  // one capital letter so far
  n_up: probe("as_class", [
    on(UPPER, goto("n_caps")),
    on([DIGIT, "_"]),
    on("@", enter("as_label")),
    fallback(enter("as_class")),
  ]),
  // capitals, digits and `_` only, two capitals or more
  n_caps: probe("as_constant", [
    on([UPPER, DIGIT, "_"]),
    on([LOWER, NON_ASCII, "("], enter("as_class")),
    on("@", enter("as_label")),
    fallback(enter("as_constant")),
  ]),
  // `` `a name` ``: a function before `(` or `{`
  bt_name: probe("as_bt_identifier", [
    on("`", enter("bt_after")),
    on(LINE_END, enter("as_bt_identifier")),
    fallback({}),
  ]),
  bt_after: probe("as_bt_identifier", [
    on(SPACE),
    on(["(", "{"], enter("as_bt_function")),
    fallback(enter("as_bt_identifier")),
  ]),
};

// the rules that start a name look-ahead
const names: GrammarRule[] = [
  on("`", enter("bt_name")),
  on(UPPER, enter("n_up")),
  on(LOWER_START, enter("n_low")),
];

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

function ann_accessor(prefix: string, args: string): Record<string, GrammarState> {
  return {
    [prefix]: probe("as_keyword", [
      on("(", enter(args)),
      on(SPACE, goto(`${prefix}_ws`)),
      on("{", enter("as_function")),
      fallback(enter("as_keyword")),
    ]),
    [`${prefix}_ws`]: probe("as_keyword", [
      on(SPACE),
      on("{", enter("as_function")),
      fallback(enter("as_keyword")),
    ]),
  };
}

// a soft keyword: `on` with a word boundary, into its look-ahead
const soft = (words: string[], state: string): GrammarRule => ({
  ...on(words, enter(state)),
  boundary: true,
});

const soft_probes: Record<string, GrammarState> = {
  // `data class`, `private set`, `override fun`
  ...word_probe(
    "kw_mod",
    [],
    [
      { ...on(MODIFIER_TARGETS, enter("as_modifier")), boundary: true },
      on("/*", enter("kw_mod_comment")),
    ],
  ),
  // `private /* note */ val`
  kw_mod_comment: probe("as_identifier", [on("*/", enter("kw_mod_ws")), fallback({})]),
  // `by lazy`, `out T`, `vararg xs`
  ...word_probe("kw_name", [], [on([...WORD_START, "`"], enter("as_keyword"))]),
  // `suspend fun`, `suspend () -> Unit`
  ...word_probe("kw_suspend", [], [on([...WORD_START, "`", "("], enter("as_keyword"))]),
  // `by lazy`, `by ::name`, `by -x`: a keyword before any value
  ...word_probe("kw_by"),
  kw_by_ws: probe("as_identifier", [
    on(SPACE),
    on(
      ["=", ".", ",", ")", "]", "}", ";", "<", ">", "?", "+", "*", "/", "%", "&", "|"],
      enter("as_identifier"),
    ),
    on(["->", "::"], enter("as_keyword")),
    on(":", enter("as_identifier")),
    on(LINE_END, enter("as_identifier")),
    fallback(enter("as_keyword")),
  ]),
  // `context(scope: Scope)` before a declaration
  ...word_probe("kw_context", [on("(", enter("context_args"))]),
  context_args: probe("as_function", [
    on([...WORD, ...SPACE, ":", "?", ".", ",", "<", ">", "*"]),
    on(")", enter("context_close")),
    fallback(enter("as_function")),
  ]),
  // a declaration on this line or the next, or a type on this line
  // (`context(Scope) Receiver.() -> Unit`)
  context_close: probe("as_function", [
    on(SPACE),
    on(LINE_END, goto("context_next")),
    on([UPPER, "("], enter("as_keyword")),
    { ...on([...MODIFIER_TARGETS, "context"], enter("as_keyword")), boundary: true },
    on("@", enter("as_keyword")),
    fallback(enter("as_function")),
  ]),
  context_next: probe("as_function", [
    on(WS),
    on(UPPER, enter("as_keyword")),
    { ...on([...MODIFIER_TARGETS, "context"], enter("as_keyword")), boundary: true },
    on("@", enter("as_keyword")),
    fallback(enter("as_function")),
  ]),
  // `constructor(x: Int)`
  ...word_probe("kw_paren", [on("(", enter("as_keyword"))], [on("(", enter("as_keyword"))]),
  // `init {`
  ...word_probe("kw_brace", [on("{", enter("as_keyword"))], [on("{", enter("as_keyword"))]),
  // `get() = ...`, `get(): T {`, `set(value) { ... }`: an accessor when `=`,
  // `{` or `:` follows the parentheses, empty for `get`, one parameter for
  // `set`. Else a call: `get(path) { ... }`
  ...word_probe("acc_get", [on("(", enter("acc_get_args"))]),
  acc_get_args: probe("as_function", [
    on(SPACE),
    on(")", enter("acc_close")),
    fallback(enter("as_function")),
  ]),
  ...word_probe("acc_set", [on("(", enter("acc_set_args"))]),
  // after an annotation, `get` and `set` are accessors unless a call's
  // arguments or a trailing lambda follow: `@Inject set`, `@OptIn(X) get("/") {`
  ...ann_accessor("ann_get", "acc_get_args"),
  ...ann_accessor("ann_set", "acc_set_args"),
  acc_set_args: probe("as_function", [
    on([...WORD, ...SPACE, ":", "?", ".", "<", ">", "*"]),
    on(")", enter("acc_close")),
    fallback(enter("as_function")),
  ]),
  acc_close: probe("as_function", [
    on(SPACE),
    on("==", enter("as_function")),
    on(["=", "{", ":"], enter("as_accessor")),
    fallback(enter("as_function")),
  ]),
};

// ---------------------------------------------------------------------------
// type arguments: the look-ahead from `<`, one pair of states per depth.
// `(` and `<` open a level, `)` and `>` close one; the reader counts the
// same way. A move that reads its character is an `enter`: in a look-ahead
// a `goto` without a token does not read it. The stack it grows is dropped
// when the look-ahead ends
// ---------------------------------------------------------------------------

const TYPE_ARGS_DEPTH = 8;

// `accept` is entered on the `>` that closes the outer list, `reject` on
// anything a list cannot hold
function type_args_probes(
  prefix: string,
  accept: string,
  reject: string,
): Record<string, GrammarState> {
  const states: Record<string, GrammarState> = {};
  for (let d = 0; d < TYPE_ARGS_DEPTH; d++) {
    const close: GrammarRule[] =
      d === 0
        ? [on(">=", enter(reject)), on(">", enter(accept))]
        : [on(">", enter(`${prefix}after_${d - 1}`)), on(")", enter(`${prefix}fn_${d - 1}`))];
    const open: GrammarRule =
      d + 1 < TYPE_ARGS_DEPTH
        ? on(["<", "("], enter(`${prefix}${d + 1}`))
        : on(["<", "("], enter(reject));
    const shared: GrammarRule[] = [
      on(WS),
      on(["?.", "?:", "::", "..", "&&", "||", "<=", "->"], enter(reject)),
      ...close,
      open,
      on([".", ",", "?", "*", "&", "@", ":"], enter(`${prefix}${d}`)),
    ];
    // between names: a name may start here, a digit may not
    states[`${prefix}${d}`] = probe(reject, [
      ...shared,
      on(WORD_START, goto(`${prefix}after_${d}`)),
      fallback(enter(reject)),
    ]);
    // in or after a name
    states[`${prefix}after_${d}`] = probe(reject, [...shared, on(WORD), fallback(enter(reject))]);
    // after a `)`: a function type's `->` may follow
    if (d + 1 < TYPE_ARGS_DEPTH)
      states[`${prefix}fn_${d}`] = probe(reject, [
        on(WS),
        on("->", enter(`${prefix}${d}`)),
        fallback(goto(`${prefix}after_${d}`)),
      ]);
  }
  return states;
}

// ---------------------------------------------------------------------------
// strings: `n` is the number of dollars that start a template (`$$"..."`
// has two). A look-ahead from a `$` counts the run of dollars: exactly `n`
// before a name or `{` start a template, a longer run's first dollar is
// text, so is a shorter run
// ---------------------------------------------------------------------------

const MAX_DOLLARS = 5;

function template_probes(n: number): Record<string, GrammarState> {
  const states: Record<string, GrammarState> = {};
  for (let k = 1; k <= n; k++) {
    states[`tp_${n}_${k}`] =
      k < n
        ? probe("as_dollar", [on("$", enter(`tp_${n}_${k + 1}`)), fallback(enter("as_dollar"))])
        : probe("as_dollar", [
            on("{", enter("as_long")),
            on([...WORD_START, "`"], enter("as_short")),
            fallback(enter("as_dollar")),
          ]);
  }
  return states;
}

function string_states(): Record<string, GrammarState> {
  const states: Record<string, GrammarState> = {};
  for (let n = 1; n <= MAX_DOLLARS; n++) {
    states[`str_${n}`] = {
      rules: [
        match("\\", TOKENS.string_escape, enter("escape")),
        match('"', TOKENS.string, leave()),
        on(LINE_END, leave()),
        on("$", enter(`tp_${n}_1`)),
        fallback({ token: TOKENS.string }),
      ],
    };
    states[`raw_${n}`] = {
      rules: [
        match('"""', TOKENS.string, goto("raw_close")),
        on("$", enter(`tp_${n}_1`)),
        fallback({ token: TOKENS.string }),
      ],
    };
    Object.assign(states, template_probes(n));
  }
  return states;
}

// the openers, longest first: `$$"` before `"`
function string_openers(): GrammarRule[] {
  const rules: GrammarRule[] = [];
  for (let n = MAX_DOLLARS; n >= 1; n--) {
    const dollars = n > 1 ? "$".repeat(n) : "";
    rules.push(match(`${dollars}"""`, TOKENS.string, enter(`raw_${n}`)));
    rules.push(match(`${dollars}"`, TOKENS.string, enter(`str_${n}`)));
  }
  return rules;
}

// ---------------------------------------------------------------------------
// code. Every `{` is followed: `}` returns to where the brace was read.
// A context says what ends it and how its braces nest:
//   main        the top level, `}` is punctuation
//   brace       inside `{ }`
//   template    inside `${ }`
//   acc_brace   an accessor body, where `field` is a keyword
//   acc_expr    an accessor's `= expression`, to the line end, `;` or `}`
//   paren       a `when (...)` subject
// ---------------------------------------------------------------------------

type Block = "brace" | "acc_brace";

interface Context {
  block: Block;
  close: GrammarRule[];
  line: boolean;
  field: boolean;
}

const CONTEXTS: Record<string, Context> = {
  main: {
    block: "brace",
    close: [match("}", TOKENS.punctuation, enter("after_close"))],
    line: false,
    field: false,
  },
  brace: {
    block: "brace",
    close: [match("}", TOKENS.punctuation, goto("after_close"))],
    line: false,
    field: false,
  },
  template: {
    block: "brace",
    close: [match("}", TOKENS.punctuation, leave())],
    line: false,
    field: false,
  },
  acc_brace: {
    block: "acc_brace",
    close: [match("}", TOKENS.punctuation, goto("after_close"))],
    line: false,
    field: true,
  },
  acc_expr: { block: "acc_brace", close: [on(["}", ";"], leave())], line: true, field: true },
  paren: {
    block: "brace",
    close: [
      match(")", TOKENS.punctuation, leave()),
      match("(", TOKENS.punctuation, enter("paren")),
      on("}", leave()),
    ],
    line: false,
    field: false,
  },
};

function code(ctx: Context): GrammarRule[] {
  return [
    ...(ctx.line ? [on(LINE_END, leave())] : []),
    on(WS),

    // comments: `/**/` is an empty block comment, not a doc comment
    match("/**/", TOKENS.comment),
    match("/**", TOKENS.comment, enter("kdoc_start")),
    match("//", TOKENS.comment, enter("line_comment")),
    match("/*", TOKENS.comment, enter("block_comment")),
    match("#!", TOKENS.comment, enter("line_comment")),

    // literals
    ...string_openers(),
    match("'", TOKENS.string, enter("char")),
    match(DOT_FLOAT_STARTS, TOKENS.number, enter("fraction")),
    match(["0x", "0X"], TOKENS.number, enter("hex")),
    match(["0b", "0B"], TOKENS.number, enter("binary")),
    match(DIGIT, TOKENS.number, enter("decimal")),

    match("@", TOKENS.decorator, enter("annotation")),

    // brackets this context follows
    ...ctx.close,
    match("{", TOKENS.punctuation, enter(`${ctx.block}_start`)),
    match(["(", ")"], TOKENS.punctuation),

    match("::", TOKENS.operator, enter("after_colons")),
    match("?.", TOKENS.operator, enter("after_dot")),
    on("<", enter("ta_0")),
    match(OPERATORS, TOKENS.operator),
    match(".", TOKENS.punctuation, enter("after_dot")),
    match(":", TOKENS.punctuation, enter("after_colon")),
    match(PUNCTUATION, TOKENS.punctuation),

    keyword(JUMP_KEYWORDS, enter("jump")),
    keyword(["when"], enter(`when_${ctx.block}`)),
    keyword(["fun"], enter("after_fun")),
    keyword(HARD_KEYWORDS),
    keyword(["true", "false"], {}, TOKENS.boolean),
    keyword(["null"], {}, TOKENS.null),
    keyword(["it"], {}, TOKENS.builtin),
    ...(ctx.field ? [keyword(["field"])] : []),
    soft(MODIFIERS, "kw_mod"),
    soft(NAME_KEYWORDS, "kw_name"),
    soft(["suspend"], "kw_suspend"),
    soft(["by"], "kw_by"),
    soft(["context"], "kw_context"),
    soft(["constructor"], "kw_paren"),
    soft(["init"], "kw_brace"),
    soft(["get"], "acc_get"),
    soft(["set"], "acc_set"),

    ...names,
  ];
}

// lambda parameters on the line of the `{`: `a`, `a: T`, `(a, b)`, split
// by `,`, then `->`. Every character they may hold is one the reader of
// the parameters reads, and both stop at the first `->`
function lambda_probes(block: Block): Record<string, GrammarState> {
  const p = `lp_${block}`;
  const yes = goto(`lambda_params_${block}`);
  const no = goto(block);
  return {
    [`lambda_probe_${block}`]: probe(block, [
      on(SPACE),
      on(WORD_START, goto(`${p}_name`)),
      on("(", enter(`${p}_destructure`)),
      fallback(no),
    ]),
    [`${p}_name`]: probe(block, [
      on(WORD),
      on(SPACE, goto(`${p}_after`)),
      on("->", yes),
      on(",", enter(`lambda_probe_${block}`)),
      on(":", enter(`${p}_type`)),
      fallback(no),
    ]),
    [`${p}_after`]: probe(block, [
      on(SPACE),
      on("->", yes),
      on(",", enter(`lambda_probe_${block}`)),
      on(":", enter(`${p}_type`)),
      fallback(no),
    ]),
    [`${p}_destructure`]: probe(block, [
      on([...WORD, ...SPACE, ",", ":", ".", "?", "<", ">", "*"]),
      on(")", enter(`${p}_after`)),
      fallback(no),
    ]),
    [`${p}_type`]: probe(block, [
      on("->", yes),
      on([...WORD, ...SPACE, ",", ".", "?", "<", ">", "*", "(", ")"]),
      fallback(no),
    ]),
  };
}

// a `{` of a block: lambda parameters before `->` are read here
function block_states(block: Block): Record<string, GrammarState> {
  return {
    [`${block}_start`]: {
      rules: [
        on(SPACE),
        on(WORD_START, enter(`lp_${block}_name`)),
        on("(", enter(`lp_${block}_destructure`)),
        fallback(goto(block)),
      ],
    },
    ...lambda_probes(block),
    [`lambda_params_${block}`]: {
      rules: [
        on(SPACE),
        match("->", TOKENS.operator, goto(block)),
        keyword(["suspend", "dynamic"]),
        { ...on(["in", "out"], enter("lambda_variance")), boundary: true },
        match([",", ":", ".", "(", ")", "<", ">"], TOKENS.punctuation),
        match(["?", "*"], TOKENS.operator),
        match(UPPER, TOKENS.class_name, enter("as_class")),
        match(LOWER_START, TOKENS.parameter, enter("as_parameter")),
        fallback(goto(block)),
      ],
    },
    // `when (subject) {`: its `{` opens no lambda
    [`when_${block}`]: {
      rules: [
        on(SPACE),
        match("(", TOKENS.punctuation, enter("paren")),
        match("{", TOKENS.punctuation, goto(block)),
        fallback(leave()),
      ],
    },
  };
}

// one escape after a `\`, shared by strings and chars
const escape_states: Record<string, GrammarState> = {
  escape: {
    rules: [
      on(LINE_END, leave()),
      match("u", TOKENS.string_escape, goto("escape_hex_4")),
      fallback({ token: TOKENS.string_escape, exit: true }),
    ],
  },
  escape_hex_4: {
    rules: [match(HEX, TOKENS.string_escape, goto("escape_hex_3")), fallback(leave())],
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
};

// KDoc: a tag at a line start (`@param`, `@return`, ...) is a keyword, the
// name after `@param` / `@property` a parameter, the type after `@throws` /
// `@exception` a class name. Comments nest inside it as in code
const kdoc_states: Record<string, GrammarState> = {
  kdoc_start: {
    rules: [
      match("*/", TOKENS.comment, leave()),
      match("/*", TOKENS.comment, enter("block_comment")),
      match([...SPACE, "\n", "\r", "*"], TOKENS.comment),
      keyword(["@param", "@property"], goto("kdoc_param")),
      keyword(["@throws", "@exception"], goto("kdoc_throws")),
      match("@", TOKENS.keyword, goto("kdoc_tag")),
      fallback(goto("kdoc_body")),
    ],
  },
  kdoc_tag: {
    rules: [match(LETTER, TOKENS.keyword), fallback(goto("kdoc_body"))],
  },
  kdoc_param: {
    rules: [
      match([...SPACE, "["], TOKENS.comment),
      match(WORD, TOKENS.parameter, goto("kdoc_param_name")),
      fallback(goto("kdoc_body")),
    ],
  },
  kdoc_param_name: {
    rules: [match(WORD, TOKENS.parameter), fallback(goto("kdoc_body"))],
  },
  kdoc_throws: {
    rules: [
      match(SPACE, TOKENS.comment),
      match(WORD_START, TOKENS.class_name, goto("kdoc_throws_name")),
      fallback(goto("kdoc_body")),
    ],
  },
  kdoc_throws_name: {
    rules: [match([...WORD, "."], TOKENS.class_name), fallback(goto("kdoc_body"))],
  },
  kdoc_body: {
    rules: [
      match("*/", TOKENS.comment, leave()),
      match("/*", TOKENS.comment, enter("block_comment")),
      match("\n", TOKENS.comment, goto("kdoc_start")),
      fallback({ token: TOKENS.comment }),
    ],
  },
};

const number_end = (suffixes: string[]): GrammarRule[] => [
  match(suffixes, TOKENS.number, leave()),
  fallback(leave()),
];

// `u` / `U`, then `L`; or `L` alone. Every piece is one character, so the
// number stays one token
const integer_end: GrammarRule[] = [
  match(["u", "U"], TOKENS.number, goto("unsigned")),
  match(["L", "l"], TOKENS.number, leave()),
  fallback(leave()),
];

const code_states: Record<string, GrammarState> = {};
for (const [name, ctx] of Object.entries(CONTEXTS)) code_states[name] = { rules: code(ctx) };

export default define_grammar({
  name: "kotlin",
  states: {
    ...code_states,
    ...block_states("brace"),
    ...block_states("acc_brace"),

    // after a `}`: `catch` and `finally` of a `try`, on this line or a
    // later one. The line end is left for a context that ends there
    after_close: {
      rules: [
        on(SPACE),
        soft(["catch"], "kw_paren"),
        soft(["finally"], "kw_brace"),
        on(LINE_END, enter("close_probe")),
        fallback(leave()),
      ],
    },
    // at the end of the input only spaces follow the `}`
    close_probe: probe("close_end", [
      on(WS),
      { ...on(["catch", "finally"], goto("close_keyword")), boundary: true },
      fallback(goto("close_none")),
    ]),
    close_keyword: {
      rules: [
        on(WS),
        soft(["catch"], "kw_paren"),
        soft(["finally"], "kw_brace"),
        fallback(leave()),
      ],
    },
    close_none: { rules: [fallback(leave())] },
    close_end: { rules: [on(WS), fallback(leave())] },

    // after `:`: a type, where `dynamic` is a keyword
    after_colon: {
      rules: [on(SPACE), keyword(["dynamic"], leave()), fallback(leave())],
    },

    // after `.` or `?.`: a member name, never a keyword
    after_dot: { rules: [...names, fallback(leave())] },

    // after `fun`: the name being declared, never a keyword
    after_fun: {
      rules: [
        on(SPACE),
        keyword(["interface"], leave()),
        on("<", enter("ta_0")),
        ...names,
        fallback(leave()),
      ],
    },

    // after `::`: `class` or a function name
    after_colons: {
      rules: [
        on(SPACE),
        keyword(["class"], leave()),
        on("`", goto("as_bt_function")),
        match(WORD_START, TOKENS.function, goto("as_function")),
        fallback(leave()),
      ],
    },

    // `return@label`, `this@Outer`: the label right after the keyword
    jump: {
      rules: [match("@", TOKENS.label, goto("label_name")), fallback(leave())],
    },
    label_name: name_as(TOKENS.label),

    ...name_probes,
    ...soft_probes,
    ...type_args_probes("ta_", "type_args_open", "lt_operator"),
    ...type_args_probes("tc_", "tc_close", "as_identifier"),
    // after the `>` of `name<...>`: a call when `(` or `{` follows
    tc_close: probe("as_identifier", [
      on(SPACE),
      on(["(", "{"], enter("as_function")),
      fallback(enter("as_identifier")),
    ]),

    // `in` / `out` before a type in a lambda parameter's type, else a name
    lambda_variance: probe("as_parameter", [
      on(SPACE),
      on(WORD_START, enter("as_keyword")),
      fallback(enter("as_parameter")),
    ]),
    as_identifier: name_as(TOKENS.identifier),
    as_function: name_as(TOKENS.function),
    as_class: name_as(TOKENS.class_name),
    as_constant: name_as(TOKENS.constant),
    as_keyword: name_as(TOKENS.keyword),
    as_parameter: name_as(TOKENS.parameter),
    ...backtick_as(TOKENS.identifier),
    ...backtick_as(TOKENS.function),
    // `loop@`
    as_label: {
      rules: [match(WORD, TOKENS.label), match("@", TOKENS.label, leave()), fallback(leave())],
    },

    // a modifier, then `get` / `set` after it are accessors
    as_modifier: {
      rules: [match(WORD, TOKENS.keyword), fallback(goto("after_modifier"))],
    },
    after_modifier: {
      rules: [on(SPACE), keyword(["get", "set"], enter("acc_head")), fallback(leave())],
    },
    // `get`, `set`, then the parameters and return type to `=` or `{`
    as_accessor: {
      rules: [match(WORD, TOKENS.keyword), fallback(goto("acc_head"))],
    },
    acc_head: {
      rules: [
        on(SPACE),
        match(["(", ")", ",", ":", ".", "<", ">"], TOKENS.punctuation),
        match(["?", "*"], TOKENS.operator),
        match(UPPER, TOKENS.class_name, enter("as_class")),
        match(LOWER_START, TOKENS.parameter, enter("as_parameter")),
        match("==", TOKENS.operator, leave()),
        match("=", TOKENS.operator, goto("acc_expr")),
        match("{", TOKENS.punctuation, goto("acc_brace_start")),
        fallback(leave()),
      ],
    },

    // `@Name`, `@a.b.Name`, `@get:Name`, `@file:[A B]`
    annotation: {
      rules: [
        match([...WORD, "."], TOKENS.decorator),
        match(":", TOKENS.decorator, goto("annotation_site")),
        match("[", TOKENS.punctuation, goto("annotation_list")),
        fallback(goto("annotation_args")),
      ],
    },
    annotation_args: {
      rules: [match("(", TOKENS.punctuation, enter("paren")), fallback(goto("after_annotation"))],
    },
    // `@Inject set`: an accessor after an annotation
    after_annotation: {
      rules: [on(WS), soft(["get"], "ann_get"), soft(["set"], "ann_set"), fallback(leave())],
    },
    annotation_site: {
      rules: [
        on(SPACE),
        match("[", TOKENS.punctuation, goto("annotation_list")),
        match([...WORD, "."], TOKENS.decorator, goto("annotation_name")),
        fallback(leave()),
      ],
    },
    annotation_name: {
      rules: [match([...WORD, "."], TOKENS.decorator), fallback(goto("annotation_args"))],
    },
    annotation_list: {
      rules: [
        on(WS),
        match("]", TOKENS.punctuation, leave()),
        match([...WORD, "."], TOKENS.decorator),
        match("(", TOKENS.punctuation, enter("paren")),
        fallback(leave()),
      ],
    },

    // `<`: a type argument list or the less-than operator
    lt_operator: {
      rules: [match("<", TOKENS.operator, leave()), fallback(leave())],
    },
    type_args_open: {
      rules: [match("<", TOKENS.punctuation, goto("type_args")), fallback(leave())],
    },
    type_args: {
      rules: [
        on(WS),
        match("->", TOKENS.operator),
        match([">", ")"], TOKENS.punctuation, leave()),
        match(["<", "("], TOKENS.punctuation, enter("type_args")),
        match([".", ",", ":"], TOKENS.punctuation),
        match(["?", "*", "&"], TOKENS.operator),
        match("@", TOKENS.decorator, enter("type_annotation")),
        keyword(["in", "out", "reified", "suspend", "dynamic"]),
        match(UPPER, TOKENS.class_name, enter("as_class")),
        match(LOWER_START, TOKENS.identifier, enter("as_identifier")),
        fallback(leave()),
      ],
    },
    type_annotation: {
      rules: [match([...WORD, "."], TOKENS.decorator), fallback(leave())],
    },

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
    ...kdoc_states,

    // literals
    ...string_states(),
    raw_close: {
      rules: [match('"', TOKENS.string), fallback(leave())],
    },
    as_dollar: {
      rules: [match("$", TOKENS.string, leave()), fallback(leave())],
    },
    as_short: {
      rules: [
        match("$", TOKENS.variable),
        match(WORD_START, TOKENS.variable, goto("template_name")),
        match("`", TOKENS.variable, goto("template_backtick")),
        fallback(leave()),
      ],
    },
    template_name: name_as(TOKENS.variable),
    template_backtick: {
      rules: [
        match("`", TOKENS.variable, leave()),
        on(LINE_END, leave()),
        fallback({ token: TOKENS.variable }),
      ],
    },
    as_long: {
      rules: [
        match("$", TOKENS.punctuation),
        match("{", TOKENS.punctuation, goto("template")),
        fallback(leave()),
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
    ...escape_states,

    // numbers: entered once, phases move with goto, every end leaves
    decimal: {
      rules: [
        match(["_", DIGIT], TOKENS.number),
        on(".", enter("dot_probe")),
        match(["e", "E"], TOKENS.number, goto("exponent")),
        match(["f", "F"], TOKENS.number, leave()),
        ...integer_end,
      ],
    },
    // `1.5` goes on with the fraction, `1.toString()` and `1..2` end the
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
    unsigned: {
      rules: [match(["L", "l"], TOKENS.number, leave()), fallback(leave())],
    },
    fraction: {
      rules: [
        match(["_", DIGIT], TOKENS.number),
        match(["e", "E"], TOKENS.number, goto("exponent")),
        ...number_end(["f", "F"]),
      ],
    },
    exponent: {
      rules: [match(["+", "-", DIGIT], TOKENS.number, goto("exponent_digits")), fallback(leave())],
    },
    exponent_digits: {
      rules: [match(["_", DIGIT], TOKENS.number), ...number_end(["f", "F"])],
    },
    hex: {
      rules: [match(["_", HEX], TOKENS.number), ...integer_end],
    },
    binary: {
      rules: [match(["_", "0", "1"], TOKENS.number), ...integer_end],
    },
  },
});
