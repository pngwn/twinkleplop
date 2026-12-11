// TypeScript grammar — extends JavaScript with type annotations, decorators,
// access modifiers, and TypeScript-specific keywords.
//
// Scope:
//   - Everything JavaScript supports (inherited via shared building blocks)
//   - TypeScript keywords: type, interface, enum, namespace, declare, abstract,
//     public, private, protected, readonly, override, accessor, etc.
//   - Type assertion operators: as, satisfies
//   - Type-level operators: keyof, infer, is
//   - Built-in type names: number, string, boolean, any, never, void, unknown, etc.
//   - Decorators: @expression syntax
//
// Known limitations:
//   - Type annotations after `:` are not tracked as a separate context. The `:`
//     is always tokenized as an operator. Built-in type names are highlighted
//     correctly but custom type names (e.g. User, Promise) appear as identifiers.
//   - Generic type parameters `<T>` are not distinguished from comparison
//     operators. The contents still highlight correctly (keywords/identifiers).
//   - No JSX/TSX support. A separate tsx grammar would be needed.
//   - Contextual keywords (type, interface, etc.) are always highlighted as
//     keywords at grammar level. The reclassifier reclaims the member
//     positions -- property keys, member access, method names -- but a
//     reserved word used as a plain variable name still reads as a keyword.
//   - Generic function calls like `foo<T>()` highlight foo as identifier, not
//     function, because the probe does not scan past `<...>` to see `(`.
//   - Mapped type modifiers (-readonly, +readonly, -?, +?) are not specially
//     handled.

import {
  ALNUM,
  LETTER,
  enter,
  fallback,
  goto,
  keyword,
  leave,
  match,
  on,
  to,
} from "@twinkleplop/core";

import { define_grammar } from "@twinkleplop/core/compile";
import * as TOKENS from "@twinkleplop/core/tokens";

import {
  BOOLEAN_LITERALS,
  KEYWORDS,
  OP_EXPRESSION_START,
  REGEX_PRECEDING_KEYWORDS,
  REGEX_PRECEDING_KEYWORDS_OUTSIDE_HEAD,
  SPECIAL_VALUES,
  division_keywords,
  function_body_state,
  head_division_state,
  head_regex_allow_state,
  HEAD_BLOCK_OPEN,
  after_of,
  js_common,
  member_access_entry,
  operators_after_value,
  paren_group_state,
  paren_value_state,
  raw_grammar as js_grammar,
  js_tmpl_common,
  js_tmpl_start_common,
  TMPL_LITERAL_STARTS,
  tmpl_block_brace_state,
  tmpl_line_end,
  literal_value,
  regex_literal,
  NAME_START,
  private_name,
} from "@twinkleplop/javascript";

// ---------------------------------------------------------------------------
// custom token types
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// TypeScript keyword sets
// ---------------------------------------------------------------------------

const TS_KEYWORDS = [
  // declarations
  "type",
  "interface",
  "enum",
  "namespace",
  "module",
  // modifiers
  "declare",
  "abstract",
  "readonly",
  "public",
  "private",
  "protected",
  "override",
  "accessor",
  // type operators (contextual)
  "as",
  "satisfies",
  "keyof",
  "infer",
  "is",
  // resource management
  "using",
  // class
  "implements",
];

// all TS keywords route to division (none precede regex).
const ALL_KEYWORDS = [...KEYWORDS, ...TS_KEYWORDS];
const ALL_DIVISION_KEYWORDS = ALL_KEYWORDS.filter((k) => !REGEX_PRECEDING_KEYWORDS.includes(k));

// ---------------------------------------------------------------------------
// parameterized rule factories (extended for TypeScript)
// ---------------------------------------------------------------------------

// `?.` is owned by member_access_entry, so the name after it is never
// read as a keyword; every state below carries that entry.
const ts_operators = (after: string | null) =>
  match(OP_EXPRESSION_START, TOKENS.operator, to(after));

// a bare ! after a value asserts non null so / stays division
// it must precede the operator set to win the tie on !
const non_null_assertion = (div_dest: string | null) => match("!", TOKENS.operator, to(div_dest));

