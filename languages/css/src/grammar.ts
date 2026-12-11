// CSS grammar — built with the @twinkleplop/core DSL helpers.
// Mirrors the original declarative grammar structure so tokenization output
// is identical; the refactor is purely surface-level (helpers + composition).

import {
  ALNUM,
  LETTER,
  HEX,
  DIGIT,
  astral_escape,
  enter,
  fallback,
  goto,
  leave,
  match,
  on,
  range,
  within,
} from "@twinkleplop/core";

import * as TOKENS from "@twinkleplop/core/tokens";
import { define_grammar } from "@twinkleplop/core/compile";
import type { GrammarRule, GrammarState } from "@twinkleplop/core";

// ---------------------------------------------------------------------------
// Shared rule fragments
// ---------------------------------------------------------------------------

const COMMENT = within("/*", "*/", TOKENS.comment);
// strings push an explicit body state so CSS hex escapes (`\HH`, 1-6 digits
// with optional single trailing whitespace) and bare `\X` escapes emit as
// distinct `string_escape` tokens. the body states themselves live on the
// grammar below; all callers share them so adding a new state that uses
// strings automatically gets escape tokenisation.
const STRING_DOUBLE = match('"', TOKENS.string, enter("string_double"));
const STRING_SINGLE = match("'", TOKENS.string, enter("string_single"));

const ID_SELECTOR = match("#", TOKENS.selector_id, enter("id_selector"));
const CLASS_SELECTOR = match(".", TOKENS.selector_class, enter("class_selector"));
const PSEUDO_ELEMENT = match("::", TOKENS.selector_pseudo, enter("pseudo_class"));
const PSEUDO_CLASS = match(":", TOKENS.selector_pseudo, enter("pseudo"));
const PARENT_SELECTOR = match("&", TOKENS.selector, enter("nested_selector"));

const HEX_COLOR = match("#", TOKENS.number, enter("hex_color"));
const CSS_VARIABLE = match("--", TOKENS.css_variable, enter("css_custom_property"));

const ATTRIBUTE_OPERATORS = match(["~=", "|=", "^=", "$=", "*=", "="], TOKENS.operator);
const COMBINATORS = match([">", "+", "~"], TOKENS.operator);

const ASTRAL = astral_escape(TOKENS.string_escape);
// an escape in a string or a name (css-syntax-3 §4.3.7) takes the same sub-machine
const ESCAPE = match("\\", TOKENS.string_escape, enter("esc_start"));
// css-syntax-3 §4.2: any non-ASCII char is a name char, as a letter is
const NON_ASCII = range([[0x80, 0xffff]]);

// ---------------------------------------------------------------------------
// Runs inside a block
//
// `probe_identifier` decides whether a word in a block is a property or a
// selector by reading on to the first `{`, `;` or `}`. every word before that
// character gets the same answer, so once it is decided the words that follow
// are read with it ("a run") instead of reading on to the same character again
// for each word, which made a run of words quadratic.
//
// a run reads exactly what `declaration` would, with the look-ahead's answer in
// place of each new look-ahead, and ends where the answer could change: on
// that `{`, `;` or `}`, and on anything the run does not read itself, which it
// hands back to `declaration` or to the state that reads it there. a comment
// can hold that character, so one that does hands the run back where it ends.
// a pseudo-class argument or attribute selector can hold it too, so a small
// look-ahead reads one first, and the run goes on past it only when it holds
// none.
// ---------------------------------------------------------------------------

type Kind = "sel" | "prop";

const T_CHARS = ["{", ";", "}"];

// what a comment reads, as `within` reads it
const ANY = range([[0, 0xffff]]);

