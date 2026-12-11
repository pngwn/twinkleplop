// JavaScript grammar — regex/division disambiguation via state machine.
// Built with the @twinkleplop/core DSL helpers (match/on/keyword/fallback
// + enter/goto/leave/to), so rules are plain JS composition rather than a
// declarative JSON blob.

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
  to,
} from "@twinkleplop/core";

import { define_grammar } from "@twinkleplop/core/compile";
//Tokens
import * as TOKENS from "@twinkleplop/core/tokens";

// ---------------------------------------------------------------------------
// Keyword / literal sets
// ---------------------------------------------------------------------------

// a name may also hold a non-ascii char, as in `é / 2`, astral ones as their
// two halves, but not a space or line break: U+00A0, U+1680, U+2000-U+200A,
// U+2028, U+2029, U+202F, U+205F, U+3000 and U+FEFF (a byte order mark)
export const NON_ASCII_NAME = range([
  [0x80, 0x9f],
  [0xa1, 0x167f],
  [0x1681, 0x1fff],
  [0x200b, 0x2027],
  [0x202a, 0x202e],
  [0x2030, 0x205e],
  [0x2060, 0x2fff],
  [0x3001, 0xfefe],
  [0xff00, 0xffff],
]);
// the spaces and line breaks of JavaScript: tab, vertical tab, form feed,
// space, lf, cr and the non-ascii ones a name leaves out above
export const NON_ASCII_SPACE = range([
  [0xa0, 0xa0],
  [0x1680, 0x1680],
  [0x2000, 0x200a],
  [0x2028, 0x2029],
  [0x202f, 0x202f],
  [0x205f, 0x205f],
  [0x3000, 0x3000],
  [0xfeff, 0xfeff],
]);
export const JS_SPACE = [" ", "\t", "\n", "\r", "\v", "\f", NON_ASCII_SPACE];
// the line breaks of JavaScript: lf, cr, U+2028 and U+2029. A line comment
// and an unclosed regex end at any of them, a crlf ends one as a whole
export const LINE_BREAK = ["\n", "\r", range([[0x2028, 0x2029]])];
export const LINE_END = ["\r\n", ...LINE_BREAK];
export const NAME_START = ["_", "$", LETTER, NON_ASCII_NAME];
export const NAME_CHARS = ["_", "$", ALNUM, NON_ASCII_NAME];

export const KEYWORDS = [
  // Control flow
  "if",
  "else",
  "switch",
  "case",
  "default",
  "while",
  "do",
  "for",
  "break",
  "continue",
  "return",
  // Declarations
  "var",
  "let",
  "const",
  "function",
  "class",
  "extends",
  "static",
  "async",
  "await",
  // Operators / expressions
  "new",
  "typeof",
  "instanceof",
  "in",
  "of",
  "delete",
  "void",
  // Exception handling
  "try",
  "catch",
  "finally",
  "throw",
  // Module system
  "import",
  "export",
  "from",
  "as",
  // Other
  "this",
  "super",
  "null",
  "undefined",
  "debugger",
  "with",
  "yield",
  "get",
  "set",
];

export const BOOLEAN_LITERALS = ["true", "false"];
export const SPECIAL_VALUES = ["undefined", "null", "NaN", "Infinity"];

// Keywords after which `/` starts a regex.
export const REGEX_PRECEDING_KEYWORDS = [
  "return",
  "throw",
  "typeof",
  "new",
  "void",
  "delete",
  "in",
  "of",
  "instanceof",
  "yield",
  "await",
  "case",
  "else",
  "do",
  "try",
  "finally",
  "default",
  "extends",
  "break",
  "continue",
  "debugger",
];

// Keywords after which `/` is division (value-producing keywords).
export const DIVISION_KEYWORDS = KEYWORDS.filter((k) => !REGEX_PRECEDING_KEYWORDS.includes(k));

// a statement follows the closing paren of their head, so a slash there opens a regex
export const CONTROL_HEAD_KEYWORDS = ["if", "while", "for", "with", "switch", "catch"];

// a statement follows them, so a `{` after them opens a block
export const STATEMENT_KEYWORDS = ["else", "do", "try", "finally"];

// `of` is a keyword only in a `for` head. Everywhere else it is a name, so a
// slash after it divides. The head states read it with the full list
export const HEAD_ONLY_KEYWORDS = ["of"];
export const REGEX_PRECEDING_KEYWORDS_OUTSIDE_HEAD = REGEX_PRECEDING_KEYWORDS.filter(
  (k) => !HEAD_ONLY_KEYWORDS.includes(k),
);
// in a head `of` is the keyword only after a value. Where an expression starts
// it is a name, and so is the name a declaration binds: `for (const of of xs)`.
// `let` may be a name itself, so it is left out
export const BINDING_KEYWORDS = ["var", "const"];
export const HEAD_START_WORDS = [...REGEX_PRECEDING_KEYWORDS_OUTSIDE_HEAD, ...BINDING_KEYWORDS];
export const HEAD_AFTER_VALUE_WORDS = [...HEAD_START_WORDS, ...HEAD_ONLY_KEYWORDS];

// ---------------------------------------------------------------------------
// Operator sets
// ---------------------------------------------------------------------------
//
// The compiler sorts each first-char bucket by descending length, so a single
// rule matching a flat list of operators yields correct longest-match
// semantics (`/=` wins over `/`, `>>>=` wins over `>>>`, etc.).

export const OP_4CHAR = [">>>="];
export const OP_3CHAR = ["===", "!==", ">>>", "<<=", ">>=", "**=", "&&=", "||=", "??="];
export const OP_SPREAD = "...";
export const OP_2CHAR = [
  "++",
  "--",
  "<=",
  ">=",
  "==",
  "!=",
  "&&",
  "||",
  "<<",
  ">>",
  "**",
  "??",
  "?.",
  "=>",
  "+=",
  "-=",
  "*=",
  "/=",
  "%=",
  "&=",
  "|=",
  "^=",
];
export const OP_1CHAR = ["-", "+", "<", ">", "=", "!", "&", "|", "?", "*", "~", "^", "%"];

// Full operator set (excludes bare `/`, which is state-dependent).
export const OP_ALL = [...OP_4CHAR, ...OP_3CHAR, OP_SPREAD, ...OP_2CHAR, ...OP_1CHAR];

// The same set without `?.`, which `member_access_entry` owns so that the
// name after it is not read as a keyword. Two rules matching one pattern
// would leave the winner to the compiler's bucket ordering; one rule makes
// it explicit. States that use this MUST also carry a member-access entry.
export const OP_ALL_OUTSIDE_MEMBER = OP_ALL.filter((op) => op !== "?.");

// where an expression starts a `/=` opens a regex (`/=/`), it is no operator
export const OP_EXPRESSION_START = OP_ALL_OUTSIDE_MEMBER.filter((op) => op !== "/=");

// postfix after a value so a slash after them divides, they need their own rule as ?. does
export const POSTFIX_OPERATORS = ["++", "--"];
export const OP_AFTER_VALUE = OP_ALL_OUTSIDE_MEMBER.filter((op) => !POSTFIX_OPERATORS.includes(op));

// Operator subset used by identifier_probe's "not a function call" rule.
export const PROBE_OPERATORS = [
  "===",
  "!==",
  "--",
  "++",
  "<=",
  ">=",
  "==",
  "!=",
  "&&",
  "||",
  "-",
  "+",
  "<",
  ">",
  "=",
  "!",
  "&",
  "|",
  "?",
  "*",
  "/",
  "~",
  "^",
  "%",
];

// Non-operator chars that terminate an identifier and signal "not a function
// call". Used by both identifier_probe and identifier_probe_tmpl.
export const IDENTIFIER_TERMINATORS = [
  ".",
  ...JS_SPACE,
  ")",
  "[",
  "]",
  "{",
  "}",
  ";",
  ",",
  ":",
  "`",
];

// ---------------------------------------------------------------------------
// Common rule constants
// ---------------------------------------------------------------------------

// not within, which compiles a private body state for every state that carries the rule
export const SINGLE_LINE_COMMENT = match("//", TOKENS.comment, enter("line_comment"));
export const MULTI_LINE_COMMENT = match("/*", TOKENS.comment, enter("block_comment"));
export const comment_body_state = (end: string) => ({
  rules: [match(end, TOKENS.comment, leave()), match(range([[0, 0xffff]]), TOKENS.comment)],
});
// every char but U+2028 and U+2029, which end a line comment, two ranges may not overlap
const LINE_COMMENT_CHAR = range([
  [0, 0x2027],
  [0x202a, 0xffff],
]);

