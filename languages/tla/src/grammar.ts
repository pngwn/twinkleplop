/*
 * scope, TLA+ modules and fragments (.tla) as SANY reads them, with PlusCal
 * algorithms in a comment that opens on the line of `--algorithm`
 *
 * modules
 *   - when the input has a `---- MODULE Name ----` header, text before it and
 *     after the module's closing `====` is plain, as SANY ignores it
 *   - input without a header is read as module body, so a fragment highlights
 *   - modules nest, each `====` closes the innermost one
 *   - a run of four or more dashes is a separator and styles as a comment
 *
 * names
 *   - `Name ==` and `Name ≜` define, `Name(` applies, both style as function,
 *     as does `f` in `f[x \in S] ==` when the brackets hold no other bracket
 *   - `Name == INSTANCE` and `Name!` style as namespace, `x'` as variable,
 *     `field |->` as property, `@` and the `!` of `EXCEPT ![i]` as variable
 *   - `WF_` and `SF_` are keywords and the subscript after them a plain name
 *   - infix and postfix operator definitions like `a \oplus b ==` style the
 *     operator as function and its operands as parameter
 *   - `[A]_v` styles as one operator, as the VS Code grammar shows it
 *   - proof step names like `<1>2` and `<*>` style as label
 *
 * literals
 *   - strings end at their quote or at the line end
 *   - numbers are decimal, with a fraction, or `\b`, `\o`, `\h` based, so
 *     `\hff` is a number as no operator name starts with `\h`
 *   - block comments nest, `\*` comments end at the line end
 *
 * plus cal
 *   - starts at `--algorithm` or `--fair algorithm` on the line of a `(*` and
 *     runs to the `*)` that closes that comment, labels at a line start style
 *     as label
 *
 * limitations
 *   - names are not resolved, so `f` in a definition `f[x] ==` whose
 *     brackets hold another bracket styles as a plain identifier
 *   - an `[A]_v` whose `A` holds a bracket, a string or a comment, or spans
 *     lines, styles its inside as code
 *   - comments nested more than 250 deep lose their nesting depth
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

const BLANK = [" ", "\t", "\f", "\v"];
const LINE_END = ["\n", "\r"];
const SPACE = [...BLANK, ...LINE_END];
const START = ["_", LETTER];
const WORD = ["_", ALNUM];
const LOWER = range([["a", "z"]]);
const POSTFIX = ["^+", "^*", "^#"];
const PAREN_OPERATORS = ["(+)", "(-)", "(.)", "(/)", "(\\X)"];
// symbols an infix operator definition can spell, as the VS Code grammar reads them
const INFIX_START = [
  "-",
  "<",
  ":",
  ">",
  "=",
  "&",
  "@",
  "/",
  "%",
  "#",
  "$",
  "*",
  "+",
  ".",
  "|",
  "?",
  "^",
];
const INFIX_SYMBOLS = [...INFIX_START, "!", "X", "\\"];
const DIGIT_CHARS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

export const KEYWORDS = [
  "ACTION",
  "ASSUME",
  "ASSUMPTION",
  "AXIOM",
  "BY",
  "CHOOSE",
  "CONSTANT",
  "CONSTANTS",
  "COROLLARY",
  "DEF",
  "DEFINE",
  "DEFS",
  "DOMAIN",
  "ENABLED",
  "EXCEPT",
  "EXTENDS",
  "HAVE",
  "HIDE",
  "IN",
  "INSTANCE",
  "LAMBDA",
  "LEMMA",
  "LET",
  "LOCAL",
  "NEW",
  "OBVIOUS",
  "OMITTED",
  "ONLY",
  "PICK",
  "PROOF",
  "PROPOSITION",
  "PROVE",
  "QED",
  "RECURSIVE",
  "STATE",
  "SUBSET",
  "SUFFICES",
  "TAKE",
  "TEMPORAL",
  "THEOREM",
  "UNCHANGED",
  "UNION",
  "USE",
  "VARIABLE",
  "VARIABLES",
  "WITH",
  "WITNESS",
  "IF",
  "THEN",
  "ELSE",
  "CASE",
  "OTHER",
];

const PLUSCAL_KEYWORDS = [
  "algorithm",
  "assert",
  "await",
  "begin",
  "call",
  "define",
  "do",
  "either",
  "else",
  "elsif",
  "end",
  "fair",
  "goto",
  "if",
  "macro",
  "or",
  "print",
  "procedure",
  "process",
  "return",
  "self",
  "skip",
  "then",
  "variable",
  "variables",
  "when",
  "while",
  "with",
];

// the ascii forms are reached through `\name`, these are their unicode forms
const UNICODE_OPERATORS = "∈∉⊆⊂⊇⊃∪∩⊏⊐⊑⊒⊓⊔⊎∧∨¬≡⇒⇔≤≥≪≫≺≻⪯⪰∼≃≍≈≅≠≐∝⊨÷⋅⋆∘●◯≀⊕⊖⊗⊘⊙∀∃×≜□◇↝→↦⊢⊣⊩≔‥…⇸∥∣⋈⦂";

function char_ranges(chars: string) {
  const codes = [...new Set([...chars].map((c) => c.charCodeAt(0)))].sort((a, b) => a - b);
  const pairs: [number, number][] = [];
  for (const code of codes) {
    const last = pairs[pairs.length - 1];
    if (last && last[1] === code - 1) last[1] = code;
    else pairs.push([code, code]);
  }
  return range(pairs);
}

const OPERATORS = [
  "/\\",
  "\\/",
  "/=",
  "/",
  "=>",
  "=<",
  "=|",
  "==",
  "=",
  "<=>",
  "<=",
  "<-",
  "<:",
  "<>",
  "<",
  ">=",
  ">",
  "-+->",
  "->",
  "-|",
  "-",
  "++",
  "+",
  "|->",
  "|-",
  "|=",
  "||",
  "|",
  "~>",
  "~",
  "::=",
  ":=",
  ":>",
  "@@",
  "!!",
  "??",
  "?",
  "##",
  "#",
  "$$",
  "$",
  "%%",
  "%",
  "&&",
  "&",
  "^^",
  "^+",
  "^*",
  "^#",
  "^",
  "*",
  "...",
  "..",
  "'",
  "(+)",
  "(-)",
  "(.)",
  "(/)",
  "(\\X)",
  "[]",
];

// a rule that matches a word only when no word character follows, without a token
const word_on = (words: string[], transition: Partial<GrammarRule>): GrammarRule => ({
  ...on(words, transition),
  boundary: true,
});

const COMMENTS = [
  match("\\*", TOKENS.comment, enter("line_comment")),
  match("(*", TOKENS.comment, enter("block_comment_first")),
];

const STRING = match('"', TOKENS.string, enter("string"));

const NUMBERS = [
  match(["\\b0", "\\b1", "\\B0", "\\B1"], TOKENS.number, enter("number_binary")),
  match(
    ["0", "1", "2", "3", "4", "5", "6", "7"].flatMap((d) => [`\\o${d}`, `\\O${d}`]),
    TOKENS.number,
    enter("number_octal"),
  ),
  match(
    [...DIGIT_CHARS, ..."abcdefABCDEF"].flatMap((d) => [`\\h${d}`, `\\H${d}`]),
    TOKENS.number,
    enter("number_hex"),
  ),
  on(DIGIT, enter("number_probe")),
];

// shared by module bodies, fragments and plus cal
const EXPRESSION: GrammarRule[] = [
  on(SPACE),
  ...COMMENTS,
  STRING,
  keyword(KEYWORDS),
  keyword(["TRUE", "FALSE"], {}, TOKENS.boolean),
  match(["WF_", "SF_"], TOKENS.keyword, enter("fairness")),
  ...NUMBERS,
  on(START, enter("word_probe")),
  match("\\", TOKENS.operator, enter("backslash_word")),
  on("[", enter("bracket_probe")),
  on("!", enter("bang_probe")),
  match("@", TOKENS.variable),
  match(["<*>", "<+>"], TOKENS.label, enter("step_name")),
  on("<", enter("step_probe")),
  match(OPERATORS, TOKENS.operator),
  match(char_ranges(UNICODE_OPERATORS), TOKENS.operator),
  match(",", TOKENS.punctuation, enter("field_start")),
  match(":", TOKENS.operator),
  match(["<<", ">>", "(", ")", "]", "{", "}", ";", ".", "⟨", "⟩"], TOKENS.punctuation),
];

// `----` starts a separator, or a module header when MODULE follows
const SEPARATOR = match("----", TOKENS.comment, enter("dashes"));

const module_body = (footer: GrammarRule): GrammarState => ({
  rules: [SEPARATOR, footer, ...EXPRESSION],
});

// the word's kind depends on what follows it, so a probe reads ahead first.
// a field probe runs where a record field can start, after `[` or `,`, and
// replaces that position's state instead of returning to it
type Resolve = (state: string) => Partial<GrammarRule>;

const word_probes = (name: string, resolve: Resolve): Record<string, GrammarState> => {
  const followers = [
    on("(*", resolve("word_plain")),
    on("(", resolve("word_function")),
    on("====", resolve("word_plain")),
    on(["==", "≜"], goto(`${name}_definition_probe`)),
    on("!", enter(`${name}_namespace_probe`)),
    on("[", enter(`${name}_bracket_probe`)),
    ...(name === "field" ? [on(["|->", "↦"], resolve("word_property"))] : []),
    on(POSTFIX, goto(`${name}_postfix_probe`)),
    on(PAREN_OPERATORS, goto(`${name}_infix_right_probe`)),
    on("\\", enter(`${name}_infix_backslash_probe`)),
    on(INFIX_START, enter(`${name}_infix_symbol_probe`)),
    fallback(resolve("word_plain")),
  ];
  return {
    [`${name}_probe`]: probe("word_plain", [
      on(WORD),
      on("'", resolve("word_variable")),
      on(BLANK, goto(`${name}_gap_probe`)),
      ...followers,
    ]),
    [`${name}_gap_probe`]: probe("word_plain", [on(BLANK), ...followers]),
    [`${name}_definition_probe`]: probe("word_function", [
      on(BLANK),
      word_on(["INSTANCE"], resolve("word_namespace")),
      fallback(resolve("word_function")),
    ]),
    // `f[x \in S] ==` defines f, the scan stops at any other bracket so it stays linear
    [`${name}_bracket_probe`]: probe("word_plain", [
      on("]", enter(`${name}_bracket_close`)),
      on(["[", ...LINE_END], resolve("word_plain")),
    ]),
    [`${name}_bracket_close`]: probe("word_plain", [
      on(BLANK),
      on("====", resolve("word_plain")),
      on(["==", "≜"], resolve("word_function")),
      fallback(resolve("word_plain")),
    ]),
    [`${name}_namespace_probe`]: probe("word_plain", [
      on(WORD, resolve("word_namespace")),
      fallback(resolve("word_plain")),
    ]),
    // `a \oplus b ==` and `x^+ ==` define an operator with parameters
    [`${name}_postfix_probe`]: probe("word_plain", [
      on(BLANK),
      on("====", resolve("word_plain")),
      on(["==", "≜"], resolve("postfix_definition")),
      fallback(resolve("word_plain")),
    ]),
    [`${name}_infix_backslash_probe`]: probe("word_plain", [
      on("*", resolve("word_plain")),
      on(LOWER, goto(`${name}_infix_letters_probe`)),
      on(INFIX_SYMBOLS, goto(`${name}_infix_symbol_probe`)),
      fallback(resolve("word_plain")),
    ]),
    [`${name}_infix_letters_probe`]: probe("word_plain", [
      on(LOWER),
      on(BLANK, enter(`${name}_infix_right_probe`)),
      fallback(resolve("word_plain")),
    ]),
    [`${name}_infix_symbol_probe`]: probe("word_plain", [
      on("\\*", resolve("word_plain")),
      on(INFIX_SYMBOLS),
      on(BLANK, enter(`${name}_infix_right_probe`)),
      on(WORD, enter(`${name}_infix_word_probe`)),
      fallback(resolve("word_plain")),
    ]),
    [`${name}_infix_right_probe`]: probe("word_plain", [
      on(BLANK),
      on(WORD, enter(`${name}_infix_word_probe`)),
      fallback(resolve("word_plain")),
    ]),
    [`${name}_infix_word_probe`]: probe("word_plain", [
      on(WORD),
      on(BLANK),
      on("====", resolve("word_plain")),
      on(["==", "≜"], resolve("infix_definition")),
      fallback(resolve("word_plain")),
    ]),
  };
};

const word_state = (token: string, extra: GrammarRule[] = []): GrammarState => ({
  rules: [match(WORD, token), ...extra, fallback(leave())],
});

const probe = (fallback_state: string, rules: GrammarRule[]): GrammarState => ({
  mode: "probe",
  fallback: fallback_state,
  rules,
});

export default define_grammar({
  name: "tla",
  states: {
    // looks for a module header once, so text before it can stay plain
    start: { rules: [fallback(goto("header_probe"))] },
    header_probe: probe("fragment", [on("----", goto("header_probe_dashes"))]),
    header_probe_dashes: probe("fragment", [
      on("-"),
      on(BLANK),
      word_on(["MODULE"], goto("outside")),
      fallback(goto("header_probe")),
    ]),

    // text outside any module, SANY reads only the module
    outside: { rules: [on("----", enter("outside_probe"))] },
    outside_probe: probe("outside_dashes", [
      on("-"),
      on(BLANK),
      word_on(["MODULE"], enter("header")),
      fallback(enter("outside_dashes")),
    ]),
    outside_dashes: { rules: [on("-"), fallback(leave())] },
    header: {
      rules: [
        match("-", TOKENS.comment),
        on(BLANK),
        keyword(["MODULE"], goto("module_name")),
        fallback(goto("module")),
      ],
    },

    fragment: module_body(match("====", TOKENS.comment, enter("equals"))),
    module: module_body(match("====", TOKENS.comment, goto("equals"))),
    equals: { rules: [match("=", TOKENS.comment), fallback(leave())] },

    dashes: {
      rules: [
        match("-", TOKENS.comment),
        on(BLANK, goto("dashes_gap")),
        keyword(["MODULE"], goto("module_name")),
        fallback(leave()),
      ],
    },
    dashes_gap: {
      rules: [on(BLANK), keyword(["MODULE"], goto("module_name")), fallback(leave())],
    },
    module_name: {
      rules: [
        on(BLANK),
        match(WORD, TOKENS.namespace, goto("module_name_rest")),
        fallback(goto("module")),
      ],
    },
    module_name_rest: {
      rules: [match(WORD, TOKENS.namespace), fallback(goto("module_tail"))],
    },
    module_tail: {
      rules: [on(BLANK), match("-", TOKENS.comment), fallback(goto("module"))],
    },

    line_comment: { rules: [on(LINE_END, leave()), fallback({ token: TOKENS.comment })] },
    block_comment: {
      rules: [
        match("*)", TOKENS.comment, leave()),
        match("(*", TOKENS.comment, enter("block_comment")),
        fallback({ token: TOKENS.comment }),
      ],
    },
    // plus cal opens on the comment's first line
    block_comment_first: {
      rules: [
        match("*)", TOKENS.comment, leave()),
        match("(*", TOKENS.comment, enter("block_comment")),
        match(LINE_END, TOKENS.comment, goto("block_comment")),
        keyword(["--algorithm"], goto("pluscal")),
        on("--fair", enter("fair_probe")),
        fallback({ token: TOKENS.comment }),
      ],
    },
    fair_probe: probe("fair_comment", [
      on(BLANK),
      word_on(["algorithm"], goto("pluscal_fair")),
      fallback(goto("fair_comment")),
    ]),
    fair_comment: { rules: [match("--fair", TOKENS.comment, goto("block_comment_first"))] },
    pluscal_fair: {
      rules: [match("--fair", TOKENS.keyword), on(BLANK), keyword(["algorithm"], goto("pluscal"))],
    },

    pluscal: {
      rules: [
        match("*)", TOKENS.comment, leave()),
        on(LINE_END, goto("pluscal_line")),
        keyword(PLUSCAL_KEYWORDS),
        ...EXPRESSION,
      ],
    },
    pluscal_line: {
      rules: [on(SPACE), on(START, enter("label_probe")), fallback(goto("pluscal"))],
    },
    label_probe: probe("pluscal", [
      on(WORD),
      on(":=", goto("pluscal")),
      on(":", goto("label")),
      fallback(goto("pluscal")),
    ]),
    label: {
      rules: [match(WORD, TOKENS.label), match(":", TOKENS.label, goto("pluscal"))],
    },

    string: {
      rules: [
        match('"', TOKENS.string, leave()),
        match("\\", TOKENS.string_escape, enter("string_escape")),
        on(LINE_END, leave()),
        fallback({ token: TOKENS.string }),
      ],
    },
    string_escape: {
      rules: [on(LINE_END, leave()), fallback({ token: TOKENS.string_escape, ...leave() })],
    },

    number_probe: probe("number", [
      on(DIGIT),
      on(["_", LETTER], goto("word_probe")),
      fallback(enter("number")),
    ]),
    number: {
      rules: [
        match(DIGIT, TOKENS.number),
        on("..", leave()),
        match(".", TOKENS.number, goto("number_fraction")),
        fallback(leave()),
      ],
    },
    number_fraction: { rules: [match(DIGIT, TOKENS.number), fallback(leave())] },
    number_binary: { rules: [match(["0", "1"], TOKENS.number), fallback(leave())] },
    number_octal: { rules: [match(range([["0", "7"]]), TOKENS.number), fallback(leave())] },
    number_hex: { rules: [match(HEX, TOKENS.number), fallback(leave())] },

    backslash_word: { rules: [match(LETTER, TOKENS.operator), fallback(leave())] },
    // the subscript after `WF_` is a name or a tuple, never an operator applied
    fairness: { rules: [on(START, goto("fairness_probe")), fallback(leave())] },
    fairness_probe: probe("fairness_word", [
      on(WORD),
      on("!", goto("word_namespace")),
      fallback(goto("fairness_word")),
    ]),
    fairness_word: word_state(TOKENS.identifier),

    ...word_probes("word", enter),
    ...word_probes("field", goto),
    field_start: {
      rules: [
        on(SPACE),
        ...COMMENTS,
        word_on([...KEYWORDS, ...PLUSCAL_KEYWORDS, "TRUE", "FALSE"], leave()),
        on(["WF_", "SF_"], leave()),
        on(START, goto("field_probe")),
        fallback(leave()),
      ],
    },
    infix_definition: {
      rules: [match(WORD, TOKENS.parameter), on(BLANK), fallback(goto("infix_operator"))],
    },
    infix_operator: {
      rules: [
        match(PAREN_OPERATORS, TOKENS.function, goto("infix_right")),
        match("\\", TOKENS.function, goto("infix_operator_name")),
        match(INFIX_SYMBOLS, TOKENS.function, goto("infix_operator_symbols")),
        fallback(goto("infix_right")),
      ],
    },
    infix_operator_name: {
      rules: [match([LETTER, ...INFIX_SYMBOLS], TOKENS.function), fallback(goto("infix_right"))],
    },
    infix_operator_symbols: {
      rules: [match(INFIX_SYMBOLS, TOKENS.function), fallback(goto("infix_right"))],
    },
    infix_right: { rules: [on(BLANK), match(WORD, TOKENS.parameter), fallback(leave())] },
    postfix_definition: {
      rules: [match(WORD, TOKENS.parameter), on(BLANK), match(POSTFIX, TOKENS.function, leave())],
    },
    word_plain: word_state(TOKENS.identifier),
    word_function: word_state(TOKENS.function),
    word_property: word_state(TOKENS.property),
    word_variable: word_state(TOKENS.variable, [match("'", TOKENS.variable, leave())]),
    word_namespace: word_state(TOKENS.namespace, [
      on(BLANK),
      match("!", TOKENS.namespace, leave()),
    ]),

    // proof step names, `<1>`, `<2>3`, `<1>a`
    step_probe: probe("less", [on(DIGIT), on(">", enter("step")), fallback(enter("less"))]),
    less: { rules: [match("<", TOKENS.operator, leave())] },
    step: {
      rules: [
        match(["<", ...DIGIT_CHARS], TOKENS.label),
        match(">", TOKENS.label, goto("step_name")),
      ],
    },
    step_name: { rules: [match(WORD, TOKENS.label), fallback(leave())] },

    // `![i]` and `!.f` in EXCEPT stand for the old value's parts
    bang_probe: probe("bang", [on(["[", "."], enter("bang_except")), fallback(enter("bang"))]),
    bang_except: { rules: [match("!", TOKENS.variable, leave())] },
    bang: { rules: [match("!", TOKENS.operator, leave())] },

    // `[A]_v` reads as one operator
    bracket_probe: probe("bracket", [
      on(["[", '"', "\\*", "(*", ...LINE_END], enter("bracket")),
      on("]_", goto("action_probe")),
      on("]", enter("bracket")),
    ]),
    action_probe: probe("bracket", [on(WORD, enter("action")), fallback(enter("bracket"))]),
    bracket: { rules: [match("[", TOKENS.punctuation, goto("field_start"))] },
    action: {
      rules: [
        match("]_", TOKENS.operator, goto("action_subscript")),
        fallback({ token: TOKENS.operator }),
      ],
    },
    action_subscript: { rules: [match(WORD, TOKENS.operator), fallback(leave())] },
  },
});