// one gap, word, custom name, `&` and `&:x` state per answer
const run_states = (kind: Kind) => {
  const gap = `run_${kind}_gap`;
  const nested = `run_${kind}_nested`;
  const word =
    kind === "sel"
      ? [
          match([ALNUM, NON_ASCII], TOKENS.selector),
          match(["-", "_"], TOKENS.selector),
          on("\\", enter(`run_${kind}_escape_check`)),
          match(":", TOKENS.selector_pseudo, goto("run_sel_pseudo")),
          on("{", goto("selector")),
          fallback(goto(gap)),
        ]
      : [
          match([ALNUM, NON_ASCII], TOKENS.property),
          match(["-", "_"], TOKENS.property),
          on("\\", enter(`run_${kind}_escape_check`)),
          on(":", goto("property")),
          fallback(goto(gap)),
        ];
  return {
    [gap]: {
      rules: [
        match("/*", TOKENS.comment, goto(`run_${kind}_comment`)),
        on([...T_CHARS, "@"], leave()),
        // a selector run has a `{` ahead, so a `:` in it is a pseudo-class
        ...(kind === "sel"
          ? [PSEUDO_ELEMENT, match(":", TOKENS.selector_pseudo, goto("run_sel_pseudo"))]
          : [on(":", leave()), PSEUDO_ELEMENT]),
        match("--", TOKENS.css_variable, goto(`run_${kind}_custom`)),
        match("&", TOKENS.selector, goto(nested)),
        CLASS_SELECTOR,
        ID_SELECTOR,
        on([LETTER, NON_ASCII, "-", "\\"], goto(`run_${kind}_word`)),
        fallback({}),
      ],
    },
    [`run_${kind}_word`]: { rules: word },
    // an escape in a name. one that holds a `{`, `;` or `}` hands the run back
    // to the state that reads the word there, else the run reads it
    [`run_${kind}_escape_check`]: probe("run_escape", [
      on("\\\\", enter("run_escape")),
      on("\\"),
      on(T_CHARS, goto(kind === "sel" ? "selector" : "property")),
      fallback(enter("run_escape")),
    ]),
    // a comment as `COMMENT` reads it, which hands the run back after it if it
    // holds a `{`, `;` or `}`
    [`run_${kind}_comment`]: {
      rules: [
        match("*/", TOKENS.comment, goto(gap)),
        on(T_CHARS, goto("comment_in_handed_back_run")),
        match(ANY, TOKENS.comment),
      ],
    },
    [`run_${kind}_custom`]: {
      rules: [
        match(ALNUM, TOKENS.css_variable),
        match(["-", "_"], TOKENS.css_variable),
        on(":", goto("css_custom_property_declaration")),
        fallback(goto(gap)),
      ],
    },
    [nested]: {
      rules: [
        match(":", TOKENS.selector_pseudo, goto(`run_${kind}_nested_pseudo`)),
        PSEUDO_ELEMENT,
        CLASS_SELECTOR,
        ID_SELECTOR,
        on("[", enter("bracket_check")),
        on("{", goto("nested_selector")),
        COMBINATORS,
        fallback(goto(gap)),
      ],
    },
    [`run_${kind}_nested_pseudo`]: {
      rules: [
        match(LETTER, TOKENS.selector_pseudo),
        match("-", TOKENS.selector_pseudo),
        on("(", enter("paren_check_nested_1")),
        fallback(goto(nested)),
      ],
    },
  };
};

// a look-ahead never pops: a pop reads its character again in the state below.
// it moves on with a sideways move, which reads the character again in the
// state it goes to, or past one character in a state that reads it in a loop,
// so its stack stays as deep as where it started
const probe = (fallback_state: string, rules: GrammarRule[]): GrammarState => ({
  mode: "probe",
  fallback: fallback_state,
  rules,
});

// a look-ahead state that reads one `c` and goes on in `next`. two `c` in a
// row go to `twice`, as a loop on `c` would read both as one
const then = (fallback_state: string, c: string, next: string, twice: Partial<GrammarRule>) =>
  probe(fallback_state, [on(c + c, twice), on(c), fallback(goto(next))]);

// pseudo-class arguments read as deep as this, deeper ones go to `unsafe`
const MAX_PAREN_DEPTH = 8;