// strings use explicit body states (string_double / string_single) so that
// escape sequences (\n, \t, \xNN, \uNNNN, \u{...}) can be emitted as distinct
// `string_escape` tokens. the body states themselves are defined on the
// grammar below; they pop back to whatever state pushed them, matching the
// old within-based "don't change outer state" semantics.
export const STRING_DOUBLE = match('"', TOKENS.string, enter("string_double"));
export const STRING_SINGLE = match("'", TOKENS.string, enter("string_single"));
export const TEMPLATE_LITERAL = match("`", TOKENS.template, enter("template_literal"));

// ---------------------------------------------------------------------------
// Rule groups (shared fragments, spread into states)
// ---------------------------------------------------------------------------

export const js_comments = [SINGLE_LINE_COMMENT, MULTI_LINE_COMMENT];
export const js_strings = [STRING_DOUBLE, STRING_SINGLE, TEMPLATE_LITERAL];
export const js_whitespace = [on(JS_SPACE)];

// a leading dot number like .5, longer than the member access dot so it wins
const DOT_DIGIT = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => `.${d}`);

// Numbers in top-level contexts — sideways-transition to the number state
// (which eventually exits to `division`).
export const js_numbers_top = [
  match(["0x", "0X"], TOKENS.number, goto("hex_number")),
  match(["0b", "0B"], TOKENS.number, goto("binary_number")),
  match(["0o", "0O"], TOKENS.number, goto("octal_number")),
  match(DIGIT, TOKENS.number, goto(TOKENS.number)),
  match(DOT_DIGIT, TOKENS.number, goto("decimal_number")),
];

// Numbers in argument/group contexts — push nested number states (pop back
// instead of sideways-transitioning to `division`).
export const js_numbers_arg = [
  match(["0x", "0X"], TOKENS.number, enter("hex_number_arg")),
  match(["0b", "0B"], TOKENS.number, enter("binary_number_arg")),
  match(["0o", "0O"], TOKENS.number, enter("octal_number_arg")),
  match(DIGIT, TOKENS.number, enter("number_arg")),
];

// kept out of js_numbers_arg so call arguments reach it through call_operand
export const js_dot_number_arg = match(DOT_DIGIT, TOKENS.number, enter("decimal_number_arg"));

// Shared foundation for main / regex_allow / division / tmpl_* states.
// Excludes operators, punctuation, keywords, identifiers, and slash handling —
// those differ per state.
export const js_common = [...js_comments, ...js_strings, ...js_numbers_top, ...js_whitespace];

// A string, template or regex literal is a value, so a slash after it
// divides. The string and template states pop back to the state that pushed
// them, so a state where an expression starts hands the opening char to its
// division twin, and a regex ends there.
export const LITERAL_STARTS = ['"', "'", "`"];
// in `${…}` a number is pushed and pops back too. Where an expression starts
// a `.` opens a number like .5 or a spread, which tmpl_division reads too
export const TMPL_LITERAL_STARTS = [...LITERAL_STARTS, DIGIT, "."];
export const literal_value = (
  division: string,
  starts: Parameters<typeof on>[0] = LITERAL_STARTS,
) => on(starts, goto(division));
export const regex_literal = (pattern: string) => match("/", TOKENS.regex, goto(pattern));

export const REGEX_FLAGS = ["g", "i", "m", "s", "u", "y", "d"];

// the pattern and flags states of a regex that goes on in `division`. A
// pattern holds no line break, so an unclosed one ends at the line, and
// outside a group it also ends at a `;`
export const regex_literal_states = (
  pattern: string,
  flags: string,
  division: string,
  ends: typeof LINE_BREAK = [...LINE_BREAK, ";"],
) => ({
  [pattern]: {
    rules: [
      match("/", TOKENS.regex, goto(flags)),
      match("\\", TOKENS.regex, enter("regex_escape")),
      match("[", TOKENS.regex, enter("regex_class")),
      on(ends, goto(division)),
      fallback({ token: TOKENS.regex }),
    ],
  },
  [flags]: { rules: [match(REGEX_FLAGS, TOKENS.regex), fallback(goto(division))] },
});

// Shared foundation for function_body / paren_group. Uses arg-variant number
// states (pop back instead of sideways to top-level `division`).
export const js_body_common = [...js_comments, ...js_strings, ...js_numbers_arg];

// Shared foundation for tmpl_* states inside `${...}`. Uses arg-variant number
// states (push semantics → pop back to the tmpl context instead of sideways to
// base `division`) and keeps template literals in the strings set so nested
// `${...}` can push a fresh `template_literal`.
export const js_tmpl_common = [
  ...js_comments,
  ...js_strings,
  ...js_numbers_arg,
  js_dot_number_arg,
  ...js_whitespace,
];

// tmpl_regex_allow hands every literal to tmpl_division, see literal_value
export const js_tmpl_start_common = [...js_comments, ...js_whitespace];

// In `${…}` a `{` after a value pushes and its `}` pops back, so the state
// that takes the `{` decides what a `/` after the `}` is. After a literal or a
// line break the `{` opens a block, which a regex may follow: the
// tmpl_block_brace state hands that `{` to tmpl_regex_allow. After a name or a
// `)` it stays in tmpl_division, as a function body there is a value
export const tmpl_line_end = [
  match("//", TOKENS.comment, goto("tmpl_line_comment")),
  on(["\n", "\r"], goto("tmpl_block_brace")),
];
export const tmpl_block_brace_state = (division_rules: object[]) => ({
  rules: [on("{", goto("tmpl_regex_allow")), ...division_rules],
});

// Member access. After a `.` or `?.` only a name can follow, so the
// keyword rules must not apply — `obj.default` is a property, not a
// statement. A dot used to leave the machine in `division`, where those
// rules live.
//
// `dest` resumes when the next character is not a name (`.5`, a stray
// dot); `probe` decides identifier vs call site.
export const member_access = (dest: string, probe: string) => ({
  rules: [
    ...js_comments,
    // `a\n  .b`, `a . b`, `a./* note */b`
    on(JS_SPACE),
    on(NAME_START, goto(probe)),
    fallback(goto(dest)),
  ],
});

// The `paren_group` variant. That state matches identifiers directly
// rather than through a probe, so the detour hands the name to paren_name,
// which reads it whole and goes on after a value, keeping the pushed frame
// intact. A word after the name is read there: `(a.b in c)`
export const member_access_paren = {
  rules: [
    ...js_comments,
    on(JS_SPACE),
    on(NAME_START, goto("paren_name")),
    fallback(goto("paren_value")),
  ],
};

// The two rules that route into it. `?.` has to be pulled out of the
// operator set, which would otherwise send it to `regex_allow`.
export const member_access_entry = (state: string) => [
  match("?.", TOKENS.operator, goto(state)),
  match(".", TOKENS.punctuation, goto(state)),
];

// ---------------------------------------------------------------------------
// top level braces
// ---------------------------------------------------------------------------
//
// every `{` on the top level pushes and its `}` pops, so the state that took
// the `{` decides what a `/` after the `}` is. `statement` is where a
// statement starts: there a `{` opens a block, and a regex may follow its
// `}`. After a value (`division`) the `{` is a body or an object, and after
// an operator (`regex_allow`) an object, so a `/` after its `}` divides.
// Inside the braces reading starts over in `statement`
export const TOP_BRACE_OPEN = match("{", TOKENS.punctuation, enter("statement"));
export const TOP_BRACE_CLOSE = match("}", TOKENS.punctuation, leave());
// a `{` where an expression starts opens an object, and a class body is read
// as one: what is inside starts as an expression does, and a `/` after the
// `}` divides, or after a class declaration's `}` opens a regex
export const OBJECT_BRACE_OPEN = on("{", goto("object_brace"));
export const object_brace_state = (after: string) => ({
  rules: [match("{", TOKENS.punctuation, enter("regex_allow")), fallback(goto(after))],
});
// no operand starts with `}`, so in `/}/` after a value the slash was a regex
// read as division. Such a `}` closes nothing: it leaves the braces as they
// are, and the slash after it divides. A `}` right after the slash with no
// slash after it closes a brace as anywhere, as the tail `b/}` of `{ k: /a;b/}`
// cut at its `;` does
export const after_slash_states = (prefix: string, division: string, expression: string) => ({
  [`${prefix}after_slash`]: {
    rules: [on("}", goto(`${prefix}after_slash_probe`)), fallback(goto(expression))],
  },
  [`${prefix}after_slash_probe`]: {
    mode: "probe",
    fallback: `${prefix}after_slash_close`,
    rules: [
      on("}/", goto(`${prefix}after_slash_keep`)),
      fallback(goto(`${prefix}after_slash_close`)),
    ],
  },
  [`${prefix}after_slash_keep`]: { rules: [match("}", TOKENS.punctuation, goto(division))] },
  [`${prefix}after_slash_close`]: {
    rules: [match("}", TOKENS.punctuation, leave()), fallback(goto(expression))],
  },
});

