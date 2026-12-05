/*
 * scope, TLC model configuration files (.cfg) as TLC reads them
 *   - the keywords of TLC's ModelConfig, such as SPECIFICATION, CONSTANTS,
 *     POSTCONDITIONS and CHECK_DEADLOCK
 *   - a name before `=` or `<-` is the constant it sets and styles as constant,
 *     a name joined by `!` (`a!b = 1`) is one name, and `F(1, 2) = 3` sets F
 *   - values as TLC's parseValue reads them, numbers, strings, booleans, sets
 *     and model values
 *   - strings take no escapes, TLC rejects a backslash in one, a string ends
 *     where SANY's tokenizer, which TLC reads it with, ends it
 *   - `\*` comments end at the line end, `(* *)` comments nest
 *
 * limitations
 *   - values are not checked against the keyword they follow
 *   - strings end at their quote or at the line end
 */
import {
  ALNUM,
  DIGIT,
  LETTER,
  enter,
  fallback,
  goto,
  keyword,
  leave,
  match,
  on,
  type GrammarRule,
  type GrammarState,
} from "@twinkleplop/core";
import * as TOKENS from "@twinkleplop/core/tokens";
import { define_grammar } from "@twinkleplop/core/compile";

const BLANK = [" ", "\t", "\f", "\v"];
const LINE_END = ["\n", "\r"];
const START = ["_", LETTER];
const WORD = ["_", ALNUM];

export const KEYWORDS = [
  "ACTION_CONSTRAINT",
  "ACTION_CONSTRAINTS",
  "ALIAS",
  "CHECK_DEADLOCK",
  "CONSTANT",
  "CONSTANTS",
  "CONSTRAINT",
  "CONSTRAINTS",
  "INIT",
  "INVARIANT",
  "INVARIANTS",
  "NEXT",
  "POSTCONDITION",
  "POSTCONDITIONS",
  "PROPERTIES",
  "PROPERTY",
  "SPECIFICATION",
  "SYMMETRY",
  "VIEW",
  "_PERIODIC",
  "_POSSIBLE",
  "_RL_REWARD",
];

const probe = (fallback_state: string, rules: GrammarRule[]): GrammarState => ({
  mode: "probe",
  fallback: fallback_state,
  rules,
});

const word_state = (token: string): GrammarState => ({
  rules: [match(WORD, token), fallback(leave())],
});

// a name, then `!` and more of it, or arguments in parentheses, then `=` or
// `<-` (only `=` after arguments), as ModelConfig reads a CONSTANTS line. a
// probe moves past one character only by a rule with no transition, so each
// opening mark has a state that takes it and then hands on
const left_side = (name: string, set: string, unset: string): Record<string, GrammarState> => ({
  [`${name}_probe`]: probe(unset, [
    on(WORD),
    on(BLANK, goto(`${name}_gap_probe`)),
    on("!", goto("bang_probe")),
    on("(", goto(`${name}_open_probe`)),
    on(["<-", "="], enter(set)),
    fallback(enter(unset)),
  ]),
  [`${name}_gap_probe`]: probe(unset, [
    on(BLANK),
    on("!", goto("bang_probe")),
    on("(", goto(`${name}_open_probe`)),
    on(["<-", "="], enter(set)),
    fallback(enter(unset)),
  ]),
  [`${name}_open_probe`]: probe(unset, [on("("), fallback(goto(`${name}_args_probe`))]),
  // a value holds no parentheses, and a string ends at its quote or the line end
  [`${name}_args_probe`]: probe(unset, [
    on(")", goto(`${name}_close_probe`)),
    on('"', goto(`${name}_quote_probe`)),
    on("(", enter(unset)),
  ]),
  [`${name}_quote_probe`]: probe(unset, [
    on('""', goto(`${name}_args_probe`)),
    on('"'),
    fallback(goto(`${name}_string_probe`)),
  ]),
  [`${name}_string_probe`]: probe(unset, [
    on(["\\\\", '\\"']),
    on('"', goto(`${name}_unquote_probe`)),
    on(LINE_END, enter(unset)),
  ]),
  [`${name}_unquote_probe`]: probe(unset, [on('"'), fallback(goto(`${name}_args_probe`))]),
  [`${name}_close_probe`]: probe(unset, [
    on([")", ...BLANK, ...LINE_END]),
    on("=", enter(set)),
    fallback(enter(unset)),
  ]),
});

export default define_grammar({
  name: "tla-cfg",
  states: {
    main: {
      rules: [
        on([...BLANK, ...LINE_END]),
        match("\\*", TOKENS.comment, enter("line_comment")),
        match("(*", TOKENS.comment, enter("block_comment")),
        match('"', TOKENS.string, enter("string")),
        keyword(KEYWORDS),
        keyword(["TRUE", "FALSE"], {}, TOKENS.boolean),
        on(DIGIT, enter("number_probe")),
        on(START, enter("word_probe")),
        match(["<-", "=", "-", "..", "\\in", "\\X", "|->", ":"], TOKENS.operator),
        match(["<<", ">>", "{", "}", "[", "]", "(", ")", ",", "."], TOKENS.punctuation),
      ],
    },
    line_comment: { rules: [on(LINE_END, leave()), fallback({ token: TOKENS.comment })] },
    block_comment: {
      rules: [
        match("*)", TOKENS.comment, leave()),
        match("(*", TOKENS.comment, enter("block_comment")),
        fallback({ token: TOKENS.comment }),
      ],
    },
    string: {
      rules: [
        match('"', TOKENS.string, leave()),
        match("\\", TOKENS.string, enter("string_pair")),
        on(LINE_END, leave()),
        fallback({ token: TOKENS.string }),
      ],
    },
    // a pair SANY's tokenizer reads as an escape keeps the string open
    string_pair: {
      rules: [match(["n", "t", "r", "f", "\\", '"'], TOKENS.string, leave()), fallback(leave())],
    },
    // a number is a run of digits, a run with letters in it is a name
    number_probe: probe("number", [
      on(DIGIT),
      on(["_", LETTER], goto("word_probe")),
      fallback(enter("number")),
    ]),
    number: { rules: [match(DIGIT, TOKENS.number), fallback(leave())] },
    // `N = 3` and `Op <- Impl` set the name on the left, `F(1) = 2` sets F
    ...left_side("word", "constant", "word"),
    // `a!b!c = 1` sets one name, when it sets nothing the whole chain is
    // consumed, so no probe reads it again
    bang_probe: probe("chain", [
      on(["!", ...BLANK]),
      on(START, goto("path_probe")),
      fallback(enter("chain")),
    ]),
    ...left_side("path", "path", "chain"),
    constant: word_state(TOKENS.constant),
    word: word_state(TOKENS.identifier),
    path: {
      rules: [
        match(WORD, TOKENS.constant),
        match("!", TOKENS.constant),
        on(BLANK),
        fallback(leave()),
      ],
    },
    chain: {
      rules: [
        match(WORD, TOKENS.identifier),
        on(BLANK, goto("chain_gap")),
        on("!", goto("chain_bang")),
        fallback(leave()),
      ],
    },
    chain_gap: { rules: [on(BLANK), on("!", goto("chain_bang")), fallback(leave())] },
    chain_bang: {
      rules: [
        on(["!", ...BLANK]),
        match(WORD, TOKENS.identifier, goto("chain")),
        fallback(leave()),
      ],
    },
  },
});