// reads pseudo-class arguments as `parentheses` does, to their `)`, one state
// per depth. with no `{`, `;` or `}` in them the run reads them, else `unsafe`
// does, which reads them and what follows as `declaration` would
const paren_check = (name: string, unsafe: string) => {
  const depth = (d: number): Partial<GrammarRule> =>
    d === 0 ? enter("run_paren_open") : d > MAX_PAREN_DEPTH ? goto(unsafe) : goto(`${name}_${d}`);
  const states: Record<string, GrammarState> = {};
  for (let d = 1; d <= MAX_PAREN_DEPTH; d++) {
    states[`${name}_${d}`] = probe("run_paren_open", [
      on("(", d === MAX_PAREN_DEPTH ? goto(unsafe) : goto(`${name}_open_${d + 1}`)),
      on(")", d === 1 ? depth(0) : goto(`${name}_close_${d}`)),
      on(T_CHARS, goto(unsafe)),
    ]);
    if (d === 1) continue;
    states[`${name}_open_${d}`] = then("run_paren_open", "(", `${name}_${d}`, depth(d + 1));
    states[`${name}_close_${d}`] = then("run_paren_open", ")", `${name}_${d - 1}`, depth(d - 2));
  }
  return states;
};

// a `pseudo` state as it is under `owner`, so the arguments of a pseudo-class
// the run hands back end where they end there
const pseudo_under = (owner: string): GrammarState => ({
  rules: [
    match(LETTER, TOKENS.selector_pseudo),
    match("-", TOKENS.selector_pseudo),
    match("(", TOKENS.punctuation, enter("parentheses")),
    fallback(goto(owner)),
  ],
});

// reads an attribute selector after `&` as `brackets` does, to its `]`, with
// its strings as `string_double` and `string_single` read them
const bracket_check = (): Record<string, GrammarState> => {
  const states: Record<string, GrammarState> = {
    bracket_check: probe("run_bracket_open", [
      on("]", enter("run_bracket_open")),
      on('"', goto("bracket_check_open_double")),
      on("'", goto("bracket_check_open_single")),
      on(T_CHARS, goto("nested_selector")),
    ]),
  };
  for (const [quote, kind] of [
    ['"', "double"],
    ["'", "single"],
  ]) {
    const body = `bracket_check_${kind}`;
    states[`bracket_check_open_${kind}`] = then(
      "run_bracket_open",
      quote,
      body,
      goto("bracket_check"),
    );
    states[body] = probe("run_bracket_open", [
      on(["\\\\", `\\${quote}`]),
      on(quote, goto(`bracket_check_close_${kind}`)),
      on(T_CHARS, goto("nested_selector")),
    ]);
    states[`bracket_check_close_${kind}`] = then(
      "run_bracket_open",
      quote,
      "bracket_check",
      goto(body),
    );
  }
  return states;
};

/**
 * Simplified CSS Grammar — no nested block tracking.
 * @type {import("@twinkleplop/core").Grammar}
 */