// a statement starts after `;`. After `=>` comes a block or an expression
export const TOP_STATEMENT_END = match(";", TOKENS.punctuation, goto("statement"));
export const TOP_ARROW = match("=>", TOKENS.operator, goto("arrow_body"));
// the first state reads nothing and hands over to statement
export const START_STATE = { rules: [fallback(goto("statement"))] };
// the rules of regex_allow, with the `{` of a block first. A function or
// class declaration starts here too, and its body is a block: a regex may
// follow its `}`. lead_words may stand before one, or be a name. The rules
// before regex_allow's win a tie with them on the same word
export const statement_state = (
  regex_allow_rules: object[],
  lead_words: string[] = DECLARATION_LEAD_KEYWORDS,
  declarations: object[] = DECLARATION_STARTS,
) => ({
  rules: [
    keyword(["export"], {}),
    keyword(["default"], goto("decl_default")),
    keyword(lead_words, goto("decl_word")),
    ...declarations,
    TOP_BRACE_OPEN,
    ...regex_allow_rules,
  ],
});
export const DECLARATION_LEAD_KEYWORDS = ["async"];
export const DECLARATION_STARTS = [
  keyword(["function"], goto("decl_function")),
  keyword(["class"], goto("decl_class")),
];
// after a word that may lead a declaration or be a name, as `async`
export const decl_word_state = (declarations: object[] = DECLARATION_STARTS) => ({
  rules: [...js_comments, ...js_whitespace, ...declarations, fallback(goto("division"))],
});

// a name follows `class`, `extends`, `implements`, a `.` or a `,`. A
// declaration goes on in statement after its body, an expression in division
export const class_head_states = (
  head: string,
  after: string,
  body = `${head}_body`,
  lead: object[] = [],
) => ({
  [head]: {
    rules: [
      ...js_comments,
      ...js_whitespace,
      keyword(["extends", "implements"], goto(head)),
      ...lead,
      on(NAME_START, goto(`${head}_name`)),
      on("{", goto(body)),
      fallback(goto("division")),
    ],
  },
  // a name is read whole, so no keyword rule is tried partway through it
  [`${head}_name`]: {
    rules: [match(NAME_CHARS, TOKENS.identifier), fallback(goto(`${head}_tail`))],
  },
  [`${head}_tail`]: {
    rules: [
      ...js_comments,
      ...js_whitespace,
      keyword(["extends", "implements"], goto(head)),
      match([".", ","], TOKENS.punctuation, goto(head)),
      TYPE_PARAMS_OPEN,
      on("{", goto(body)),
      fallback(goto("division")),
    ],
  },
  ...(body === `${head}_body` ? { [body]: object_brace_state(after) } : {}),
});
// the type parameters of a typescript declaration, as in `class A<T> {` and
// `function f<T extends B<C>>() {`, read up to their closing `>`
const TYPE_PARAMS_OPEN = match("<", TOKENS.operator, enter("type_params"));
// a typescript type read whole up to the closer of its group: `<...>`, and
// the `{...}` and `(...)` of a return type. Groups nest in their own kind
export const type_group_states = (
  group: string,
  open: string,
  close: string,
  keywords: object[],
  token: string = TOKENS.punctuation,
) => ({
  [group]: {
    rules: [
      ...js_comments,
      ...js_whitespace,
      ...js_strings,
      ...js_numbers_arg,
      match("=>", TOKENS.operator),
      ...(open === "<" ? [] : [TYPE_PARAMS_OPEN]),
      match(open, token, enter(group)),
      match(close, token, leave()),
      ...keywords,
      on(NAME_START, goto(`${group}_probe`)),
      match(["=", "|", "&", "?", "<", ">"], TOKENS.operator),
      match(["{", "}", "(", ")", "[", "]", ",", ";", ":", "."], TOKENS.punctuation),
    ],
  },
  // a name right before `(` is a method, as `get` in `(): { get(): T }`
  [`${group}_probe`]: {
    mode: "probe",
    fallback: `${group}_name`,
    rules: [
      on("(", goto(`${group}_method`)),
      on([...IDENTIFIER_TERMINATORS, ...PROBE_OPERATORS], goto(`${group}_name`)),
    ],
  },
  [`${group}_method`]: {
    rules: [match(NAME_CHARS, TOKENS.function), fallback(goto(group))],
  },
  [`${group}_name`]: {
    rules: [match(NAME_CHARS, TOKENS.identifier), fallback(goto(group))],
  },
});
// the words that a type follows, as in `keyof T`
const TYPE_PREFIX_WORDS = ["keyof", "typeof", "readonly", "unique", "infer", "asserts", "new"];
// the return type of a typescript function declaration, after its `:`. A `{`
// where a type starts opens a type literal, after a type it opens the body.
// keywords stay in a group, type_keywords end a type, as `void`
export const return_type_states = (keywords: object[], type_keywords: object[]) => ({
  decl_return_type: {
    rules: [
      ...js_comments,
      ...js_whitespace,
      on("{", goto("return_type_literal")),
      on("(", goto("return_type_paren")),
      match("[", TOKENS.punctuation),
      match("]", TOKENS.punctuation, goto("decl_return_type_after")),
      match(["|", "&"], TOKENS.operator),
      keyword(TYPE_PREFIX_WORDS),
      ...type_keywords,
      on(NAME_START, goto("decl_return_type_name")),
      fallback(goto("division")),
    ],
  },
  decl_return_type_name: {
    rules: [match(NAME_CHARS, TOKENS.identifier), fallback(goto("decl_return_type_after"))],
  },
  decl_return_type_after: {
    rules: [
      ...js_comments,
      ...js_whitespace,
      on("{", goto("statement")),
      TYPE_PARAMS_OPEN,
      match("[", TOKENS.punctuation, goto("decl_return_type")),
      match(["|", "&", "=>", "?"], TOKENS.operator, goto("decl_return_type")),
      match([".", ":", ","], TOKENS.punctuation, goto("decl_return_type")),
      keyword(["is", "extends"], goto("decl_return_type")),
      fallback(goto("division")),
    ],
  },
  return_type_literal: {
    rules: [
      match("{", TOKENS.punctuation, enter("type_braces")),
      fallback(goto("decl_return_type_after")),
    ],
  },
  return_type_paren: {
    rules: [
      match("(", TOKENS.punctuation, enter("type_parens")),
      fallback(goto("decl_return_type_after")),
    ],
  },
  ...type_group_states("type_braces", "{", "}", keywords),
  ...type_group_states("type_parens", "(", ")", keywords),
  // after the parameters of a declaration: its return type, then its body
  decl_body: {
    rules: [
      ...js_comments,
      ...js_whitespace,
      match(":", TOKENS.punctuation, goto("decl_return_type")),
      on("{", goto("statement")),
      fallback(goto("division")),
    ],
  },
});
// `case 1:` and `default:` end where a statement starts. A case value other
// than a literal, a name or a member reads on as an expression
export const SWITCH_CLAUSES = [
  keyword(["case"], goto("case_value")),
  keyword(["default"], goto("decl_default")),
];
const case_value_states = (keywords: object[]) => ({
  case_value: {
    rules: [
      ...js_comments,
      ...js_whitespace,
      ...js_strings,
      ...js_numbers_arg,
      ...keywords,
      match(":", TOKENS.punctuation, goto("statement")),
      match(["-", "+"], TOKENS.operator),
      match(".", TOKENS.punctuation),
      on(NAME_START, goto("case_value_name")),
      fallback(goto("regex_allow")),
    ],
  },
  case_value_name: {
    rules: [match(NAME_CHARS, TOKENS.identifier), fallback(goto("case_value"))],
  },
});
// a name where a statement starts is a label when a `:` follows it
export const statement_probe_states = {
  statement_probe: {
    mode: "probe" as const,
    fallback: TOKENS.identifier,
    rules: [
      on("(", goto("function_name")),
      on(":", goto("label_name")),
      on(
        [...IDENTIFIER_TERMINATORS.filter((c) => c !== ":"), ...PROBE_OPERATORS],
        goto(TOKENS.identifier),
      ),
    ],
  },
  label_name: {
    rules: [
      match(NAME_CHARS, TOKENS.identifier),
      match(":", TOKENS.punctuation, goto("statement")),
    ],
  },
};
// a class where an expression starts
export const EXPRESSION_CLASS = keyword(["class"], goto("expr_class"));