// head_dest takes the keywords that open a control statement head, left out they go to div_dest.
// regex_words as in the javascript keywordsLiterals: `of` is a keyword only in a `for` head
const ts_keywords_literals = (
  regex_dest: string | null,
  div_dest: string | null,
  head_dest?: string,
  regex_words: string[] = REGEX_PRECEDING_KEYWORDS_OUTSIDE_HEAD,
) => [
  keyword(regex_words, to(regex_dest)),
  ...division_keywords(ALL_DIVISION_KEYWORDS, div_dest, head_dest),
  keyword(SPECIAL_VALUES, to(div_dest)),
  // grammar-native booleans (matches JS).
  keyword(BOOLEAN_LITERALS, to(div_dest), "boolean"),
];

// ---------------------------------------------------------------------------
// grammar
// ---------------------------------------------------------------------------

const ts_tmpl_division_rules = [
  ...js_tmpl_common,
  non_null_assertion(null),
  ...operators_after_value("tmpl_regex_allow", null),
  ...ts_keywords_literals("tmpl_regex_allow", null, undefined, REGEX_PRECEDING_KEYWORDS),

  // decorator: `@` sigil enters a dedicated state that extends the
  // decorator span across the identifier chain (`@foo`, `@foo.bar`,
  // `@foo.bar.Baz`). single-char emissions coalesce into one span.
  match("@", TOKENS.decorator, enter("decorator")),

  match("}", TOKENS.punctuation, leave()),
  // `{` pushes tmpl_regex_allow to track brace depth.
  match("{", TOKENS.punctuation, enter("tmpl_regex_allow")),
  match(["(", "["], TOKENS.punctuation, goto("tmpl_regex_allow")),
  match("/", TOKENS.operator, goto("tmpl_regex_allow")),
  match([")", "]"], TOKENS.punctuation),
  match([";", ",", ":"], TOKENS.punctuation, goto("tmpl_regex_allow")),
  ...member_access_entry("member_access_tmpl"),

  on(NAME_START, goto("identifier_probe_tmpl")),
  private_name("private_name_tmpl"),
];