export default define_grammar({
  name: "css",
  states: {
    // Top level — looking for selectors and at-rules
    main: {
      rules: [
        COMMENT,

        STRING_DOUBLE,
        STRING_SINGLE,

        // At-rules
        match("@", TOKENS.keyword, enter("at_rule")),

        // Start of declaration block
        match("{", TOKENS.punctuation, enter("declaration")),

        // Closing brace at top level (ignore)
        match("}", TOKENS.punctuation),

        // Other punctuation
        match([";", ")", "]", ","], TOKENS.punctuation),
        match("(", TOKENS.punctuation, enter("parentheses")),
        match("[", TOKENS.punctuation, enter("brackets")),

        // Selectors — IDs and classes
        ID_SELECTOR,
        CLASS_SELECTOR,

        // Pseudo-selectors and pseudo-elements
        PSEUDO_ELEMENT,
        PSEUDO_CLASS,

        // Attribute selector operators
        ATTRIBUTE_OPERATORS,

        // Combinators
        COMBINATORS,

        // Universal selector
        match("*", TOKENS.selector),

        // Numbers (for things like nth-child)
        on("-", enter("negative_number_or_identifier")),
        match(DIGIT, TOKENS.number, enter("number")),

        // Element selectors
        match([LETTER, NON_ASCII], TOKENS.selector, enter("identifier")),
        on("\\", enter("leading_escape")),
      ],
    },

    // a name that starts with an escape: `identifier` reads it from the `\`
    leading_escape: {
      mode: "probe",
      fallback: "identifier",
      rules: [on("\\", enter("identifier"))],
    },

    // Inside a declaration block — properties and nested selectors
    declaration: {
      rules: [
        COMMENT,

        // End of block
        match("}", TOKENS.punctuation, leave()),

        // Another block opening (nested selectors): push another
        // declaration state for the nested block.
        match("{", TOKENS.punctuation, enter("declaration")),

        // Semicolon ends a property declaration
        match(";", TOKENS.punctuation),

        // At-rules in declarations
        match("@", TOKENS.keyword, enter("at_rule")),

        // Parent selector for nested CSS
        PARENT_SELECTOR,

        // Pseudo-element
        PSEUDO_ELEMENT,

        // CSS custom properties (variables) — treated as properties
        // that go directly to value state.
        match("--", TOKENS.css_variable, enter("css_custom_property_declaration")),

        // Identifiers, class / ID selectors and colons — could start a
        // property or a nested selector (`.b:hover {`, `:hover {`).
        // Use probe state to disambiguate.
        on("-", enter("probe_identifier")),
        on([LETTER, NON_ASCII, "\\", ".", "#"], enter("probe_identifier")),
        on(":", enter("probe_colon")),
      ],
    },

    // After a colon — we're in property value mode
    value: {
      rules: [
        COMMENT,

        STRING_DOUBLE,
        STRING_SINGLE,

        // End of declaration — semicolon or closing brace
        match(";", TOKENS.punctuation, leave()),
        // Just exit from value state, let declaration handle the brace
        match("}", TOKENS.punctuation, leave()),

        // Important flag
        match("!", TOKENS.keyword, enter("important")),

        // Hex colors
        HEX_COLOR,

        // Functions (rgb, calc, var, etc)
        match("(", TOKENS.punctuation, enter("function_args")),

        // CSS variables
        CSS_VARIABLE,

        // Minus — could be negative number or operator
        match("-", TOKENS.operator, enter("after_minus")),
        match(DIGIT, TOKENS.number, enter("number")),
        match(".", TOKENS.number, enter("decimal")),

        // value words: color names, `auto`, `inherit`, function names,
        // etc. promoted to `function` by the reclassifier when
        // followed by `(`.
        match(LETTER, TOKENS.identifier, enter("value_identifier")),

        // Operators
        match([",", "/", "+", "*"], TOKENS.operator),
      ],
    },

    // Probe state to disambiguate property vs selector
    probe_identifier: {
      mode: "probe",
      fallback: "run_prop_word",
      rules: [
        // Opening brace → definitely a selector
        on("{", enter("run_sel_word")),
        // Closing brace or semicolon → property
        on([";", "}"], enter("run_prop_word")),
      ],
    },

    // a `:` in a block: a pseudo-class with a `{` ahead, else the start of a
    // value
    probe_colon: {
      mode: "probe",
      fallback: "colon_value",
      rules: [on("{", enter("run_sel_word")), on([";", "}"], enter("colon_value"))],
    },

    colon_value: {
      rules: [match(":", TOKENS.punctuation, goto("value"))],
    },

    ...run_states("sel"),
    ...run_states("prop"),

    run_sel_pseudo: {
      rules: [
        match(LETTER, TOKENS.selector_pseudo),
        match("-", TOKENS.selector_pseudo),
        on("(", enter("paren_check_sel_1")),
        fallback(goto("run_sel_word")),
      ],
    },

    ...paren_check("paren_check_sel", "selector_pseudo_after"),
    ...paren_check("paren_check_nested", "nested_pseudo_after"),
    selector_pseudo_after: pseudo_under("selector"),
    nested_pseudo_after: pseudo_under("nested_selector"),

    run_escape: {
      rules: [match("\\", TOKENS.string_escape, goto("esc_start"))],
    },

    run_paren_open: {
      rules: [match("(", TOKENS.punctuation, goto("parentheses"))],
    },

    comment_in_handed_back_run: {
      rules: [match("*/", TOKENS.comment, leave()), match(ANY, TOKENS.comment)],
    },

    ...bracket_check(),
    run_bracket_open: {
      rules: [match("[", TOKENS.punctuation, goto("brackets"))],
    },

    // Nested selector continuation
    nested_selector: {
      rules: [
        PSEUDO_CLASS,
        PSEUDO_ELEMENT,
        CLASS_SELECTOR,
        ID_SELECTOR,
        match("[", TOKENS.punctuation, enter("brackets")),
        // Opening brace — start declarations
        match("{", TOKENS.punctuation, enter("declaration")),
        COMBINATORS,
        // Exit on anything else
        fallback(leave()),
      ],
    },

    // At-rule handling
    at_rule: {
      rules: [
        STRING_DOUBLE,
        STRING_SINGLE,
        match(LETTER, TOKENS.keyword),
        match("-", TOKENS.keyword),
        match("(", TOKENS.punctuation, enter("media_params")),
        match("{", TOKENS.punctuation, leave()),
        match(";", TOKENS.punctuation, leave()),
      ],
    },

    // Media query parameters
    media_params: {
      rules: [
        COMMENT,

        STRING_DOUBLE,
        STRING_SINGLE,

        match(")", TOKENS.punctuation, leave()),
        match("(", TOKENS.punctuation, enter("media_params")),

        // Punctuation and operators — BEFORE keywords
        match(":", TOKENS.punctuation),
        match(",", TOKENS.punctuation),
        match(";", TOKENS.punctuation),
        match("=", TOKENS.operator),
        match([">", "<"], TOKENS.operator),

        // Numbers — MUST be before keywords
        match(DIGIT, TOKENS.number, enter("number")),
        match(".", TOKENS.number, enter("decimal")),

        // Keywords and properties
        match(LETTER, TOKENS.keyword, enter("media_keyword")),
        match("-", TOKENS.keyword, enter("media_keyword")),
      ],
    },

    // Media keywords — consume only the keyword, not punctuation
    media_keyword: {
      rules: [
        // Exit immediately on punctuation or whitespace
        on([":", ",", ";", ")", " ", "\t", "\n", "\r"], leave()),
        match(ALNUM, TOKENS.keyword),
        match(["-", "_"], TOKENS.keyword),
        // Exit on anything else
        fallback(leave()),
      ],
    },

    // Property state (after probe determines it's a property)
    property: {
      rules: [
        match([ALNUM, NON_ASCII], TOKENS.property),
        match(["-", "_"], TOKENS.property),
        ESCAPE,
        match(":", TOKENS.punctuation, enter("value")),
        fallback(leave()),
      ],
    },

    // Selector state (after probe determines it's a selector)
    selector: {
      rules: [
        match([ALNUM, NON_ASCII], TOKENS.selector),
        match(["-", "_"], TOKENS.selector),
        ESCAPE,
        // Handle pseudo-class
        match(":", TOKENS.selector_pseudo, enter("pseudo")),
        match("{", TOKENS.punctuation, enter("declaration")),
        fallback(leave()),
      ],
    },

    // ID selector
    id_selector: {
      rules: [
        match([ALNUM, NON_ASCII], TOKENS.selector_id),
        match(["-", "_"], TOKENS.selector_id),
        ESCAPE,
        fallback(leave()),
      ],
    },

    // Class selector
    class_selector: {
      rules: [
        match([ALNUM, NON_ASCII], TOKENS.selector_class),
        match(["-", "_"], TOKENS.selector_class),
        ESCAPE,
        fallback(leave()),
      ],
    },

    // Pseudo-class / pseudo-element content
    pseudo: {
      rules: [
        match(LETTER, TOKENS.selector_pseudo),
        match("-", TOKENS.selector_pseudo),
        match("(", TOKENS.punctuation, enter("parentheses")),
        fallback(leave()),
      ],
    },

    pseudo_class: {
      rules: [
        match(LETTER, TOKENS.selector_pseudo),
        match("-", TOKENS.selector_pseudo),
        fallback(leave()),
      ],
    },

    // Parentheses content (pseudo-class args like `:nth-child(2n+1)`)
    parentheses: {
      rules: [
        match(")", TOKENS.punctuation, leave()),
        match("(", TOKENS.punctuation, enter("parentheses")),
        match(range([[0, 127]]), TOKENS.identifier),
      ],
    },

    // Brackets (attribute selectors)
    brackets: {
      rules: [
        match("]", TOKENS.punctuation, leave()),
        STRING_DOUBLE,
        STRING_SINGLE,
        ATTRIBUTE_OPERATORS,
        match(ALNUM, TOKENS.attribute),
        match(["-", "_"], TOKENS.attribute),
      ],
    },

    // Numbers
    number: {
      rules: [
        match(DIGIT, TOKENS.number),
        match(".", TOKENS.number, enter("decimal")),
        // Check for units
        match(LETTER, TOKENS.unit, enter("unit")),
        match("%", TOKENS.unit, leave()),
        fallback(leave()),
      ],
    },

    decimal: {
      rules: [
        match(DIGIT, TOKENS.number),
        // Check for units
        match(LETTER, TOKENS.unit, enter("unit")),
        match("%", TOKENS.unit, leave()),
        fallback(leave()),
      ],
    },

    // After minus in value context
    after_minus: {
      rules: [
        // Number follows minus
        match(DIGIT, TOKENS.number, enter("number")),
        // Decimal follows minus
        match(".", TOKENS.number, enter("decimal")),
        // Another dash — CSS variable
        match("-", TOKENS.css_variable, enter("css_custom_property")),
        // Letter — identifier starting with dash (e.g. vendor-prefixed values)
        match(LETTER, TOKENS.identifier, enter("value_identifier")),
        // Anything else — just the minus operator
        fallback(leave()),
      ],
    },

    unit: {
      rules: [match(LETTER, TOKENS.unit), fallback(leave())],
    },

    // Hex colors
    hex_color: {
      rules: [match(HEX, TOKENS.number), fallback(leave())],
    },

    // CSS custom properties
    css_custom_property: {
      rules: [
        match(ALNUM, TOKENS.css_variable),
        match(["-", "_"], TOKENS.css_variable),
        fallback(leave()),
      ],
    },

    // CSS custom property in declaration context (expecting colon after)
    css_custom_property_declaration: {
      rules: [
        match(ALNUM, TOKENS.css_variable),
        match(["-", "_"], TOKENS.css_variable),
        match(":", TOKENS.punctuation, enter("value")),
        fallback(leave()),
      ],
    },

    // Value identifiers — color names, `auto`, `inherit`, function heads, etc.
    // the reclassifier promotes these to `function` when `(` follows.
    value_identifier: {
      rules: [
        match(ALNUM, TOKENS.identifier),
        match(["-", "_"], TOKENS.identifier),
        match("(", TOKENS.punctuation, enter("function_args")),
        fallback(leave()),
      ],
    },

    // Function arguments
    function_args: {
      rules: [
        COMMENT,
        STRING_DOUBLE,
        STRING_SINGLE,
        match(")", TOKENS.punctuation, leave()),
        match("(", TOKENS.punctuation, enter("function_args")),
        match("#", TOKENS.number, enter("hex_color")),
        // CSS variables must come before single dash
        match("--", TOKENS.css_variable, enter("css_custom_property")),
        match(DIGIT, TOKENS.number, enter("number")),
        match(".", TOKENS.identifier, enter("url_filename")),
        match(LETTER, TOKENS.identifier, enter("identifier_in_function")),
        match([",", "/", "+", "*", "-"], TOKENS.operator),
      ],
    },

    url_filename: {
      rules: [
        match(ALNUM, TOKENS.identifier),
        match([".", "-", "_", "/", ":"], TOKENS.identifier),
        fallback(leave()),
      ],
    },

    identifier_in_function: {
      rules: [
        match(ALNUM, TOKENS.identifier),
        match(["-", "_"], TOKENS.identifier),
        fallback(leave()),
      ],
    },

    // Important flag
    important: {
      rules: [match("important", TOKENS.keyword, leave())],
    },

    // General identifier state
    identifier: {
      rules: [
        match([ALNUM, NON_ASCII], TOKENS.selector),
        match(["-", "_"], TOKENS.selector),
        ESCAPE,
        fallback(leave()),
      ],
    },

    // Negative number or identifier starting with dash
    negative_number_or_identifier: {
      rules: [
        match(DIGIT, TOKENS.number, enter("number")),
        match(LETTER, TOKENS.selector, enter("identifier")),
        match("-", TOKENS.selector),
        fallback(leave()),
      ],
    },

    // -----------------------------------------------------------------
    // String body states. `\` re-tokenises as `string_escape` and
    // pushes the escape sub-machine. the only rule difference between
    // `string_double` and `string_single` is the terminator quote.
    // -----------------------------------------------------------------
    string_double: {
      rules: [ESCAPE, match('"', TOKENS.string, leave()), fallback({ token: TOKENS.string })],
    },

    string_single: {
      rules: [ESCAPE, match("'", TOKENS.string, leave()), fallback({ token: TOKENS.string })],
    },

    // -----------------------------------------------------------------
    // CSS escape sub-machine (§4.3.7 of css-syntax-3).
    //
    // after consuming `\`:
    //   - a hex digit starts a hex escape (up to 6 total). after the
    //     hex run, at most one trailing whitespace char is consumed
    //     as part of the escape so that `\41 b` tokenises as escape
    //     `\41 ` + content `b` (not escape `\41` + space + `b`).
    //   - any other non-newline char is a simple 2-char escape.
    //   - a newline is a line-continuation escape (consumed as part
    //     of the escape via the same 2-char fallback).
    // -----------------------------------------------------------------
    esc_start: {
      rules: [
        match(HEX, TOKENS.string_escape, goto("esc_hex_d2")),
        ASTRAL.rule,
        fallback({ token: TOKENS.string_escape, exit: true }),
      ],
    },

    ...ASTRAL.states,

    // Each hex_dN state: accept one more hex digit (up to 6 total), a
    // single trailing whitespace, or unwind without consuming.
    esc_hex_d2: {
      rules: [
        match(HEX, TOKENS.string_escape, goto("esc_hex_d3")),
        match([" ", "\t", "\n", "\r", "\f"], TOKENS.string_escape, leave()),
        fallback(leave()),
      ],
    },
    esc_hex_d3: {
      rules: [
        match(HEX, TOKENS.string_escape, goto("esc_hex_d4")),
        match([" ", "\t", "\n", "\r", "\f"], TOKENS.string_escape, leave()),
        fallback(leave()),
      ],
    },
    esc_hex_d4: {
      rules: [
        match(HEX, TOKENS.string_escape, goto("esc_hex_d5")),
        match([" ", "\t", "\n", "\r", "\f"], TOKENS.string_escape, leave()),
        fallback(leave()),
      ],
    },
    esc_hex_d5: {
      rules: [
        match(HEX, TOKENS.string_escape, goto("esc_hex_d6")),
        match([" ", "\t", "\n", "\r", "\f"], TOKENS.string_escape, leave()),
        fallback(leave()),
      ],
    },
    esc_hex_d6: {
      rules: [
        match(HEX, TOKENS.string_escape, goto("esc_hex_done")),
        match([" ", "\t", "\n", "\r", "\f"], TOKENS.string_escape, leave()),
        fallback(leave()),
      ],
    },
    // After 6 hex digits (the spec maximum): no more digits, but the
    // optional single trailing whitespace still applies.
    esc_hex_done: {
      rules: [
        match([" ", "\t", "\n", "\r", "\f"], TOKENS.string_escape, leave()),
        fallback(leave()),
      ],
    },
  },
});