// a declaration reads its head here. Anything these do not read, as a type
// annotation or the call in `class A extends f() {`, hands over to division,
// where the body reads as a function expression's would
export const declaration_states = {
  arrow_body: {
    rules: [
      ...js_comments,
      ...js_whitespace,
      on("{", goto("statement")),
      fallback(goto("regex_allow")),
    ],
  },
  decl_word: decl_word_state(),
  // `export default function () {}`, but `export default x` and `default:`
  decl_default: {
    rules: [
      ...js_comments,
      ...js_whitespace,
      ...DECLARATION_STARTS,
      keyword(["async"], goto("decl_word")),
      match(":", TOKENS.punctuation, goto("statement")),
      fallback(goto("regex_allow")),
    ],
  },
  // the parameters read as a control head does, the pop hands back the `)`
  decl_function: {
    rules: [
      ...js_comments,
      ...js_whitespace,
      match("*", TOKENS.operator),
      TYPE_PARAMS_OPEN,
      on(NAME_START, goto("decl_function_probe")),
      match("(", TOKENS.punctuation, enter("head_regex_allow")),
      match(")", TOKENS.punctuation, goto("decl_body")),
      fallback(goto("division")),
    ],
  },
  // the name is a function when a `(` follows it, as identifier_probe reads one
  decl_function_probe: {
    mode: "probe" as const,
    fallback: TOKENS.identifier,
    rules: [
      on("(", goto("decl_function_name")),
      on("<", goto("decl_function_generic")),
      on([...IDENTIFIER_TERMINATORS, ...PROBE_OPERATORS], goto(TOKENS.identifier)),
    ],
  },
  decl_function_name: {
    rules: [match(NAME_CHARS, TOKENS.function), fallback(goto("decl_function"))],
  },
  // a name before type parameters stays a name, the typescript passes read it
  decl_function_generic: {
    rules: [match(NAME_CHARS, TOKENS.identifier), fallback(goto("decl_function"))],
  },
  ...class_head_states("decl_class", "statement"),
  ...class_head_states("expr_class", "division"),
  object_brace: object_brace_state("division"),
  decl_body: {
    rules: [
      ...js_comments,
      ...js_whitespace,
      on("{", goto("statement")),
      fallback(goto("division")),
    ],
  },
};

// Call arguments: `function_body` is a call's own parentheses,
// `paren_group` the nested ones inside them.
//
// How each ends decides where its keywords may go. `function_body`
// leaves sideways (`)` → `division`), so its keywords route to
// `regex_allow` / `division` as they do elsewhere. `paren_group` is
// PUSHED and pops on `)`, so its keywords must stay put — routing them
// out would strand the frame on the stack.
export const function_body_state = (keywords: object[]) => ({
  rules: [
    // a value opening an argument reads through call_operand so a following slash is division
    on(CALL_OPERAND_START, goto("call_operand")),
    // call_operand reads every literal: a number rule here would win `0x` and
    // pop back here, where a slash opens a regex
    ...js_comments,
    ...keywords,

    // End of arguments
    match(")", TOKENS.punctuation, goto("division")),
    // Argument separator
    match(",", TOKENS.punctuation),

    // Operators (legacy subset — no compound assigns here)
    match(["===", "!=="], TOKENS.operator),
    match(["--", "++", "<=", ">=", "==", "!=", "&&", "||"], TOKENS.operator),
    match(["-", "+", "<", ">", "=", "!", "&", "|", "?", "*", "~", "^", "%"], TOKENS.operator),
    regex_literal("regex_pattern_division"),

    // Other punctuation. `:` is a separator (named arg, ternary,
    // type annotation), not an operator. A `{` opens an object, a function
    // body's `{` follows a value and is read in division
    OBJECT_BRACE_OPEN,
    match(["[", "]", "}"], TOKENS.punctuation),
    ...member_access_entry("member_access"),
    match([";", ":"], TOKENS.punctuation),

    // Identifiers (recursive probe for nested function calls)
    on(NAME_START, goto("identifier_probe")),
  ],
});

// returning here from a pushed operand means a value just ended, so dest is a division state
export const CALL_OPERAND_START = ["(", ".", DIGIT, '"', "'", "`"];
export const call_operand_state = (dest: "division" | "tmpl_division") => ({
  rules: [
    ...js_strings,
    ...js_numbers_arg,
    js_dot_number_arg,
    match("(", TOKENS.punctuation, enter("paren_group")),
    fallback(goto(dest)),
  ],
});

// paren_group is where an expression starts in a group, so a `/` there opens
// a regex, and paren_value is after a value in one, where a `/` divides. Both
// sit at the depth of the group and pop on its `)`
export const PAREN_OPERATORS = [
  "===",
  "!==",
  "<=",
  ">=",
  "==",
  "!=",
  "&&",
  "||",
  "-",
  "+",
  "<",
  ">",
  "=",
  "!",
  "&",
  "|",
  "?",
  "*",
  "~",
  "^",
  "%",
];
export const paren_group_state = (keywords: object[]) => ({
  rules: [
    literal_value("paren_value", TMPL_LITERAL_STARTS),
    ...js_comments,
    ...keywords,
    match(")", TOKENS.punctuation, leave()),
    match([",", "[", "{", ";", ":"], TOKENS.punctuation),
    match(["]", "}"], TOKENS.punctuation, goto("paren_value")),
    match(["--", "++"], TOKENS.operator),
    match(PAREN_OPERATORS, TOKENS.operator),
    regex_literal("paren_regex_pattern"),
    on(NAME_START, goto("paren_name")),
    on("(", goto("paren_open")),
  ],
});
// lead rules precede the operator set to win a tie with it
export const paren_value_state = (keywords: object[], lead: object[] = []) => ({
  rules: [
    ...js_body_common,
    js_dot_number_arg,
    ...lead,
    ...keywords,
    match(")", TOKENS.punctuation, leave()),
    match([",", "[", "{", ";", ":"], TOKENS.punctuation, goto("paren_group")),
    match(["]", "}"], TOKENS.punctuation),
    // a member name is never a keyword, and this state has no probe to
    // route through, so it gets its own one-name detour.
    ...member_access_entry("member_access_paren"),
    match(["--", "++"], TOKENS.operator),
    match([...PAREN_OPERATORS, "/=", "/"], TOKENS.operator, goto("paren_group")),
    on(NAME_START, goto("paren_name")),
    on("(", goto("paren_open")),
  ],
});

// a name in a group is read whole, so a keyword rule is never tried partway
// through one: `(elapsed_min / 60)` holds no `in`
export const paren_name_state = {
  rules: [match(NAME_CHARS, TOKENS.identifier), fallback(goto("paren_value"))],
};

// a group pushes from here, so its pop lands after a value
export const paren_open_state = {
  rules: [match("(", TOKENS.punctuation, enter("paren_group")), fallback(goto("paren_value"))],
};

// Rules used inside `paren_group`.
export const js_paren_common = [
  match(")", TOKENS.punctuation, leave()),
  match(",", TOKENS.punctuation),
  match(["[", "]", "{", "}", ";", ".", ":"], TOKENS.punctuation),
  match(["===", "!=="], TOKENS.operator),
  match(["--", "++", "<=", ">=", "==", "!=", "&&", "||"], TOKENS.operator),
  match(["-", "+", "<", ">", "=", "!", "&", "|", "?", "*", "/", "~", "^", "%"], TOKENS.operator),
  match(NAME_CHARS, TOKENS.identifier),
];

// ---------------------------------------------------------------------------
// Parameterised rule factories
// ---------------------------------------------------------------------------

// Full operator set as one rule, for a state where an expression starts.
// `after` = null → stay; string → sideways.
export const operators = (after: null | "regex_allow" | "tmpl_regex_allow") =>
  match(OP_EXPRESSION_START, TOKENS.operator, to(after));

// a postfix operator goes to div or stays on null, every other operator goes to after
export const operators_after_value = (after: string, div: string | null) => [
  match(POSTFIX_OPERATORS, TOKENS.operator, to(div)),
  match(OP_AFTER_VALUE, TOKENS.operator, to(after)),
];

// in `${…}` an operator after a value starts an expression, where a `{` opens
// an object and a slash after its `}` divides: `${a + {} / 2}`. After `=>` a
// block may start
export const OP_AFTER_VALUE_NO_ARROW = OP_AFTER_VALUE.filter((op) => op !== "=>");
export const tmpl_operators_after_value = [
  match(POSTFIX_OPERATORS, TOKENS.operator),
  match("=>", TOKENS.operator, goto("tmpl_regex_allow")),
  match(OP_AFTER_VALUE_NO_ARROW, TOKENS.operator, goto("tmpl_expression")),
];
// where an expression starts in `${…}`, at its start or after an operator
export const tmpl_expression_state = {
  rules: [
    ...js_tmpl_start_common,
    on("{", goto("tmpl_division")),
    fallback(goto("tmpl_regex_allow")),
  ],
};