export default define_grammar({
  name: "typescript",

  states: {
    // inherit all JS states unchanged
    ...js_grammar.states,

    // ---------------------------------------------------------------------
    // decorator — continuation after `@`. consumes identifier chars and
    // `.` so `@foo.bar.Baz` stays one decorator span. exits on any other
    // char (whitespace, `(`, etc.) and resumes at the outer state. each
    // rule emits a single-char decorator token; the tokenizer merges
    // same-type adjacent emissions into one span.
    // ---------------------------------------------------------------------
    decorator: {
      rules: [match(["_", "$", ".", ALNUM], TOKENS.decorator), fallback(leave())],
    },

    identifier: {
      rules: [non_null_assertion("division"), ...js_grammar.states.identifier.rules],
    },
    identifier_tmpl: {
      rules: [non_null_assertion("tmpl_division"), ...js_grammar.states.identifier_tmpl.rules],
    },

    // ---------------------------------------------------------------------
    // call arguments — the shared states, rebuilt with the TypeScript
    // keyword set so `fn(x as Foo)` and `fn(<T>y)` read correctly. the
    // JavaScript versions inherited via `js_grammar.states` would only
    // know the JavaScript words.
    // ---------------------------------------------------------------------
    function_body: function_body_state(ts_keywords_literals("regex_allow", "division")),
    paren_group: paren_group_state(ts_keywords_literals(null, "paren_value", "paren_control_head")),
    paren_value: paren_value_state(
      ts_keywords_literals("paren_group", null, "paren_control_head"),
      [non_null_assertion(null)],
    ),

    // ---------------------------------------------------------------------
    // control statement heads, rebuilt with the typescript keywords and the
    // non null ! so casts and assertions read correctly inside a head
    // ---------------------------------------------------------------------
    head_regex_allow: head_regex_allow_state(
      ts_keywords_literals(null, "head_division", "head_control_head", REGEX_PRECEDING_KEYWORDS),
      [match(OP_EXPRESSION_START, TOKENS.operator)],
    ),
    head_statement: head_regex_allow_state(
      ts_keywords_literals(null, "head_division", "head_control_head", REGEX_PRECEDING_KEYWORDS),
      [match(OP_EXPRESSION_START, TOKENS.operator)],
      HEAD_BLOCK_OPEN,
    ),
    head_division: head_division_state(
      ts_keywords_literals("head_regex_allow", null, "head_control_head", REGEX_PRECEDING_KEYWORDS),
      [non_null_assertion(null)],
    ),
    head_identifier: {
      rules: [non_null_assertion("head_division"), ...js_grammar.states.head_identifier.rules],
    },

    // ---------------------------------------------------------------------
    // regex_allow — initial state; `/` starts a regex here
    // override: TS keywords + built-in types + decorator
    // ---------------------------------------------------------------------
    regex_allow: {
      rules: [
        literal_value("division"),
        ...js_common,
        ts_operators(null),
        ...ts_keywords_literals(null, "division", "control_head"),

        // decorator: `@` sigil enters a dedicated state that extends the
        // decorator span across the identifier chain (`@foo`, `@foo.bar`,
        // `@foo.bar.Baz`). single-char emissions coalesce into one span.
        match("@", TOKENS.decorator, enter("decorator")),

        // regex
        regex_literal("regex_pattern_division"),

        // punctuation. `:` is a separator (type annotation, ternary,
        // property key, label) — emitted as punctuation, not operator.
        match(["(", "{", "["], TOKENS.punctuation),
        match([")", "}", "]"], TOKENS.punctuation, goto("division")),
        ...member_access_entry("member_access"),
        match([";", ",", ":"], TOKENS.punctuation),

        // identifiers
        on(NAME_START, goto("identifier_probe")),
        private_name("private_name"),
      ],
    },

    // ---------------------------------------------------------------------
    // division — after values or closing brackets; `/` is division
    // override: TS keywords + built-in types + decorator
    // ---------------------------------------------------------------------
    division: {
      rules: [
        ...js_common,
        non_null_assertion(null),
        ...operators_after_value("regex_allow", null),
        ...ts_keywords_literals("regex_allow", null, "control_head"),

        // decorator: `@` sigil enters a dedicated state that extends the
        // decorator span across the identifier chain (`@foo`, `@foo.bar`,
        // `@foo.bar.Baz`). single-char emissions coalesce into one span.
        match("@", TOKENS.decorator, enter("decorator")),

        // opening brackets — after these, `/` is regex
        match(["(", "{", "["], TOKENS.punctuation, goto("regex_allow")),
        // `/` is division
        match("/", TOKENS.operator, goto("regex_allow")),

        // punctuation. `:` separates a key/label/ternary alternate from
        // its value or a name from its type annotation.
        match([")", "}", "]"], TOKENS.punctuation),
        match([";", ",", ":"], TOKENS.punctuation, goto("regex_allow")),
        ...member_access_entry("member_access"),

        // identifiers
        on(NAME_START, goto("identifier_probe")),
        private_name("private_name"),
      ],
    },

    // ---------------------------------------------------------------------
    // tmpl_regex_allow — inside `${...}`, expression expected
    // override: TS keywords + built-in types + decorator
    // ---------------------------------------------------------------------
    tmpl_regex_allow: {
      rules: [
        literal_value("tmpl_block_brace", TMPL_LITERAL_STARTS),
        ...js_tmpl_start_common,
        match(OP_EXPRESSION_START, TOKENS.operator),
        after_of("tmpl_after_of"),
        ...ts_keywords_literals(null, "tmpl_division", undefined, REGEX_PRECEDING_KEYWORDS),

        // decorator: `@` sigil enters a dedicated state that extends the
        // decorator span across the identifier chain (`@foo`, `@foo.bar`,
        // `@foo.bar.Baz`). single-char emissions coalesce into one span.
        match("@", TOKENS.decorator, enter("decorator")),

        match("}", TOKENS.punctuation, leave()),
        regex_literal("regex_pattern_tmpl"),
        // `{` pushes tmpl_regex_allow recursively to track brace depth.
        match("{", TOKENS.punctuation, enter("tmpl_regex_allow")),
        match(["(", "["], TOKENS.punctuation),
        match([")", "]"], TOKENS.punctuation, goto("tmpl_division")),
        ...member_access_entry("member_access_tmpl"),
        match([";", ",", ":"], TOKENS.punctuation),

        on(NAME_START, goto("identifier_probe_tmpl")),
        private_name("private_name_tmpl"),
      ],
    },

    // ---------------------------------------------------------------------
    // tmpl_division — after a value inside `${...}`; `/` is division
    // override: TS keywords + built-in types + decorator
    // ---------------------------------------------------------------------
    tmpl_division: { rules: [...tmpl_line_end, ...ts_tmpl_division_rules] },
    tmpl_block_brace: tmpl_block_brace_state(ts_tmpl_division_rules),
  },
});
