/*
 * scope, TLC model configuration files (.cfg) as TLC reads them
 *   - the keywords of TLC's ModelConfig, such as SPECIFICATION, CONSTANTS,
 *     POSTCONDITIONS and CHECK_DEADLOCK
 *   - a name before `=` or `<-` is the constant it sets and styles as constant,
 *     a name joined by `!` (`a!b = 1`) is one name, and `F(1, 2) = 3` sets F,
 *     with line ends and comments between the parts, as ModelConfig reads
 *     the file with SANY's tokenizer, which skips them
 *   - values as TLC's parseValue reads them, numbers, strings, booleans, sets
 *     and model values
 *   - strings take no escapes, TLC rejects a backslash in one, a string ends
 *     where SANY's tokenizer, which TLC reads it with, ends it
 *   - `\*` comments end at the line end, `(* *)` comments nest
 *
 * limitations
 *   - values are not checked against the keyword they follow
 *   - strings end at their quote or at the line end
 *   - a left side passes comments one deep, so `a` in `a (* (* c *) *) = 1`
 *     stays plain
 *   - while core's state stack is fixed at 256 states, a block comment keeps
 *     its depth up to 256 open `(*`. past that its first `*)` ends it, and so
 *     does the first `*)` of every later nest, the pop lands in no defined
 *     state, which hands on to main, so the rest styles as it would on its
 *     own, in linear time, but for comments nested two deep or more. a core
 *     whose stack grows keeps a comment's depth at any depth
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
const SPACE = [...BLANK, ...LINE_END];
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

const COMMENTS = [
  match("\\*", TOKENS.comment, enter("line_comment")),
  match("(*", TOKENS.comment, enter("block_comment")),
];

// a comment inside a state that styles what it reads goes to states of its
// own and back by goto, not by enter, so it returns to that state at any stack
// depth (see the limitations)
const comments_to = (name: string) => [
  match("\\*", TOKENS.comment, goto(`${name}_line`)),
  match("(*", TOKENS.comment, goto(`${name}_comment`)),
];
const comment_states = (name: string, back: string): Record<string, GrammarState> => ({
  // goto on one character does not consume it, the line end is read as space
  [`${name}_line`]: { rules: [on(LINE_END, goto(back)), fallback({ token: TOKENS.comment })] },
  [`${name}_comment`]: {
    rules: [
      match("*)", TOKENS.comment, goto(back)),
      match("(*", TOKENS.comment, enter("block_comment")),
      fallback({ token: TOKENS.comment }),
    ],
  },
});

const word_state = (token: string): GrammarState => ({
  rules: [match(WORD, token), fallback(leave())],
});

// a probe that reads past the line ends and comments SANY's tokenizer skips,
// comments one deep, a deeper one ends it as `unset`
const gap_probe = (
  name: string,
  unset: string,
  rules: GrammarRule[],
): Record<string, GrammarState> => ({
  [name]: probe(unset, [
    on(SPACE),
    on("\\*", goto(`${name}_line`)),
    on("(*", goto(`${name}_comment`)),
    ...rules,
  ]),
  // goto on one character does not consume it, the line end is read as space
  [`${name}_line`]: probe(unset, [on(LINE_END, goto(name))]),
  [`${name}_comment`]: probe(unset, [on("*)", goto(name)), on("(*", enter(unset))]),
});

// a name, then `!` and more of it, or arguments in parentheses, then `=` or
// `<-` (only `=` after arguments), as ModelConfig reads a CONSTANTS line. a
// probe moves past one character only by a rule with no transition, so each
// opening mark has a state that takes it and then hands on
const left_side = (name: string, set: string, unset: string): Record<string, GrammarState> => ({
  [`${name}_probe`]: probe(unset, [
    on(WORD),
    on(SPACE, goto(`${name}_gap_probe`)),
    on("\\*", goto(`${name}_gap_probe_line`)),
    on("(*", goto(`${name}_gap_probe_comment`)),
    on("!", goto("bang_probe")),
    on("(", goto(`${name}_open_probe`)),
    on(["<-", "="], enter(set)),
    fallback(enter(unset)),
  ]),
  ...gap_probe(`${name}_gap_probe`, unset, [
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
  ...gap_probe(`${name}_close_probe`, unset, [
    on(")"),
    on("=", enter(set)),
    fallback(enter(unset)),
  ]),
});

export default define_grammar({
  name: "tla-cfg",
  states: {
    // a pop past a fixed state stack lands in no state, which core reads with
    // state 0's character table and none of its multi-character patterns, so
    // state 0 hands every character to main
    start: { rules: [fallback(goto("main"))] },
    main: {
      rules: [
        on(SPACE),
        ...COMMENTS,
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
        match("\\", TOKENS.string, goto("string_pair")),
        on(LINE_END, leave()),
        fallback({ token: TOKENS.string }),
      ],
    },
    // a pair SANY's tokenizer reads as an escape keeps the string open
    string_pair: {
      rules: [
        match(["n", "t", "r", "f", "\\", '"'], TOKENS.string, goto("string")),
        fallback(goto("string")),
      ],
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
    ...gap_probe("bang_probe", "chain", [
      on("!"),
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
        on(SPACE),
        ...comments_to("path"),
        fallback(leave()),
      ],
    },
    ...comment_states("path", "path"),
    // a chain reads as far as its probe did, so no probe reads it again
    chain: {
      rules: [
        match(WORD, TOKENS.identifier),
        on(SPACE, goto("chain_gap")),
        ...comments_to("chain_gap"),
        on("!", goto("chain_bang")),
        fallback(leave()),
      ],
    },
    chain_gap: {
      rules: [
        on(SPACE),
        ...comments_to("chain_gap"),
        on("!", goto("chain_bang")),
        fallback(leave()),
      ],
    },
    ...comment_states("chain_gap", "chain_gap"),
    chain_bang: {
      rules: [
        on(["!", ...SPACE]),
        ...comments_to("chain_bang"),
        match(WORD, TOKENS.identifier, goto("chain")),
        fallback(leave()),
      ],
    },
    ...comment_states("chain_bang", "chain_bang"),
  },
});