// with headDest the control head keywords go there through a rule of their own,
// two rules must not match the same word
export const division_keywords = (words: string[], divDest: string | null, headDest?: string) =>
  headDest === undefined
    ? [keyword(words, to(divDest))]
    : [
        keyword(CONTROL_HEAD_KEYWORDS, goto(headDest)),
        keyword(
          words.filter((k) => !CONTROL_HEAD_KEYWORDS.includes(k)),
          to(divDest),
        ),
      ];

// Keyword + literal branching, each word through one rule, two rules must not
// match the same word.
//   words      → every keyword of the language
//   regexDest  → where regexWords go after matching
//   divDest    → where the other keywords and literals go after matching
//   headDest   → where CONTROL_HEAD_KEYWORDS go, when the state tracks heads
//   regexWords → the keywords a regex may follow. Outside a `for` head `of`
//                is a name, so it is left out and read as one
//   stmtDest   → where STATEMENT_KEYWORDS go, when the state tells a statement
//                start from an expression start
// null → stay in current state.
export const keyword_routes = (
  words: string[],
  regexDest: string | null,
  divDest: string | null,
  headDest?: string,
  regexWords: string[] = REGEX_PRECEDING_KEYWORDS_OUTSIDE_HEAD,
  stmtDest?: string,
) => {
  const stmt = stmtDest === undefined ? [] : STATEMENT_KEYWORDS;
  const head = headDest === undefined ? [] : CONTROL_HEAD_KEYWORDS;
  const regex = regexWords.filter((k) => !stmt.includes(k));
  const div = words.filter(
    (k) =>
      !REGEX_PRECEDING_KEYWORDS.includes(k) &&
      !regex.includes(k) &&
      !stmt.includes(k) &&
      !head.includes(k),
  );
  return [
    ...(stmtDest === undefined ? [] : [keyword(stmt, goto(stmtDest))]),
    keyword(regex, to(regexDest)),
    ...(headDest === undefined ? [] : [keyword(head, goto(headDest))]),
    keyword(div, to(divDest)),
    keyword(SPECIAL_VALUES, to(divDest)),
    // grammar-native booleans — emits `boolean` directly so no reclassifier
    // pass is needed. fidelity downgrade to `identifier` happens at render.
    keyword(BOOLEAN_LITERALS, to(divDest), "boolean"),
  ];
};

export const keywordsLiterals = (
  regexDest: string | null,
  divDest: string | null,
  headDest?: string,
  regexWords?: string[],
  stmtDest?: string,
) => keyword_routes(KEYWORDS, regexDest, divDest, headDest, regexWords, stmtDest);

// ---------------------------------------------------------------------------
// control statement heads
// ---------------------------------------------------------------------------
//
// the top level states do not count parens, so the head_ states read a head
// every open paren pushes and every closing paren pops without consuming,
// the state that pushed then knows what the paren closed
// no head_ state may go sideways to a top level state, that strands the pushed frames
// a head keyword inside an interpolation goes to tmpl_control_head, one inside
// another head goes to head_control_head

// dest is the state a statement starts in, no_head where a head keyword with
// no paren after it goes
export const control_head_state = (dest: string, no_head = "division", stray = no_head) => ({
  rules: [
    ...js_comments,
    ...js_whitespace,
    // for await
    keyword(["await"]),
    match("(", TOKENS.punctuation, enter("head_regex_allow")),
    // the closing paren of the head, handed back by the pop
    match(")", TOKENS.punctuation, goto(dest)),
    // no paren so not a head, as in `catch {`
    on("{", goto(no_head)),
    // the pop of a `}` the head never opened
    fallback(goto(stray)),
  ],
});

// braces in a head push and pop as in `${…}`, so after a `}` the head reads on
// as it did before the `{`. After a value the brace is a body or an object and
// a slash after it divides. Where an expression starts it is an object, so it is
// pushed from head_division too: `if ({ a } / b)`. Where a statement starts,
// after a nested head or `=>`, it is a block, which ends where a statement, and
// so a regex, may start: `if (() => { if (a) {} /b/ })`
export const HEAD_BRACE_OPEN = match("{", TOKENS.punctuation, enter("head_regex_allow"));
export const HEAD_OBJECT_OPEN = on("{", goto("head_division"));
export const HEAD_BLOCK_OPEN = match("{", TOKENS.punctuation, enter("head_statement"));
export const HEAD_BRACE_CLOSE = match("}", TOKENS.punctuation, leave());
export const HEAD_ARROW = match("=>", TOKENS.operator, goto("head_statement"));

// the name after `class` or `function` in a head is a name, even `of`
export const HEAD_DECLARATION = keyword(["class", "function"], goto("head_declaration"));
export const head_declaration_state = {
  rules: [
    ...js_comments,
    ...js_whitespace,
    match("*", TOKENS.operator),
    keyword(["extends", "implements"], goto("head_regex_allow")),
    on(NAME_START, goto("head_identifier_probe")),
    fallback(goto("head_division")),
  ],
};

// head_division reads these so the pop lands after a value and a slash divides,
// the dot starts a number like .5
export const HEAD_OPERAND_START = [".", DIGIT, '"', "'", "`"];

// operator_rules must not match ?. or /=. brace is HEAD_BLOCK_OPEN for the
// statement start twin, head_statement
export const head_regex_allow_state = (
  keywords: object[],
  operator_rules: object[],
  brace: object = HEAD_OBJECT_OPEN,
) => ({
  rules: [
    on(HEAD_OPERAND_START, goto("head_division")),
    on("(", goto("head_paren")),
    ...js_comments,
    ...js_whitespace,
    ...operator_rules,
    HEAD_DECLARATION,
    ...keywords,

    regex_literal("head_regex_pattern"),

    on(")", leave()),
    brace,
    HEAD_BRACE_CLOSE,
    match("[", TOKENS.punctuation),
    match("]", TOKENS.punctuation, goto("head_division")),
    match("?.", TOKENS.operator, goto("head_member_access")),
    match([";", ",", ":"], TOKENS.punctuation),

    on(NAME_START, goto("head_identifier_probe")),
  ],
});

// lead rules precede the operator set to win a tie with it
export const head_division_state = (keywords: object[], lead: object[] = []) => ({
  rules: [
    ...js_comments,
    ...js_strings,
    ...js_numbers_arg,
    js_dot_number_arg,
    ...js_whitespace,
    HEAD_ARROW,
    ...lead,
    ...operators_after_value("head_regex_allow", null),
    HEAD_DECLARATION,
    ...keywords,

    on("(", goto("head_paren")),
    on(")", leave()),
    HEAD_BRACE_OPEN,
    HEAD_BRACE_CLOSE,
    match("[", TOKENS.punctuation, goto("head_regex_allow")),
    match("/", TOKENS.operator, goto("head_after_slash")),
    match("]", TOKENS.punctuation),
    match([";", ",", ":"], TOKENS.punctuation, goto("head_regex_allow")),
    ...member_access_entry("head_member_access"),

    on(NAME_START, goto("head_identifier_probe")),
  ],
});

// a group or a call in a head reads a regex right after its `(` as a group
// does anywhere: a `;` does not end it, as no division can stand there
export const head_group_open_state = {
  rules: [
    ...js_comments,
    ...js_whitespace,
    regex_literal("head_group_regex_pattern"),
    fallback(goto("head_regex_allow")),
  ],
};
// reached on an open paren without consuming it, the pop lands back here on its closing paren
export const head_paren_state = {
  rules: [
    match("(", TOKENS.punctuation, enter("head_group_open")),
    match(")", TOKENS.punctuation, goto("head_paren_close")),
    fallback(goto("head_division")),
  ],
};
// in a head a `{` right after a `)` opens a function or method body, which is a block
export const head_paren_close_state = {
  rules: [...js_comments, ...js_whitespace, HEAD_BLOCK_OPEN, fallback(goto("head_division"))],
};

export const head_identifier_state = {
  rules: [
    match(NAME_CHARS, TOKENS.identifier),
    on("/", goto("head_division")),
    TEMPLATE_LITERAL,
    on("(", goto("head_paren")),
    on(["{", "}"], goto("head_division")),
    match("[", TOKENS.punctuation, goto("head_regex_allow")),
    on(")", leave()),
    match("]", TOKENS.punctuation, goto("head_division")),
    match([",", ";", ":"], TOKENS.punctuation, goto("head_regex_allow")),
    ...member_access_entry("head_member_access"),
    match(POSTFIX_OPERATORS, TOKENS.operator, goto("head_division")),
    HEAD_ARROW,
    match([...OP_AFTER_VALUE, "/"], TOKENS.operator, goto("head_regex_allow")),
    on(JS_SPACE, goto("head_division")),
  ],
};

// ---------------------------------------------------------------------------
// Grammar
// ---------------------------------------------------------------------------

