// JSON5 (https://spec.json5.org): JSON plus comments, single quoted strings,
// unquoted keys, trailing commas, hex, signed and dotted numbers, Infinity and NaN.
//
// Tokens are read as the json5 parser's lexer reads them, without tracking
// nesting, so no input can grow the stack. Unquoted names only ever stand as
// keys in JSON5, so they are tagged property here; the key reclassifier tags
// quoted keys and literals used as keys (`null: 1`).
//
// Known limitations:
//   - Any character from U+0080 up that is not JSON5 whitespace continues a
//     name, a superset of the spec's Unicode letters, digits and marks.
//   - A name in a value position (`{a: b}`, invalid) still reads as property.
//   - Invalid input is not flagged: `01`, a lone `.` or sign, `\1` and `\x`
//     without two hex digits read as the number or escape they start.
//   - A raw line break ends an unclosed string, where the parser stops with an
//     error, so the quote cannot color the rest of the file.

import {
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
} from "@twinkleplop/core";

import * as TOKENS from "@twinkleplop/core/tokens";
import type { GrammarRule } from "@twinkleplop/core";
import { define_grammar } from "@twinkleplop/core/compile";

// every code unit from U+0080 up but the spec's whitespace and line ends
// (U+00A0, Zs, U+2028, U+2029, U+FEFF). surrogates stay in, so astral letters do too
const NAME_NON_ASCII = range([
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

const LINE_ENDS = ["\n", "\r", "\u2028", "\u2029"];

// a fixed-length hex run, `\uXXXX` or `\xXX`: each digit moves one state on,
// and the last digit or a short run moves to `done`, which rereads the next character
const hex_digits = (prefix: string, count: number, token: string, done: Partial<GrammarRule>) =>
  Object.fromEntries(
    Array.from({ length: count }, (_, i) => [
      `${prefix}${i + 1}`,
      {
        rules: [
          match(HEX, token, i + 1 < count ? goto(`${prefix}${i + 2}`) : done),
          fallback(done),
        ],
      },
    ]),
  );

const string_body = (quote: string) => ({
  rules: [
    match("\\", TOKENS.string_escape, enter("escape")),
    match(quote, TOKENS.string, leave()),
    // a raw line break ends the string so an unclosed quote cannot swallow the file
    on(["\n", "\r"], leave()),
    fallback({ token: TOKENS.string }),
  ],
});

export default define_grammar({
  name: "json5",
  states: {
    main: {
      rules: [
        match('"', TOKENS.string, enter("double_string")),
        match("'", TOKENS.string, enter("single_string")),

        match("//", TOKENS.comment, enter("line_comment")),
        match("/*", TOKENS.comment, enter("block_comment")),

        keyword(["true", "false"], {}, TOKENS.boolean),
        keyword(["null"], {}, TOKENS["null"]),
        keyword(["Infinity", "NaN"], {}, TOKENS.number),

        match(["{", "}", "[", "]", ",", ":"], TOKENS.punctuation),

        match(["+", "-"], TOKENS.number, enter("number_sign")),
        match(".", TOKENS.number, enter("number_point")),
        match("0", TOKENS.number, enter("number_zero")),
        match(DIGIT, TOKENS.number, enter("number_int")),

        match([LETTER, "$", "_", NAME_NON_ASCII], TOKENS.property, enter("name")),
        match("\\u", TOKENS.property, enter("name_u1")),
      ],
    },

    name: {
      rules: [
        match([LETTER, DIGIT, "$", "_", NAME_NON_ASCII], TOKENS.property),
        // one char at a time, a multichar match would split the name's token
        match("\\", TOKENS.property, goto("name_u")),
        fallback(leave()),
      ],
    },

    name_u: {
      rules: [match("u", TOKENS.property, goto("name_u1")), fallback(goto("name"))],
    },

    // a name's frame moves to the escape and back, so main and name share it
    ...hex_digits("name_u", 4, TOKENS.property, goto("name")),

    double_string: string_body('"'),
    single_string: string_body("'"),

    // one escape: `\` then a character, `\xXX`, `\uXXXX`, or a line end that
    // continues the string
    escape: {
      rules: [
        match("u", TOKENS.string_escape, goto("escape_u1")),
        match("x", TOKENS.string_escape, goto("escape_x1")),
        match("\r", TOKENS.string_escape, goto("escape_cr")),
        fallback({ token: TOKENS.string_escape, exit: true }),
      ],
    },

    // take the lf of a crlf so crlf and lf files tokenize alike
    escape_cr: {
      rules: [match("\n", TOKENS.string_escape, leave()), fallback(leave())],
    },

    ...hex_digits("escape_u", 4, TOKENS.string_escape, leave()),
    ...hex_digits("escape_x", 2, TOKENS.string_escape, leave()),

    line_comment: {
      rules: [on(LINE_ENDS, leave()), fallback({ token: TOKENS.comment })],
    },

    // step the closer one char at a time, a multichar match would split the token
    block_comment: {
      rules: [
        match("*", TOKENS.comment, goto("block_comment_star")),
        fallback({ token: TOKENS.comment }),
      ],
    },

    block_comment_star: {
      rules: [
        match("/", TOKENS.comment, leave()),
        match("*", TOKENS.comment),
        fallback({ token: TOKENS.comment, ...goto("block_comment") }),
      ],
    },

    // main pushes one frame per number, phases move with goto and every exit leaves
    number_sign: {
      rules: [
        keyword(["Infinity", "NaN"], leave(), TOKENS.number),
        match(".", TOKENS.number, goto("number_point")),
        match("0", TOKENS.number, goto("number_zero")),
        match(DIGIT, TOKENS.number, goto("number_int")),
        fallback(leave()),
      ],
    },

    number_zero: {
      rules: [
        match(["x", "X"], TOKENS.number, goto("number_hex")),
        match(DIGIT, TOKENS.number, goto("number_int")),
        match(".", TOKENS.number, goto("number_fraction")),
        match(["e", "E"], TOKENS.number, goto("number_exponent_sign")),
        fallback(leave()),
      ],
    },

    number_int: {
      rules: [
        match(DIGIT, TOKENS.number),
        match(".", TOKENS.number, goto("number_fraction")),
        match(["e", "E"], TOKENS.number, goto("number_exponent_sign")),
        fallback(leave()),
      ],
    },

    // a leading point needs a digit after it
    number_point: {
      rules: [match(DIGIT, TOKENS.number, goto("number_fraction")), fallback(leave())],
    },

    number_fraction: {
      rules: [
        match(DIGIT, TOKENS.number),
        match(["e", "E"], TOKENS.number, goto("number_exponent_sign")),
        fallback(leave()),
      ],
    },

    number_exponent_sign: {
      rules: [match(["+", "-", DIGIT], TOKENS.number, goto("number_exponent")), fallback(leave())],
    },

    number_exponent: {
      rules: [match(DIGIT, TOKENS.number), fallback(leave())],
    },

    number_hex: {
      rules: [match(HEX, TOKENS.number), fallback(leave())],
    },
  },
});
