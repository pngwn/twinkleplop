/*
 * scope, TLA+ modules and fragments (.tla) as SANY reads them, with PlusCal
 * algorithms where the translator finds them. Where the TLA+ grammar, SANY
 * or the PlusCal manual decide a case, this grammar follows them
 *
 * modules
 *   - when the input has a `---- MODULE Name ----` header, text before it and
 *     after the module's closing `====` is plain, as SANY ignores it, and a
 *     later header opens the next module of a monolith file, as TLC reads it.
 *     tokenize in index.ts blanks the text before the first header, as only
 *     a read to the end of the input tells it from a fragment
 *   - a header has only spaces between its dashes and MODULE (BEGIN_MODULE),
 *     and the token ends at MODULE, so a name may follow with no space
 *   - input without a header is read as module body, so a fragment highlights
 *   - modules nest, each `====` closes the innermost one
 *   - comments may come before the module name and the dashes after it, as
 *     SANY skips them between any two tokens
 *   - a run of four or more dashes is a separator and styles as a comment
 *
 * names
 *   - `Name ==` and `Name ≜` define, `Name(` applies, both style as function,
 *     as does `f` in `f[x \in S] ==` when the brackets hold no other bracket.
 *     line ends and comments may come before the `==`
 *   - `Name == INSTANCE` and `Name(x) == INSTANCE`, as both define an instance
 *     (ModuleDefinition), also with line ends and comments before INSTANCE,
 *     `x'` and `@` as variable, `field |->` and `field :` after `[` or `,`
 *     as property
 *   - `M!Op` and `I(x)!Op` style `M`, `I` and the `!` as namespace, also with
 *     line ends and comments around the `!`, as SANY's NoOpExtension reads
 *     them as tokens. `Op!1` selects a subexpression and keeps `Op` plain
 *   - `Name ::` and `Name(x) ::` style the name as label, a TLA+2 label, as
 *     `::` follows nothing else
 *   - `WF_` and `SF_` are keywords and the subscript after them a plain name,
 *     also after an instance prefix, as `v` in `WF_M!v(A)`
 *   - `BOOLEAN` and `STRING` are built-in constants, `TRUE` and `FALSE` boolean
 *   - an operator definition is `a op b ==`, `-. a ==` or `a op ==`, with an
 *     operator a module may define (SANY's operator table less its built-ins),
 *     the operator styles as function and its operands as parameter, and the
 *     definition may run over several lines
 *   - `]_` and `>>_` are operators, as SANY reads them, so the action and
 *     subscript of `[A]_v` and `<<A>>_v` style as code
 *   - the names a quantifier, `PICK` or `LAMBDA` binds stay plain
 *   - a `!` with no name after it is punctuation, an EXCEPT path marker or a
 *     selector
 *   - proof step names like `<1>2`, `<1>2.`, `<1>.` and `<*>` style as label,
 *     the dots after one are part of SANY's step token. an algorithm has no
 *     proofs, so there they are operators and numbers
 *
 * literals
 *   - strings end at their quote or at the line end, and only SANY's escapes
 *     `\n \t \r \f \\ \"` style as escape
 *   - numbers are decimal, with a fraction, or `\b`, `\o`, `\h` based, so
 *     `\hff` is a number as no operator name starts with `\h`
 *   - block comments nest, `\*` comments end at the line end
 *
 * plus cal
 *   - starts at `--algorithm`, or `--fair` and then `algorithm`, anywhere in
 *     a block comment, as the translator searches for them, and ends at
 *     `end algorithm` or the brace that closes its body, the rest of the
 *     comment is comment. a `*)` before that end closes both, also inside a
 *     string or a `\*` comment and after `^` or `\`, as SANY reads the
 *     comment that holds the algorithm, counting only `(*` and `*)`, and the
 *     translator finds that comment's end the same way. every look-ahead in
 *     an algorithm stops there too
 *   - a label is a name and `:` (with `+` or `-` after it) where a statement
 *     starts: at a line start, after `;`, `{`, `}` (also one that closes a
 *     block), `)` or a keyword that opens a statement, and not when a bound
 *     like `x \in` follows the `:`
 *
 * limitations
 *   - names are not resolved, so `f` in a definition `f[x] ==` whose
 *     brackets hold another bracket styles as a plain identifier, and `Op`
 *     in `Op!lab` and `F` in `F(x)!lab`, which select a label, as namespace
 *   - the scans for `)` and `]` skip no strings or comments, so `f` in
 *     `f[x (* ] *)] == 1` stays plain and `I` in `I(")") == INSTANCE M`
 *     styles as function
 *   - the translator reads only a file's first algorithm, here every comment
 *     with `--algorithm` styles as one
 *   - an algorithm ends where SANY ends its comment, but the translator reads
 *     its tokens with `(*` and `*)` in strings and the rest of a line after
 *     `\*` left out, so inside `x := "(*"; \* *)` or a `\* (* old` closed by
 *     a later `\* *)` the styling differs from what the translator compiles
 *   - while core's state stack is fixed at 256 states, a block comment keeps
 *     its depth up to 256 open `(*` in a fragment (255 inside an algorithm,
 *     254 braces), one fewer for each enclosing module. past that its first
 *     `*)` ends it: the pop lands in no defined state, which core reads with
 *     the start state's character table and none of its multi-character
 *     patterns, so the next ASCII character that is not a space goes to the
 *     fragment state and the rest reads as code, still in linear time. a core
 *     whose stack grows keeps a comment's depth at any depth
 *   - the compiled grammar alone reads text before a header as code
 *   - tokenize takes the first four or more dashes, spaces and `MODULE` as
 *     the header wherever they are, also inside a string or a comment, so
 *     the text before `---- MODULE M` in `x == "---- MODULE M"` reads as
 *     text SANY skips
 *   - a look-ahead passes comments one deep, as a deeper nest is rare and
 *     each level costs every comment-passing look-ahead its own states, so
 *     `A` in `A == (* (* c *) *) INSTANCE M` styles as function, and `M` in
 *     `M (* (* c *) *) ! Op` stays plain while the `!`, which looks ahead
 *     only to the name after it, styles as namespace. it passes
 *     parameters nested one level, so `I` in `I(F(G(_))) == INSTANCE M` does too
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
const DIGIT_CHARS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
const DEFINE = ["==", "≜"];
// SANY's postfix operators that a module can define, `'` is built in
const POSTFIX = ["^+", "^*", "^#", "⁺"];
// SANY's infix operators less its built-ins (`=`, `#`, `/\`, `\in`, `\cup`,
// `\cdot`, `~>`, `-+->` and the rest), the ones a module can define
const INFIX = [
  "!!",
  "##",
  "$",
  "$$",
  "%",
  "%%",
  "&",
  "&&",
  "(+)",
  "(-)",
  "(.)",
  "(/)",
  "(\\X)",
  "*",
  "**",
  "+",
  "++",
  "-",
  "--",
  "-|",
  "..",
  "...",
  "/",
  "//",
  "::=",
  ":=",
  ":>",
  "<",
  "<:",
  "<=",
  "=<",
  "=|",
  ">",
  ">=",
  "??",
  "@@",
  "^",
  "^^",
  "|",
  "|-",
  "|=",
  "||",
];
const INFIX_NAMES = [
  "approx",
  "asymp",
  "bigcirc",
  "bullet",
  "circ",
  "cong",
  "div",
  "doteq",
  "geq",
  "gg",
  "leq",
  "ll",
  "o",
  "odot",
  "ominus",
  "oplus",
  "oslash",
  "otimes",
  "prec",
  "preceq",
  "propto",
  "sim",
  "simeq",
  "sqcap",
  "sqcup",
  "sqsubset",
  "sqsubseteq",
  "sqsupset",
  "sqsupseteq",
  "star",
  "subset",
  "succ",
  "succeq",
  "supset",
  "supseteq",
  "uplus",
  "wr",
].map((name) => `\\${name}`);
const INFIX_UNICODE = "≈≍◯●∘≅÷≐≥≫≤≪⊙⊖⊕⊘⊗≺⪯∝∼≃⊓⊔⊏⊑⊐⊒⋆⊂≻⪰⊃⊇⊎≀‥…‼⁇‖⊢⊨⊣⫤≔⩴";
// a quantifier, PICK and LAMBDA bind a list of plain names
const QUANTIFIERS = ["\\A", "\\E", "\\AA", "\\EE", "\\forall", "\\exists", "∀", "∃"];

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
  "ACTIONS",
  "TEMPORALS",
  "MODULE",
];
// SANY's built-in constants that are not booleans
const CONSTANTS = ["BOOLEAN", "STRING"];
// words that cannot name an operand
const RESERVED = [...KEYWORDS, "TRUE", "FALSE", ...CONSTANTS];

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
  "skip",
  "then",
  "variable",
  "variables",
  "when",
  "while",
  "with",
];

// SANY's unicode operator tokens, less the quantifiers, `⟨` and `⟩`
const UNICODE_OPERATORS = "¬×÷‖‥…‼⁇⁺←→↝↦⇒⇔⇸∈∉∘∝∧∨∩∪∷∼≀≃≅≈≍≐≔≜≠≡≤≥≪≫≺≻⊂⊃⊆⊇⊎⊏⊐⊑⊒⊓⊔⊕⊖⊗⊘⊙⊢⊣⊨⋅⋆□◇●◯⩴⪯⪰⫤";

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
  "]_",
  ">>_",
  "::",
];

// a rule that matches a word only when no word character follows, without a token
const word_on = (words: string[], transition: Partial<GrammarRule>): GrammarRule => ({
  ...on(words, transition),
  boundary: true,
});

// `p` names the plus cal states, where `*)` ends the comment that holds the
// algorithm even inside a string or a `\*` comment, as SANY ends a comment
// at its first unnested `*)`
type Context = "" | "pluscal_";

// every plus cal state that is not a look-ahead reads comments with these, so
// each one, from the first, unwinds to the state that holds the algorithm at
// `*)` and `\*)`, which closes the comment there
const comments = (p: Context) => [
  ...(p ? [on(["*)", "\\*)"], leave())] : []),
  match("\\*", TOKENS.comment, enter(`${p}line_comment`)),
  match("(*", TOKENS.comment, enter(p ? "pluscal_comment" : "block_comment")),
];
const COMMENTS = comments("");
const contexts = (states: (p: Context) => Record<string, GrammarState>) => ({
  ...states(""),
  ...states("pluscal_"),
});

// SANY's escapes, any other backslash is a plain character of the string
const ESCAPES = ["\\n", "\\t", "\\r", "\\f", "\\\\", '\\"'];

const numbers = (p: Context) => [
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
  on(DIGIT, enter(`${p}number_probe`)),
];

// shared by module bodies, fragments and plus cal
const expression = (p: Context): GrammarRule[] => [
  on(SPACE),
  ...comments(p),
  match('"', TOKENS.string, enter(`${p}string`)),
  keyword(["PICK", "LAMBDA"], enter(`${p}bound_names`)),
  keyword(["TRUE", "FALSE"], {}, TOKENS.boolean),
  keyword(CONSTANTS, {}, TOKENS.constant),
  keyword(["EXTENDS"], enter(`${p}extends_names`)),
  keyword(["INSTANCE"], enter(`${p}instance_name`)),
  keyword(KEYWORDS),
  match(["WF_", "SF_"], TOKENS.keyword, enter(`${p}fairness`)),
  ...numbers(p),
  on(LETTER, enter(`${p}word_probe`)),
  on("_", enter(`${p}run_probe`)),
  match(QUANTIFIERS, TOKENS.operator, enter(`${p}bound_names`)),
  match("\\", TOKENS.operator, enter("backslash_word")),
  on("-.", enter(`${p}prefix_operand_probe`)),
  match("[", TOKENS.punctuation, enter(`${p}field_start`)),
  on("!", enter(`${p}bang_probe`)),
  match("@", TOKENS.variable),
  // PlusCal has no proofs, so no step names, and `<*>*)` closes the comment
  ...(p
    ? []
    : [match(["<*>", "<+>"], TOKENS.label, enter("implicit_step")), on("<", enter("step_probe"))]),
  on("⟩", enter("angle_probe")),
  match(OPERATORS, TOKENS.operator),
  match(char_ranges(UNICODE_OPERATORS), TOKENS.operator),
  match(",", TOKENS.punctuation, enter(`${p}field_start`)),
  match(":", TOKENS.operator),
  match(["<<", ">>", "(", ")", "]", "{", "}", ";", ".", "⟨"], TOKENS.punctuation),
];

// `----` starts a separator, or a module header when MODULE follows
const SEPARATOR = match("----", TOKENS.comment, enter("dashes"));

const module_body = (footer: GrammarRule): GrammarState => ({
  rules: [SEPARATOR, footer, ...expression("")],
});

// how deep the comments a look-ahead passes may nest
const COMMENT_DEPTH = 1;

// a look-ahead passes comments as SANY does between any two tokens. each
// state that reads past them has its own comment states, one per depth, that
// go back to it, a comment nested deeper ends the look-ahead with `resolve`.
// they never pop, as past a fixed stack of 256 states a pop would land in no
// state, which core reads with state 0's character table, so the same
// look-ahead could start again at the same place. in an algorithm (`p`) the
// first `*)` that closes no comment the look-ahead opened ends the comment
// that holds the algorithm, also in a `\*` comment, so it ends the look-ahead
// too, and a `(*` in a `\*` comment nests, as in pluscal_line_comment
const comment_probe = (
  name: string,
  fallback_state: string,
  resolve: Resolve,
  rules: GrammarRule[],
  p: Context = "",
): Record<string, GrammarState> => {
  const end = resolve(fallback_state);
  const depths = (base: string) =>
    Object.fromEntries(
      Array.from({ length: COMMENT_DEPTH }, (_, i) => [
        `${base}_${i + 1}`,
        probe(fallback_state, [
          on("*)", goto(i ? `${base}_${i}` : base)),
          on("(*", i + 1 < COMMENT_DEPTH ? goto(`${base}_${i + 2}`) : end),
        ]),
      ]),
    );
  const line = `${name}_line`;
  return {
    [name]: probe(fallback_state, [
      ...(p ? [on(["*)", "\\*)"], end)] : []),
      on("\\*", goto(line)),
      on("(*", goto(`${name}_1`)),
      ...rules,
    ]),
    // goto on one character does not consume it, the line end is read as space
    [line]: probe(
      fallback_state,
      p
        ? [on("*)", end), on("(*", goto(`${line}_1`)), on(LINE_END, goto(name))]
        : [on(LINE_END, goto(name))],
    ),
    ...depths(name),
    ...(p ? depths(line) : {}),
  };
};

type Resolve = (state: string) => Partial<GrammarRule>;

// a probe that reads `op b ==` after a word, or `b ==` after a prefix operator,
// past comments
const operand_probes = (
  name: string,
  resolve: Resolve,
  no: string,
  yes: string,
  p: Context,
): Record<string, GrammarState> => {
  const end = [on("====", resolve(no)), on(DEFINE, resolve(yes)), fallback(resolve(no))];
  return {
    ...comment_probe(
      `${name}_operand_probe`,
      no,
      resolve,
      [
        on(SPACE),
        word_on(RESERVED, resolve(no)),
        on(["WF_", "SF_"], resolve(no)),
        on(START, goto(`${name}_operand_word_probe`)),
        fallback(resolve(no)),
      ],
      p,
    ),
    [`${name}_operand_word_probe`]: probe(no, [
      on(WORD),
      fallback(goto(`${name}_operand_end_probe`)),
    ]),
    ...comment_probe(`${name}_operand_end_probe`, no, resolve, [on(SPACE), ...end], p),
  };
};

// a probe that reads past `!` for the name SANY's NoOpExtension reads after it,
// past line ends and comments, `Op!1` selects a subexpression and names none
const bang_probes = (
  name: string,
  resolve: Resolve,
  no: string,
  yes: string,
  p: Context,
): Record<string, GrammarState> => {
  const name_rules = [on(LETTER, resolve(yes)), fallback(resolve(no))];
  return {
    ...comment_probe(
      name,
      no,
      resolve,
      [on(SPACE), on(["_", DIGIT], goto(`${name}_run`)), ...name_rules],
      p,
    ),
    [`${name}_run`]: probe(no, [on(["_", DIGIT]), ...name_rules]),
  };
};

// the word's kind depends on what follows it, so a probe reads ahead first.
// a field probe runs where a record field can start, after `[` or `,`, and
// replaces that position's state instead of returning to it
const word_probes = (
  kind: "word" | "field",
  resolve: Resolve,
  p: Context,
): Record<string, GrammarState> => {
  const name = `${p}${kind}`;
  // a scan that skips all but brackets ends where the text it reads ends: at the
  // close of the comment that holds an algorithm, or at the module's footer
  const close = (state: string) => [on(p ? "*)" : "====", resolve(state))];
  const followers = [
    on(SPACE),
    on("(", enter(`${name}_paren_probe`)),
    on("====", resolve("word_plain")),
    // enter, as a sideways move on one character (`≜`) does not consume it
    on(DEFINE, enter(`${name}_definition_probe`)),
    on("!", enter(`${name}_namespace_probe`)),
    on("[", enter(`${name}_bracket_probe`)),
    // a TLA+2 label, `::` follows nothing else
    on(["::", "∷"], resolve("word_label")),
    ...(kind === "field"
      ? [on(["|->", "↦"], resolve("word_property")), on(":", resolve("word_property"))]
      : []),
    // enter, as a sideways move on one character does not consume it
    on(POSTFIX, enter(`${name}_postfix_probe`)),
    on(INFIX, enter(`${name}_infix_operand_probe`)),
    word_on(INFIX_NAMES, enter(`${name}_infix_operand_probe`)),
    on(char_ranges(INFIX_UNICODE), enter(`${name}_infix_operand_probe`)),
    fallback(resolve("word_plain")),
  ];
  return {
    [`${name}_probe`]: probe("word_plain", [
      on(WORD),
      on("'", resolve("word_variable")),
      fallback(goto(`${name}_gap_probe`)),
    ]),
    ...comment_probe(`${name}_gap_probe`, "word_plain", resolve, followers, p),
    // `M == INSTANCE N` names an instance, past line ends and comments
    ...comment_probe(
      `${name}_definition_probe`,
      "word_function",
      resolve,
      [
        on(SPACE),
        word_on(["INSTANCE"], resolve("word_namespace")),
        fallback(resolve("word_function")),
      ],
      p,
    ),
    // `I(x) == INSTANCE M` defines an instance as `M == INSTANCE N` does
    // (ModuleDefinition), `P(x) ::` is a label, the parameters nest one level for `F(_, _)`, and
    // the scan stops at a deeper `(` so it stays linear
    [`${name}_paren_probe`]: probe("word_function", [
      ...close("word_function"),
      on(")", enter(`${name}_paren_close`)),
      on("(", enter(`${name}_paren_inner`)),
    ]),
    [`${name}_paren_inner`]: probe("word_function", [
      ...close("word_function"),
      on(")", enter(`${name}_paren_probe`)),
      on("(", resolve("word_function")),
    ]),
    ...comment_probe(
      `${name}_paren_close`,
      "word_function",
      resolve,
      [
        on(SPACE),
        on("====", resolve("word_function")),
        on(DEFINE, enter(`${name}_definition_probe`)),
        // `::=` is one operator token, as SANY reads the longest
        on("::=", resolve("word_function")),
        on(["::", "∷"], resolve("word_label")),
        on("!", enter(`${name}_paren_namespace_probe`)),
        fallback(resolve("word_function")),
      ],
      p,
    ),
    // `I(x)!Op` names an instance with arguments (IdPrefixElement), `F(x)!1`
    // selects a subexpression
    ...bang_probes(`${name}_paren_namespace_probe`, resolve, "word_function", "word_namespace", p),
    // `f[x \in S] ==` defines f, the scan stops at any other bracket so it stays
    // linear, `[]` is the box operator and no bracket
    [`${name}_bracket_probe`]: probe("word_plain", [
      ...close("word_plain"),
      on("[]"),
      on("]", enter(`${name}_bracket_close`)),
      on("[", resolve("word_plain")),
    ]),
    ...comment_probe(
      `${name}_bracket_close`,
      "word_plain",
      resolve,
      [
        on(SPACE),
        on("====", resolve("word_plain")),
        on(DEFINE, resolve("word_function")),
        fallback(resolve("word_plain")),
      ],
      p,
    ),
    // `M!Op` names a module, `Op!1` selects a subexpression of an operator
    ...bang_probes(`${name}_namespace_probe`, resolve, "word_plain", "word_namespace", p),
    // `x^+ ==` defines a postfix operator
    ...comment_probe(
      `${name}_postfix_probe`,
      "word_plain",
      resolve,
      [
        on(SPACE),
        on("====", resolve("word_plain")),
        on(DEFINE, resolve(`${p}postfix_definition`)),
        fallback(resolve("word_plain")),
      ],
      p,
    ),
    // `a \oplus b ==` defines an infix operator
    ...operand_probes(`${name}_infix`, resolve, "word_plain", `${p}infix_definition`, p),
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

// a label is `name :` where a statement starts, `yes` and `no` resolve the probe.
// `{ x : x \in S }` maps a set, as a statement never starts with a bound
// at the input's end, `before` and `after` are where a probe goes that has not
// or has read the colon, and each consumes, so the statement cannot probe again
const label_probes = (
  name: string,
  yes: Partial<GrammarRule>,
  no: Partial<GrammarRule>,
  [before, after]: [string, string],
): Record<string, GrammarState> => {
  const colon = [
    on([":=", "::", "::=", ":>"], no),
    // enter, as a sideways move on one character does not consume it
    on(":", enter(`${name}_label_next_probe`)),
    fallback(no),
  ];
  const bound = [word_on(["\\in"], no), on("∈", no), fallback(yes)];
  return {
    [`${name}_label_probe`]: probe(before, [
      on(WORD),
      on(BLANK, goto(`${name}_label_gap_probe`)),
      ...colon,
    ]),
    [`${name}_label_gap_probe`]: probe(before, [on(BLANK), ...colon]),
    [`${name}_label_next_probe`]: probe(after, [
      on(["+", "-"]),
      on(SPACE),
      on(["<<", "⟨"], no),
      on(START, goto(`${name}_label_bound_probe`)),
      fallback(yes),
    ]),
    [`${name}_label_bound_probe`]: probe(after, [
      on(WORD),
      on(BLANK, goto(`${name}_label_bound_gap_probe`)),
      ...bound,
    ]),
    [`${name}_label_bound_gap_probe`]: probe(after, [on(BLANK), ...bound]),
  };
};

// statements in every block of an algorithm
const PLUSCAL_BODY: GrammarRule[] = [
  on(LINE_END, enter("pluscal_statement")),
  match([";", ")"], TOKENS.punctuation, enter("pluscal_statement")),
  keyword(["begin", "do", "then", "else", "either", "or"], enter("pluscal_statement")),
  on("{", enter("brace_probe")),
  // the `*` of `^*)` closes the comment
  on("^*)", enter("pluscal_caret_probe")),
  keyword(PLUSCAL_KEYWORDS),
  ...expression("pluscal_"),
];

export default define_grammar({
  name: "tla",
  states: {
    // tokenize hands over the input from its first module header on
    // (module_start in index.ts), so the start reads one dash group at most.
    // a pop past a fixed stack of 256 states lands in no defined state, which
    // core reads with this state's character table but none of its
    // multi-character patterns, so it reads on as code
    start: { rules: [on(SPACE), on("----", goto("start_probe")), fallback(goto("fragment"))] },
    // BEGIN_MODULE allows only spaces between the dashes and MODULE, and ends there
    start_probe: probe("fragment", [
      on("-"),
      on(" ", goto("start_gap_probe")),
      on("MODULE", goto("outside")),
      fallback(goto("fragment")),
    ]),
    start_gap_probe: probe("fragment", [
      on(" "),
      on("MODULE", goto("outside")),
      fallback(goto("fragment")),
    ]),

    // text outside any module. SANY reads one module per parse, and TLC reads
    // each module after the first in a monolith file as its own parse
    // a probe reads one group of dashes and the spaces after it, which
    // outside_dashes and outside then consume, so no other probe reads them
    outside: { rules: [on("----", enter("outside_probe"))] },
    outside_probe: probe("outside_dashes", [
      on("-"),
      on(" ", goto("outside_gap_probe")),
      on("MODULE", enter("header")),
      fallback(enter("outside_dashes")),
    ]),
    outside_gap_probe: probe("outside_dashes", [
      on(" "),
      on("MODULE", enter("header")),
      fallback(enter("outside_dashes")),
    ]),
    outside_dashes: { rules: [on("-"), fallback(leave())] },
    header: {
      rules: [
        match("-", TOKENS.comment),
        on(" "),
        match("MODULE", TOKENS.keyword, goto("module_name")),
        fallback(goto("module")),
      ],
    },

    fragment: module_body(match("====", TOKENS.comment, enter("equals"))),
    module: module_body(match("====", TOKENS.comment, goto("equals"))),
    equals: { rules: [match("=", TOKENS.comment), fallback(leave())] },

    dashes: {
      rules: [
        match("-", TOKENS.comment),
        on(" ", goto("dashes_gap")),
        match("MODULE", TOKENS.keyword, goto("module_name")),
        fallback(leave()),
      ],
    },
    dashes_gap: {
      rules: [on(" "), match("MODULE", TOKENS.keyword, goto("module_name")), fallback(leave())],
    },
    // SANY skips line ends and comments before the name and reads `----` and
    // any dashes after it
    module_name: {
      rules: [
        on(SPACE),
        ...COMMENTS,
        match(WORD, TOKENS.namespace, goto("module_name_rest")),
        fallback(goto("module")),
      ],
    },
    module_name_rest: {
      rules: [match(WORD, TOKENS.namespace), fallback(goto("module_tail"))],
    },
    module_tail: {
      rules: [
        on(SPACE),
        ...COMMENTS,
        match("----", TOKENS.comment, goto("module_dashes")),
        fallback(goto("module")),
      ],
    },
    module_dashes: { rules: [match("-", TOKENS.comment), fallback(goto("module"))] },

    line_comment: { rules: [on(LINE_END, leave()), fallback({ token: TOKENS.comment })] },
    // the translator takes the first `--algorithm` or `--fair` it finds, on any line
    block_comment: {
      rules: [
        match("*)", TOKENS.comment, leave()),
        match("(*", TOKENS.comment, enter("block_comment")),
        match("--algorithm", TOKENS.keyword, goto("pluscal_head")),
        on("--fair", enter("fair_probe")),
        fallback({ token: TOKENS.comment }),
      ],
    },
    // `--fair` opens an algorithm only when `algorithm` is the next token
    fair_probe: probe("fair_comment", [
      on(SPACE),
      word_on(["algorithm"], goto("pluscal_fair")),
      fallback(enter("fair_comment")),
    ]),
    fair_comment: { rules: [match("--fair", TOKENS.comment, leave())] },
    pluscal_fair: {
      rules: [
        match("--fair", TOKENS.keyword),
        on(SPACE),
        keyword(["algorithm"], goto("pluscal_head")),
      ],
    },

    // the algorithm's name, then `{` for the C syntax or anything else for the P syntax
    // in an algorithm comments nest and hold no algorithm, and `*)` in a
    // string or a `\*` comment ends the comment around it, `\*)` too
    pluscal_comment: {
      rules: [
        match("*)", TOKENS.comment, leave()),
        match("(*", TOKENS.comment, enter("pluscal_comment")),
        fallback({ token: TOKENS.comment }),
      ],
    },
    pluscal_line_comment: {
      rules: [
        on(LINE_END, leave()),
        on("*)", leave()),
        match("(*", TOKENS.comment, enter("pluscal_comment")),
        fallback({ token: TOKENS.comment }),
      ],
    },
    pluscal_string: {
      rules: [
        match('"', TOKENS.string, leave()),
        match(ESCAPES, TOKENS.string_escape),
        on(LINE_END, leave()),
        on("*)", leave()),
        match("(*", TOKENS.comment, enter("pluscal_comment")),
        fallback({ token: TOKENS.string }),
      ],
    },

    pluscal_head: {
      rules: [
        match(["*)", "\\*)"], TOKENS.comment, leave()),
        on(SPACE),
        ...comments("pluscal_"),
        match(WORD, TOKENS.identifier, goto("pluscal_name")),
        fallback(goto("pluscal_p")),
      ],
    },
    pluscal_name: { rules: [match(WORD, TOKENS.identifier), fallback(goto("pluscal_named"))] },
    pluscal_named: {
      rules: [
        match(["*)", "\\*)"], TOKENS.comment, leave()),
        on(SPACE),
        ...comments("pluscal_"),
        match("{", TOKENS.punctuation, goto("pluscal_c")),
        fallback(goto("pluscal_p")),
      ],
    },
    // an algorithm ends at `end algorithm` or its closing brace, the rest of the comment is comment
    pluscal_p: {
      rules: [
        match(["*)", "\\*)"], TOKENS.comment, leave()),
        word_on(["end"], enter("pluscal_end_probe")),
        ...PLUSCAL_BODY,
      ],
    },
    // a look-ahead, as a move to a state that is not one consumes what it matched
    pluscal_caret_probe: probe("pluscal_caret", [fallback(enter("pluscal_caret"))]),
    pluscal_caret: { rules: [match("^", TOKENS.operator, leave())] },
    pluscal_end_probe: probe("pluscal_end_word", [
      on(SPACE),
      word_on(["algorithm"], goto("pluscal_end")),
      fallback(enter("pluscal_end_word")),
    ]),
    pluscal_end_word: { rules: [keyword(["end"], leave())] },
    pluscal_end: {
      rules: [keyword(["end"]), on(SPACE), keyword(["algorithm"], goto("block_comment"))],
    },
    pluscal_c: {
      rules: [
        match(["*)", "\\*)"], TOKENS.comment, leave()),
        match("}", TOKENS.punctuation, goto("block_comment")),
        ...PLUSCAL_BODY,
      ],
    },
    // braces nest, and the comment's close unwinds every open one. in the C
    // syntax a statement can follow `}` with no `;`, so a label can too
    pluscal_block: {
      rules: [match("}", TOKENS.punctuation, goto("pluscal_statement")), ...PLUSCAL_BODY],
    },

    // where a statement, and so a label, can start, returns to the block it is in
    pluscal_statement: {
      rules: [on(SPACE), on(START, goto("statement_label_probe")), fallback(leave())],
    },
    ...label_probes("statement", goto("label"), goto("statement_end"), ["statement_eof", "label"]),
    statement_end: { rules: [fallback(leave())] },
    statement_eof: {
      rules: [
        keyword(PLUSCAL_KEYWORDS, leave()),
        keyword(KEYWORDS, leave()),
        keyword(["TRUE", "FALSE"], leave(), TOKENS.boolean),
        keyword(CONSTANTS, leave(), TOKENS.constant),
        match(WORD, TOKENS.identifier),
        fallback(leave()),
      ],
    },
    label: {
      rules: [
        match(WORD, TOKENS.label),
        match(BLANK, TOKENS.label),
        match(":", TOKENS.label, goto("label_fairness")),
      ],
    },
    label_fairness: {
      rules: [match(["+", "-"], TOKENS.label, leave()), fallback(leave())],
    },
    // after `{` the probe reads the brace too, so the block can open under the label
    brace_probe: probe("brace", [
      on(SPACE),
      on(START, goto("brace_label_probe")),
      fallback(enter("brace")),
    ]),
    ...label_probes("brace", enter("brace_label"), enter("brace"), ["brace", "brace_label"]),
    brace: { rules: [match("{", TOKENS.punctuation, goto("pluscal_block"))] },
    brace_label: { rules: [match("{", TOKENS.punctuation, goto("brace_label_start"))] },
    brace_label_start: { rules: [on(SPACE), on(START, goto("brace_label_name"))] },
    brace_label_name: {
      rules: [
        match(WORD, TOKENS.label),
        match(BLANK, TOKENS.label),
        match(":", TOKENS.label, goto("brace_label_fairness")),
      ],
    },
    brace_label_fairness: {
      rules: [
        match(["+", "-"], TOKENS.label, goto("pluscal_block")),
        fallback(goto("pluscal_block")),
      ],
    },

    string: {
      rules: [
        match('"', TOKENS.string, leave()),
        match(ESCAPES, TOKENS.string_escape),
        on(LINE_END, leave()),
        fallback({ token: TOKENS.string }),
      ],
    },

    // a name needs a letter (CASE0, CASE1, CASEN), so `1_2` and `_2` are
    // numbers and `_` tokens
    run: {
      rules: [match(DIGIT, TOKENS.number), match("_", TOKENS.punctuation), fallback(leave())],
    },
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
    fairness_word: word_state(TOKENS.identifier),
    // `\A x, y :` binds names, the comma does not start a record field
    ...contexts((p) => ({
      // the subscript after `WF_` is a name or a tuple, never an operator applied
      [`${p}fairness`]: { rules: [on(START, goto(`${p}fairness_probe`)), fallback(leave())] },
      [`${p}fairness_probe`]: probe("fairness_word", [
        on(WORD),
        fallback(goto(`${p}fairness_gap_probe`)),
      ]),
      ...comment_probe(
        `${p}fairness_gap_probe`,
        "fairness_word",
        goto,
        [
          on(SPACE),
          on("!", enter(`${p}fairness_namespace_probe`)),
          fallback(goto("fairness_word")),
        ],
        p,
      ),
      ...bang_probes(
        `${p}fairness_namespace_probe`,
        goto,
        "fairness_word",
        `${p}fairness_namespace`,
        p,
      ),
      // SANY's FairnessExpr reads `M!v(A)` as the subscript `M!v` and the
      // action `A`, so the name after the prefix is the subscript's again
      [`${p}fairness_namespace`]: {
        rules: [match(WORD, TOKENS.namespace), fallback(goto(`${p}fairness_bang`))],
      },
      [`${p}fairness_bang`]: {
        rules: [
          on(SPACE),
          ...comments(p),
          match("!", TOKENS.namespace, goto(`${p}fairness_name`)),
          fallback(leave()),
        ],
      },
      [`${p}fairness_name`]: {
        rules: [
          on(SPACE),
          ...comments(p),
          on(START, goto(`${p}fairness_probe`)),
          fallback(leave()),
        ],
      },
      // `!` ends an instance prefix when a name follows it
      ...bang_probes(`${p}bang_probe`, enter, "bang_punctuation", "bang_namespace", p),
      [`${p}number_probe`]: probe("number", [
        on(DIGIT),
        on(LETTER, goto(`${p}word_probe`)),
        on("_", goto(`${p}run_probe`)),
        fallback(enter("number")),
      ]),
      [`${p}run_probe`]: probe("run", [
        on(["_", DIGIT]),
        on(LETTER, goto(`${p}word_probe`)),
        fallback(enter("run")),
      ]),
      [`${p}bound_names`]: {
        rules: [
          on(SPACE),
          ...comments(p),
          match(",", TOKENS.punctuation),
          on(LETTER, goto(`${p}bound_word`)),
          on(["_", DIGIT], goto(`${p}bound_run_probe`)),
          fallback(leave()),
        ],
      },
      [`${p}bound_word`]: {
        rules: [match(WORD, TOKENS.identifier), fallback(goto(`${p}bound_names`))],
      },
      // a run of digits and `_` names nothing, as a name needs a letter
      [`${p}bound_run_probe`]: probe("run", [
        on(["_", DIGIT]),
        on(LETTER, goto(`${p}bound_word`)),
        fallback(goto("run")),
      ]),
      [`${p}field_start`]: {
        rules: [
          on(SPACE),
          ...comments(p),
          word_on([...RESERVED, ...PLUSCAL_KEYWORDS], leave()),
          on(["WF_", "SF_"], leave()),
          on(LETTER, goto(`${p}field_probe`)),
          on("_", goto(`${p}field_run_probe`)),
          fallback(leave()),
        ],
      },
      // `EXTENDS A, B` and `INSTANCE M` name modules
      [`${p}extends_names`]: {
        rules: [
          on(SPACE),
          ...comments(p),
          word_on(RESERVED, leave()),
          on(LETTER, goto(`${p}extends_name`)),
          on(["_", DIGIT], goto(`${p}extends_run_probe`)),
          fallback(leave()),
        ],
      },
      [`${p}extends_run_probe`]: probe("run", [
        on(["_", DIGIT]),
        on(LETTER, goto(`${p}extends_name`)),
        fallback(goto("run")),
      ]),
      [`${p}extends_name`]: {
        rules: [match(WORD, TOKENS.namespace), fallback(goto(`${p}extends_next`))],
      },
      [`${p}extends_next`]: {
        rules: [
          on(SPACE),
          ...comments(p),
          match(",", TOKENS.punctuation, goto(`${p}extends_names`)),
          fallback(leave()),
        ],
      },
      [`${p}field_run_probe`]: probe("run", [
        on(["_", DIGIT]),
        on(LETTER, goto(`${p}field_probe`)),
        fallback(goto("run")),
      ]),
      ...word_probes("word", enter, p),
      ...word_probes("field", goto, p),
      [`${p}infix_definition`]: {
        rules: [
          match(WORD, TOKENS.parameter),
          on(SPACE),
          ...comments(p),
          match([...INFIX, ...INFIX_NAMES], TOKENS.function, goto(`${p}operand`)),
          match(char_ranges(INFIX_UNICODE), TOKENS.function, goto(`${p}operand`)),
        ],
      },
      [`${p}postfix_definition`]: {
        rules: [
          match(WORD, TOKENS.parameter),
          on(SPACE),
          ...comments(p),
          match(POSTFIX, TOKENS.function, leave()),
        ],
      },
      // `-. a ==` defines prefix minus, the one prefix operator a module can define
      ...operand_probes(`${p}prefix`, enter, "prefix_operator", `${p}prefix_definition`, p),
      [`${p}prefix_definition`]: {
        rules: [match("-.", TOKENS.function, goto(`${p}operand`))],
      },
      [`${p}operand`]: {
        rules: [on(SPACE), ...comments(p), match(WORD, TOKENS.parameter), fallback(leave())],
      },
      [`${p}instance_name`]: {
        rules: [
          on(SPACE),
          ...comments(p),
          word_on(RESERVED, leave()),
          on(LETTER, goto("instance_name_rest")),
          on(["_", DIGIT], goto("instance_run_probe")),
          fallback(leave()),
        ],
      },
    })),

    instance_name_rest: { rules: [match(WORD, TOKENS.namespace), fallback(leave())] },
    instance_run_probe: probe("run", [
      on(["_", DIGIT]),
      on(LETTER, goto("instance_name_rest")),
      fallback(goto("run")),
    ]),
    prefix_operator: { rules: [match("-.", TOKENS.operator, leave())] },
    word_plain: word_state(TOKENS.identifier),
    word_label: word_state(TOKENS.label),
    word_function: word_state(TOKENS.function),
    word_property: word_state(TOKENS.property),
    word_variable: word_state(TOKENS.variable, [match("'", TOKENS.variable, leave())]),
    word_namespace: word_state(TOKENS.namespace),
    bang_namespace: { rules: [match("!", TOKENS.namespace, leave())] },
    bang_punctuation: { rules: [match("!", TOKENS.punctuation, leave())] },

    // proof step names as SANY's tokens read them, `<1>`, `<2>3.`, `<1>a`,
    // `<1>.`, `<*>`, `<+>2..`, the dots that follow are part of the name
    step_probe: probe("less", [on(DIGIT), on(">", enter("step")), fallback(enter("less"))]),
    less: { rules: [match("<", TOKENS.operator, leave())] },
    step: {
      rules: [
        match(["<", ...DIGIT_CHARS], TOKENS.label),
        match(">", TOKENS.label, goto("step_name")),
      ],
    },
    step_name: {
      rules: [
        match(WORD, TOKENS.label, goto("step_word")),
        match(["*", "-", "."], TOKENS.label, goto("step_dots")),
        fallback(leave()),
      ],
    },
    step_word: {
      rules: [
        match(WORD, TOKENS.label),
        match(".", TOKENS.label, goto("step_dots")),
        fallback(leave()),
      ],
    },
    step_dots: { rules: [match(".", TOKENS.label), fallback(leave())] },
    // after `<*>` and `<+>` a name takes `_` only when dots follow it
    implicit_step: {
      rules: [
        match(ALNUM, TOKENS.label, goto("implicit_step_word")),
        on("_", goto("implicit_step_probe")),
        match(["*", "-", "."], TOKENS.label, goto("step_dots")),
        fallback(leave()),
      ],
    },
    implicit_step_word: {
      rules: [
        match(ALNUM, TOKENS.label),
        on("_", goto("implicit_step_probe")),
        match(".", TOKENS.label, goto("step_dots")),
        fallback(leave()),
      ],
    },
    implicit_step_probe: probe("word_plain", [
      on(WORD),
      on(".", goto("step_word")),
      fallback(goto("step_end")),
    ]),
    step_end: { rules: [fallback(leave())] },

    // `⟩_` is one token as `>>_` is, a pattern cannot start with a non-ascii character
    angle_probe: probe("angle", [on("_", enter("angle_action")), fallback(enter("angle"))]),
    angle: { rules: [match("⟩", TOKENS.punctuation, leave())] },
    angle_action: { rules: [match("⟩", TOKENS.operator, goto("angle_action_end"))] },
    angle_action_end: { rules: [match("_", TOKENS.operator, leave())] },
  },
});