// the keywords of call arguments in `${…}`. A word that may be a name stays one
const MAYBE_NAME_WORDS = [
  "let",
  "static",
  "async",
  "await",
  "of",
  "from",
  "as",
  "yield",
  "get",
  "set",
];
const TMPL_ARGUMENT_WORDS = KEYWORDS.filter(
  (k) => !MAYBE_NAME_WORDS.includes(k) && k !== "undefined",
);
const TMPL_ARGUMENT_KEYWORDS = [
  keyword(
    TMPL_ARGUMENT_WORDS.filter((k) => REGEX_PRECEDING_KEYWORDS.includes(k)),
    goto("tmpl_regex_allow"),
  ),
  keyword(
    TMPL_ARGUMENT_WORDS.filter((k) => !REGEX_PRECEDING_KEYWORDS.includes(k)),
    goto("tmpl_division"),
  ),
  keyword(BOOLEAN_LITERALS, goto("tmpl_division"), "boolean"),
];

// tmpl_division — after a value inside `${...}`; `/` is division
export const js_tmpl_division_rules = [
  ...js_tmpl_common,
  ...tmpl_operators_after_value,
  ...keywordsLiterals("tmpl_regex_allow", null, "tmpl_control_head"),

  match("}", TOKENS.punctuation, leave()),
  // `{` pushes tmpl_regex_allow to track brace depth (same as
  // tmpl_regex_allow — after `{` we're back in expression context).
  match("{", TOKENS.punctuation, enter("tmpl_regex_allow")),
  match(["(", "["], TOKENS.punctuation, goto("tmpl_expression")),
  match("/", TOKENS.operator, goto("tmpl_after_slash")),
  match([")", "]"], TOKENS.punctuation),
  match([";", ":"], TOKENS.punctuation, goto("tmpl_regex_allow")),
  match(",", TOKENS.punctuation, goto("tmpl_expression")),
  ...member_access_entry("member_access_tmpl"),

  on(NAME_START, goto("identifier_probe_tmpl")),
];

// regex_allow — where an expression starts; `/` starts a regex here. stay is
// where reading goes on after an operator, an open bracket or a `,`: null in
// regex_allow, and regex_allow from statement, where an expression starts after them
export const js_regex_allow_rules = (
  stay: "regex_allow" | null,
  probe: "identifier_probe" | "statement_probe" = "identifier_probe",
) => [
  literal_value("division"),
  EXPRESSION_CLASS,
  ...SWITCH_CLAUSES,
  ...js_common,
  operators(stay),
  ...keywordsLiterals(stay, "division", "control_head", undefined, "statement"),

  // Here, `/` is a regex!
  regex_literal("regex_pattern_division"),

  // Punctuation. `:` is a separator (object literal property,
  // type annotation, ternary, label) — not an operator. A `{` here opens
  // an object
  OBJECT_BRACE_OPEN,
  match(["(", "["], TOKENS.punctuation, to(stay)),
  match([")", "]"], TOKENS.punctuation, goto("division")),
  TOP_BRACE_CLOSE,
  ...member_access_entry("member_access"),
  TOP_STATEMENT_END,
  match([",", ":"], TOKENS.punctuation, to(stay)),

  // Identifiers
  on(NAME_START, goto(probe)),
];

/**
 * @type {import("@twinkleplop/core").Grammar}
 */
