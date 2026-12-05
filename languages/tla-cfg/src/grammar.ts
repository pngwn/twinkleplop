/*
 * scope, TLC model configuration files (.cfg) as TLC reads them
 *   - the keywords of TLC's ModelConfig, such as SPECIFICATION, CONSTANTS,
 *     POSTCONDITIONS and CHECK_DEADLOCK
 *   - a name before `=` or `<-` is the constant it sets and styles as constant
 *   - values as TLA+ writes them, strings, numbers, booleans, sets and tuples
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
    // `N = 3` and `Op <- Impl` set the name on the left
    word_probe: probe("word", [
      on(WORD),
      on(BLANK, goto("word_gap_probe")),
      on(["<-", "="], enter("constant")),
      fallback(enter("word")),
    ]),
    word_gap_probe: probe("word", [
      on(BLANK),
      on(["<-", "="], enter("constant")),
      fallback(enter("word")),
    ]),
    constant: word_state(TOKENS.constant),
    word: word_state(TOKENS.identifier),
  },
});