export default define_grammar({
  name: "javascript",

  states: {
    // the root state: statement pops on `}`, and the root has no parent
    start: START_STATE,

    // -------------------------------------------------------------------------
    // statement — where a statement starts; `/` starts a regex here
    // -------------------------------------------------------------------------
    statement: statement_state(js_regex_allow_rules("regex_allow", "statement_probe")),

    regex_allow: { rules: js_regex_allow_rules(null) },
    ...after_slash_states("", "division", "regex_allow"),
    ...after_slash_states("head_", "head_division", "head_regex_allow"),
    ...after_slash_states("tmpl_", "tmpl_division", "tmpl_regex_allow"),
    tmpl_expression: tmpl_expression_state,

    line_comment: {
      rules: [match(LINE_END, TOKENS.comment, leave()), match(LINE_COMMENT_CHAR, TOKENS.comment)],
    },
    tmpl_line_comment: {
      rules: [
        match(LINE_END, TOKENS.comment, goto("tmpl_block_brace")),
        match(LINE_COMMENT_CHAR, TOKENS.comment),
      ],
    },
    block_comment: comment_body_state("*/"),

    member_access: member_access("division", "identifier_probe"),
    member_access_tmpl: member_access("tmpl_division", "identifier_probe_tmpl"),

    identifier_probe: {
      mode: "probe",
      fallback: TOKENS.identifier,
      rules: [
        on("(", goto("function_name")),
        on([...IDENTIFIER_TERMINATORS, ...PROBE_OPERATORS], goto(TOKENS.identifier)),
      ],
    },

    // call-site identifier: the grammar emits these as `function` directly
    // now that the probe has already detected the trailing `(`. render-
    // time fidelity downgrade remaps `function` to `identifier` for
    // consumers that want the coarser classification. skips the
    // reclassifier pass entirely.
    function_name: {
      rules: [
        match(NAME_CHARS, TOKENS.function),
        match("(", TOKENS.punctuation, goto("function_body")),
        on(JS_SPACE),
      ],
    },

    // -------------------------------------------------------------------------
    // function_body — inside call-site parentheses (top-level context)
    // -------------------------------------------------------------------------
    function_body: function_body_state(keywordsLiterals("regex_allow", "division")),

    // -------------------------------------------------------------------------
    // paren_group — nested parentheses inside function arguments
    // -------------------------------------------------------------------------
    paren_group: paren_group_state(keywordsLiterals(null, "paren_value", "paren_control_head")),
    paren_value: paren_value_state(keywordsLiterals("paren_group", null, "paren_control_head")),
    // a head in a function body inside a group, as in `f(() => { if (a) /b/; })`
    paren_control_head: control_head_state("paren_group", "paren_value"),
    paren_open: paren_open_state,
    paren_name: paren_name_state,
    ...regex_literal_states("paren_regex_pattern", "paren_regex_flags", "paren_value", LINE_BREAK),

    call_operand: call_operand_state("division"),
    call_operand_tmpl: call_operand_state("tmpl_division"),

    member_access_paren,

    // -------------------------------------------------------------------------
    // control statement heads
    // -------------------------------------------------------------------------
    // `catch {` has no paren, and a block follows it
    control_head: control_head_state("statement", "statement", "division"),
    ...declaration_states,
    ...type_group_states("type_params", "<", ">", keywordsLiterals(null, null), TOKENS.operator),
    ...case_value_states(keywordsLiterals(null, null)),
    ...statement_probe_states,
    // a head inside a head, as in `if (() => { if (a) /re/ })`
    head_control_head: control_head_state("head_statement", "head_division"),
    head_regex_allow: head_regex_allow_state(
      keywordsLiterals(null, "head_division", "head_control_head", HEAD_START_WORDS),
      [match(OP_EXPRESSION_START, TOKENS.operator)],
    ),
    head_statement: head_regex_allow_state(
      keywordsLiterals(null, "head_division", "head_control_head", HEAD_START_WORDS),
      [match(OP_EXPRESSION_START, TOKENS.operator)],
      HEAD_BLOCK_OPEN,
    ),
    head_division: head_division_state(
      keywordsLiterals("head_regex_allow", null, "head_control_head", HEAD_AFTER_VALUE_WORDS),
    ),
    head_paren: head_paren_state,
    head_paren_close: head_paren_close_state,
    head_declaration: head_declaration_state,
    head_member_access: member_access("head_division", "head_identifier_probe"),
    head_identifier_probe: {
      mode: "probe",
      fallback: "head_identifier",
      rules: [
        on("(", goto("head_function_name")),
        on([...IDENTIFIER_TERMINATORS, ...PROBE_OPERATORS], goto("head_identifier")),
      ],
    },
    // pushes for its own call, the probe saw the open paren first so a closing paren
    // seen here is the one the pop hands back
    head_function_name: {
      rules: [
        match(NAME_CHARS, TOKENS.function),
        match("(", TOKENS.punctuation, enter("head_group_open")),
        match(")", TOKENS.punctuation, goto("head_paren_close")),
        on(JS_SPACE),
        // a `}` the call never opened pops back here, the head reads on after a value
        fallback(goto("head_division")),
      ],
    },
    head_identifier: head_identifier_state,
    ...regex_literal_states("head_regex_pattern", "head_regex_flags", "head_division"),
    head_group_open: head_group_open_state,
    ...regex_literal_states(
      "head_group_regex_pattern",
      "head_group_regex_flags",
      "head_division",
      LINE_BREAK,
    ),

    // -------------------------------------------------------------------------
    // Number states — argument/group context (pop back on exit)
    // Each continuation accepts `_` as a numeric separator.
    // the entry pushes the only frame, phases move with goto and every exit pops it with leave
    // -------------------------------------------------------------------------
    number_arg: {
      rules: [
        match(["_", DIGIT], TOKENS.number),
        match(".", TOKENS.number, goto("decimal_number_arg")),
        match(["e", "E"], TOKENS.number, goto("exponent_sign_arg")),
        match("n", TOKENS.number, leave()),
        fallback(leave()),
      ],
    },

    decimal_number_arg: {
      rules: [
        match(["_", DIGIT], TOKENS.number),
        match(["e", "E"], TOKENS.number, goto("exponent_sign_arg")),
        fallback(leave()),
      ],
    },

    exponent_sign_arg: {
      rules: [
        match(["+", "-"], TOKENS.number, goto("exponent_digits_arg")),
        match(DIGIT, TOKENS.number, goto("exponent_digits_arg")),
        fallback(leave()),
      ],
    },

    exponent_digits_arg: {
      rules: [match(["_", DIGIT], TOKENS.number), fallback(leave())],
    },

    hex_number_arg: {
      rules: [
        match(["_", HEX], TOKENS.number),
        match("n", TOKENS.number, leave()),
        fallback(leave()),
      ],
    },

    binary_number_arg: {
      rules: [
        match(["_", "0", "1"], TOKENS.number),
        match("n", TOKENS.number, leave()),
        fallback(leave()),
      ],
    },

    octal_number_arg: {
      rules: [
        match(["_", range([["0", "7"]])], TOKENS.number),
        match("n", TOKENS.number, leave()),
        fallback(leave()),
      ],
    },

    // -------------------------------------------------------------------------
    // identifier — reached via probe; handles trailing punctuation/ops
    // -------------------------------------------------------------------------
    identifier: {
      rules: [
        match(NAME_CHARS, TOKENS.identifier),
        // a slash ends the name: division reads a comment, as in
        // `a/* note */ / 2`, or the operator
        on("/", goto("division")),
        // Tagged template literal — backtick after identifier (e.g. html`...`)
        TEMPLATE_LITERAL,
        // Opening brackets after an identifier, division pushes a brace
        match(["(", "["], TOKENS.punctuation, goto("regex_allow")),
        on(["{", "}"], goto("division")),
        // Closing brackets after an identifier
        match([")", "]"], TOKENS.punctuation, goto("division")),
        // Comma, semicolon, and `:` delimiters — `:` separates property
        // key from value, label name from statement, parameter from
        // type annotation, ternary from alternate.
        TOP_STATEMENT_END,
        match([",", ":"], TOKENS.punctuation, goto("regex_allow")),
        // Dot accessor — the name after it is never a keyword.
        ...member_access_entry("member_access"),
        // a postfix operator leaves the value standing
        match(POSTFIX_OPERATORS, TOKENS.operator, goto("division")),
        TOP_ARROW,
        // every other operator goes sideways to regex_allow, / and /= included
        match([...OP_AFTER_VALUE, "/"], TOKENS.operator, goto("regex_allow")),
        // Whitespace after identifier → switch to division context
        on(JS_SPACE, goto("division")),
      ],
    },

    // -------------------------------------------------------------------------
    // division — after values or closing brackets; `/` is the division operator
    // -------------------------------------------------------------------------
    division: {
      rules: [
        ...js_common,
        TOP_ARROW,
        ...operators_after_value("regex_allow", null),
        ...SWITCH_CLAUSES,
        // a class after a value starts a statement, as after a line break.
        // `function` may follow `async`, which reads as a value
        keyword(["class"], goto("decl_class")),
        ...keywordsLiterals("regex_allow", null, "control_head", undefined, "statement"),

        // Opening brackets — after these, `/` is regex
        match(["(", "["], TOKENS.punctuation, goto("regex_allow")),
        TOP_BRACE_OPEN,
        // Here, `/` is division — `operators(...)` covers `/=`; bare `/` is its own rule
        match("/", TOKENS.operator, goto("after_slash")),

        // Punctuation. `:` separates a key/label/ternary alternate from
        // its value — go back to regex_allow for the right-hand side.
        match([")", "]"], TOKENS.punctuation),
        TOP_BRACE_CLOSE,
        TOP_STATEMENT_END,
        match([",", ":"], TOKENS.punctuation, goto("regex_allow")),
        ...member_access_entry("member_access"),

        // Identifiers
        on(NAME_START, goto("identifier_probe")),
      ],
    },

    // -------------------------------------------------------------------------
    // Number states — top-level (sideways to division on exit)
    //
    // Each continuation rule accepts `_` as a numeric separator (ES2021),
    // so literals like `1_000_000` or `0xFF_FF_FF` are one number token.
    // entered sideways, so phases move with goto too, an enter here leaks a frame per literal
    // -------------------------------------------------------------------------
    number: {
      rules: [
        match(["_", DIGIT], TOKENS.number),
        match(".", TOKENS.number, goto("decimal_number")),
        match(["e", "E"], TOKENS.number, goto("exponent_sign")),
        match("n", TOKENS.number, goto("division")),
        fallback(goto("division")),
      ],
    },

    decimal_number: {
      rules: [
        match(["_", DIGIT], TOKENS.number),
        match(["e", "E"], TOKENS.number, goto("exponent_sign")),
        fallback(goto("division")),
      ],
    },

    exponent_sign: {
      rules: [
        match(["+", "-"], TOKENS.number, goto("exponent_digits")),
        match(DIGIT, TOKENS.number, goto("exponent_digits")),
        fallback(goto("division")),
      ],
    },

    exponent_digits: {
      rules: [match(["_", DIGIT], TOKENS.number), fallback(goto("division"))],
    },

    hex_number: {
      rules: [
        match(["_", HEX], TOKENS.number),
        match("n", TOKENS.number, goto("division")),
        fallback(goto("division")),
      ],
    },

    binary_number: {
      rules: [
        match(["_", "0", "1"], TOKENS.number),
        match("n", TOKENS.number, goto("division")),
        fallback(goto("division")),
      ],
    },

    octal_number: {
      rules: [
        match(["_", range([["0", "7"]])], TOKENS.number),
        match("n", TOKENS.number, goto("division")),
        fallback(goto("division")),
      ],
    },

    // -------------------------------------------------------------------------
    // String body states — pushed from STRING_DOUBLE / STRING_SINGLE.
    //
    // escapes route to the shared esc_* sub-machine so each escape
    // sequence emits its own `string_escape` token:
    //   - `\u{...}` → esc_u_braces (arbitrary hex + closing `}`)
    //   - `\uNNNN`  → esc_u4_d1 .. esc_u4_d4 (up to 4 hex digits)
    //   - `\xNN`    → esc_hex_d1, esc_hex_d2 (up to 2 hex digits)
    //   - `\X`      → esc_simple (any single char, incl. `\n`, `\\`,
    //                 `\"`, `\'`, `\0`, `\<newline>` line continuation)
    //
    // the longer matches come first so `\u{` wins over `\u` and `\u`
    // wins over `\`.
    // -------------------------------------------------------------------------
    string_double: {
      rules: [
        match("\\u{", TOKENS.string_escape, enter("esc_u_braces")),
        match("\\u", TOKENS.string_escape, enter("esc_u4_d1")),
        match("\\x", TOKENS.string_escape, enter("esc_hex_d1")),
        match("\\", TOKENS.string_escape, enter("esc_simple")),
        match('"', TOKENS.string, leave()),
        fallback({ token: TOKENS.string }),
      ],
    },

    string_single: {
      rules: [
        match("\\u{", TOKENS.string_escape, enter("esc_u_braces")),
        match("\\u", TOKENS.string_escape, enter("esc_u4_d1")),
        match("\\x", TOKENS.string_escape, enter("esc_hex_d1")),
        match("\\", TOKENS.string_escape, enter("esc_simple")),
        match("'", TOKENS.string, leave()),
        fallback({ token: TOKENS.string }),
      ],
    },

    // -------------------------------------------------------------------------
    // shared escape sub-states — used by string_double, string_single,
    // and template_literal. every sub-state emits `string_escape`; the
    // final consumed char uses `leave()` (or the 1-char fallback exits)
    // to pop back to the parent string/template body. partial matches
    // like `\x` (no hex digits) unwind via `fallback(leave())` without
    // consuming, so the parent body re-processes the char normally.
    // -------------------------------------------------------------------------
    esc_simple: {
      rules: [fallback({ token: TOKENS.string_escape, exit: true })],
    },

    esc_hex_d1: {
      rules: [match(HEX, TOKENS.string_escape, goto("esc_hex_d2")), fallback(leave())],
    },
    esc_hex_d2: {
      rules: [match(HEX, TOKENS.string_escape, leave()), fallback(leave())],
    },

    esc_u4_d1: {
      rules: [match(HEX, TOKENS.string_escape, goto("esc_u4_d2")), fallback(leave())],
    },
    esc_u4_d2: {
      rules: [match(HEX, TOKENS.string_escape, goto("esc_u4_d3")), fallback(leave())],
    },
    esc_u4_d3: {
      rules: [match(HEX, TOKENS.string_escape, goto("esc_u4_d4")), fallback(leave())],
    },
    esc_u4_d4: {
      rules: [match(HEX, TOKENS.string_escape, leave()), fallback(leave())],
    },

    esc_u_braces: {
      rules: [
        match(HEX, TOKENS.string_escape),
        match("}", TOKENS.string_escape, leave()),
        fallback(leave()),
      ],
    },

    // -------------------------------------------------------------------------
    // Template literal
    //
    // escapes route through the same esc_* sub-machine as strings so
    // `\`` is an escape (doesn't terminate the template) and `\n` /
    // `\u{...}` etc. emit as `string_escape` for themeable contrast
    // against the surrounding `template` content.
    // -------------------------------------------------------------------------
    template_literal: {
      rules: [
        match("${", TOKENS.punctuation, enter("tmpl_expression")),
        match("\\u{", TOKENS.string_escape, enter("esc_u_braces")),
        match("\\u", TOKENS.string_escape, enter("esc_u4_d1")),
        match("\\x", TOKENS.string_escape, enter("esc_hex_d1")),
        match("\\", TOKENS.string_escape, enter("esc_simple")),
        match("`", TOKENS.template, leave()),
        fallback({ token: TOKENS.template }),
      ],
    },

    // -------------------------------------------------------------------------
    // tmpl_regex_allow — inside `${...}`, "expression expected" context
    //
    // Pushed from template_literal on `${`. Transitions between tmpl_* states
    // use `goto` (sideways) to keep depth constant, EXCEPT for `{` which
    // pushes (enters) `tmpl_regex_allow` recursively to track brace depth.
    // This makes `}` pop one brace level at a time — the interpolation only
    // truly ends when the stack pops back to `template_literal`, which
    // naturally handles nested object literals, function bodies, and block
    // statements inside `${...}` expressions like `${fn({a: 1})}`.
    // -------------------------------------------------------------------------
    tmpl_regex_allow: {
      rules: [
        literal_value("tmpl_block_brace", TMPL_LITERAL_STARTS),
        ...js_tmpl_start_common,
        match(OP_EXPRESSION_START, TOKENS.operator),
        ...keywordsLiterals(null, "tmpl_division", "tmpl_control_head"),

        match("}", TOKENS.punctuation, leave()),
        regex_literal("regex_pattern_tmpl"),
        // `{` pushes tmpl_regex_allow recursively — tracks brace depth.
        match("{", TOKENS.punctuation, enter("tmpl_regex_allow")),
        match(["(", "["], TOKENS.punctuation, goto("tmpl_expression")),
        match([")", "]"], TOKENS.punctuation, goto("tmpl_division")),
        ...member_access_entry("member_access_tmpl"),
        match([";", ",", ":"], TOKENS.punctuation),

        on(NAME_START, goto("identifier_probe_tmpl")),
      ],
    },

    // -------------------------------------------------------------------------
    // tmpl_division — after a value inside `${...}`; `/` is division
    // -------------------------------------------------------------------------
    tmpl_division: { rules: [...tmpl_line_end, ...js_tmpl_division_rules] },
    tmpl_block_brace: tmpl_block_brace_state(js_tmpl_division_rules),
    // a head in `${…}`, as in `${() => { if (a) /b/ }}`
    tmpl_control_head: control_head_state("tmpl_regex_allow", "tmpl_division"),

    // -------------------------------------------------------------------------
    // identifier_probe_tmpl — tmpl-aware version of identifier_probe
    //
    // Same probe semantics as the base identifier_probe, but fallbacks /
    // matches to tmpl-aware targets so function-call detection keeps us in
    // the interpolation universe.
    // -------------------------------------------------------------------------
    identifier_probe_tmpl: {
      mode: "probe",
      fallback: "identifier_tmpl",
      rules: [
        on("(", goto("function_name_tmpl")),
        on([...IDENTIFIER_TERMINATORS, ...PROBE_OPERATORS], goto("identifier_tmpl")),
      ],
    },

    // -------------------------------------------------------------------------
    // function_name_tmpl — call-site identifier inside `${...}`. mirror of
    // function_name; emits `function` directly (probe already confirmed
    // the trailing `(`), with render-time downgrade for fidelity.
    // -------------------------------------------------------------------------
    function_name_tmpl: {
      rules: [
        match(NAME_CHARS, TOKENS.function),
        match("(", TOKENS.punctuation, goto("function_body_tmpl")),
        on(JS_SPACE),
      ],
    },

    // -------------------------------------------------------------------------
    // function_body_tmpl — call-site args inside `${...}`. Mirror of base
    // function_body but transitions to tmpl_division on `)` so we stay in
    // the interpolation universe. `{` pushes tmpl_regex_allow to track
    // brace depth and `}` leaves so nested object literals inside call
    // arguments (like `${fn({a: 1})}`) work correctly.
    // -------------------------------------------------------------------------
    function_body_tmpl: {
      rules: [
        on(CALL_OPERAND_START, goto("call_operand_tmpl")),
        ...js_comments,
        ...TMPL_ARGUMENT_KEYWORDS,

        match(")", TOKENS.punctuation, goto("tmpl_division")),
        match(",", TOKENS.punctuation),

        match(["===", "!=="], TOKENS.operator),
        match(["--", "++", "<=", ">=", "==", "!=", "&&", "||"], TOKENS.operator),
        match(["-", "+", "<", ">", "=", "!", "&", "|", "?", "*", "~", "^", "%"], TOKENS.operator),
        regex_literal("regex_pattern_tmpl"),

        // Brace-depth tracking inside interpolation: `{` pushes, `}` pops.
        match("{", TOKENS.punctuation, enter("tmpl_regex_allow")),
        match("}", TOKENS.punctuation, leave()),
        match(["[", "]"], TOKENS.punctuation),
        match([";", ".", ":"], TOKENS.punctuation),

        on(NAME_START, goto("identifier_probe_tmpl")),
      ],
    },

    // -------------------------------------------------------------------------
    // identifier_tmpl — inside an identifier inside `${...}`
    //
    // Entered from identifier_probe_tmpl's fallback when the identifier is
    // NOT a function call. Mirrors the base `identifier` state with tmpl_*
    // targets; `}` is carved out as `leave()` so the closing brace of the
    // interpolation pops directly back to template_literal.
    // -------------------------------------------------------------------------
    identifier_tmpl: {
      rules: [
        match(NAME_CHARS, TOKENS.identifier),
        on("/", goto("tmpl_division")),
        // Tagged template literal inside an interpolation
        TEMPLATE_LITERAL,
        // `{` pushes a new brace level so `}` pops one level at a time
        // — required for `${ obj.method({a: 1}) }` and similar.
        match("{", TOKENS.punctuation, enter("tmpl_regex_allow")),
        match(["(", "["], TOKENS.punctuation, goto("tmpl_expression")),
        match("}", TOKENS.punctuation, leave()),
        match([")", "]"], TOKENS.punctuation, goto("tmpl_division")),
        match([";", ":"], TOKENS.punctuation, goto("tmpl_regex_allow")),
        match(",", TOKENS.punctuation, goto("tmpl_expression")),
        ...member_access_entry("member_access_tmpl"),
        match(POSTFIX_OPERATORS, TOKENS.operator, goto("tmpl_division")),
        match("=>", TOKENS.operator, goto("tmpl_regex_allow")),
        match([...OP_AFTER_VALUE_NO_ARROW, "/"], TOKENS.operator, goto("tmpl_expression")),
        on(JS_SPACE, goto("tmpl_division")),
      ],
    },

    // -------------------------------------------------------------------------
    // Regex pattern states. A regex ends in the division state of the
    // expression it started in
    // -------------------------------------------------------------------------
    ...regex_literal_states("regex_pattern_division", "regex_flags_division", "division"),
    ...regex_literal_states("regex_pattern_tmpl", "regex_flags_tmpl", "tmpl_block_brace"),

    regex_escape: {
      rules: [fallback({ token: TOKENS.regex, exit: true })],
    },

    regex_class: {
      rules: [
        match("]", TOKENS.regex, leave()),
        match("\\", TOKENS.regex, enter("regex_class_escape")),
        fallback({ token: TOKENS.regex }),
      ],
    },

    regex_class_escape: {
      rules: [fallback({ token: TOKENS.regex, exit: true })],
    },
  },
});
