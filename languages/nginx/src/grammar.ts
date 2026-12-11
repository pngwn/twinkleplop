/*
 * scope: nginx configuration files. Text is split into words the way nginx's own reader
 * (ngx_conf_read_token) splits it: a word ends at a space, tab, line break, `;` or `{`, a
 * `\` keeps the next character in the word, a `{` right after `$` stays in the word, a
 * quote opens a string only at the start of a word, and `#` starts a comment only at the
 * start of a word. A statement is a directive name and its arguments, ended by `;`, `{`
 * or `}`. On top of that:
 * - `location` modifiers (`=`, `^~`, `~`, `~*`, alone or joined to the path) and the regex
 *   after `~` and `~*`;
 * - `if (...)` conditions: `(`, `)`, the operators `=`, `!=`, `~`, `~*`, `!~`, `!~*`, `-f`,
 *   `-d`, `-e`, `-x` (and their `!` forms), and the regex after a `~` operator;
 * - the first argument of `rewrite` and any argument that starts with `~` read as a regex;
 * - `map`, `geo`, `split_clients`, `charset_map` and `types` bodies, where each entry is a
 *   key and values, and `default`, `hostnames`, `volatile`, `include`, `delete`, `ranges`,
 *   `proxy` and `proxy_recursive` are keywords;
 * - `*_by_lua_block { ... }` bodies, read as raw text up to the balancing brace the way
 *   the Lua module's reader finds it: braces inside Lua strings, comments and long
 *   brackets (`[[ ]]`, `--[==[ ]==]`) do not count;
 * - variables `$name`, `${name}` and captures `$1` to `$9`, in arguments and strings;
 * - numbers with size and time units (`10m`, `1k`, `30s`, `1h30m`) and `on`/`off`, as
 *   whole words.
 *
 * known limitations:
 * - only the directives named above change how their arguments read; every other
 *   directive reads its arguments the same way, so a regex given to another directive
 *   without a leading `~` is plain text.
 * - a quote with no closing quote before the end of the input reads as a string to the end
 *   of its line; nginx would read the rest of the file into it (and fail).
 * - inside a Lua block, a string not closed on its line ends at the line end (the Lua
 *   module's reader would read its quote as plain text), and long brackets with more than
 *   8 `=` are not seen.
 * - past 256 braces open inside one another in a Lua block, the core's 256-level state
 *   stack runs out and the block ends too early.
 * - a `map`-style body or Lua block that is never closed runs to the end of the input, as
 *   nginx reads it.
 * - variables are marked in every argument and string, also where nginx never expands
 *   them (such as Lua code in a `*_by_lua '...'` string), and a `${name` with no `}` still
 *   reads as a variable.
 * - nginx rejects some inputs that this grammar still reads, such as text right after a
 *   closing quote (`"a"b`), a `}` after arguments, or a `;` with no directive.
 */

import { DIGIT, enter, fallback, goto, keyword, leave, match, on, range } from "@twinkleplop/core";
import type { GrammarRule, GrammarState } from "@twinkleplop/core";
import * as TOKENS from "@twinkleplop/core/tokens";
import { define_grammar } from "@twinkleplop/core/compile";

const RAW_LUA = "raw_lua";

const WS = [" ", "\t", "\r", "\n"];
// what ends a word outside quotes
const TERM = [...WS, ";", "{"];
const ASCII = Array.from({ length: 128 }, (_, c) => String.fromCharCode(c));
// a backslash keeps the next character in the word, whatever it is
const ESC2 = ASCII.map((c) => "\\" + c);
// the escapes nginx turns into another character
const REAL_ESC = ['\\"', "\\'", "\\\\", "\\t", "\\r", "\\n"];
const OTHER_ESC = ESC2.filter((e) => !REAL_ESC.includes(e));
// nginx keeps the `\` of `\$` and still reads the variable after it
const OTHER_ESC_BEFORE_VARS = OTHER_ESC.filter((e) => e !== "\\$");
const NAME_CHARS = [
  range([
    ["a", "z"],
    ["A", "Z"],
    ["0", "9"],
  ]),
  "_",
];
const LETTERS = [..."abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0_"];
// `$1` to `$9` are captures, one digit long
const CAPTURES = [..."123456789"].map((d) => "$" + d);
const VAR_OPEN = LETTERS.map((c) => "$" + c);
const UNITS = [..."kKmMgGshdwy"];

type States = Record<string, GrammarState>;
const states: States = {};

const comment_rule = match("#", TOKENS.comment, enter("comment"));
states.comment = {
  rules: [on("\n", leave()), fallback({ token: TOKENS.comment })],
};

// ---------------------------------------------------------------------------
// words. A word state is entered from the state between words and leaves at
// the character that ends it, which the state between words reads again.
// ---------------------------------------------------------------------------

interface WordOptions {
  token: string | null;
  vars: boolean;
  escape: string | null;
  // a `)` that closes an `if` condition ends the word
  paren?: boolean;
}

function word(name: string, opts: WordOptions) {
  const own = (t: string | null) => (t === null ? {} : { token: t });
  const text = (patterns: Parameters<typeof match>[0], extra = {}): GrammarRule =>
    opts.token === null ? on(patterns, extra) : match(patterns, opts.token, extra);
  const escape = opts.escape ?? opts.token;
  const rules: GrammarRule[] = [
    on(TERM, leave()),
    ...(opts.paren ? [on(")", enter(`${name}_paren_probe`))] : []),
    ...(escape === opts.token && escape !== null
      ? [match("\\", escape, goto(`${name}_esc`))]
      : [
          escape === null ? on(REAL_ESC) : match(REAL_ESC, escape),
          text(opts.vars ? OTHER_ESC_BEFORE_VARS : OTHER_ESC),
        ]),
  ];
  if (escape === opts.token && escape !== null) escaped(name, escape, false);
  if (opts.vars) {
    // `\$` keeps its backslash and the variable after it is still read, but the `$` does
    // not hold a following `{` in the word
    if (escape !== null) {
      rules.push(match("\\", escape, goto(`${name}_esc`)));
      states[`${name}_esc`] = {
        rules: [
          match(CAPTURES, TOKENS.variable, goto(name)),
          match(VAR_OPEN, TOKENS.variable, goto(`${name}_v`)),
          match("$", escape, goto(name)),
          fallback(goto(name)),
        ],
      };
    }
    rules.push(
      match(CAPTURES, TOKENS.variable),
      match("${", TOKENS.variable, goto(`${name}_vb`)),
      match(VAR_OPEN, TOKENS.variable, goto(`${name}_v`)),
    );
    states[`${name}_v`] = {
      rules: [match(NAME_CHARS, TOKENS.variable), fallback(goto(name))],
    };
    states[`${name}_vb`] = {
      rules: [
        match(NAME_CHARS, TOKENS.variable),
        match("}", TOKENS.variable, goto(name)),
        fallback(goto(name)),
      ],
    };
  } else {
    // `{` right after `$` stays in the word
    rules.push(text("${"));
  }
  if (opts.token !== null) rules.push(fallback(own(opts.token)));
  states[name] = { rules };
  if (opts.paren) {
    // a `)` inside the word: the word goes on after it unless it closes the condition
    paren_probe(`${name}_paren_probe`, goto, `${name}_paren_text`);
    states[`${name}_paren_text`] = {
      rules: [match(")", opts.token ?? TOKENS.punctuation, goto(name))],
    };
    // a `)` that starts a word
    paren_probe(`${name}_paren_start_probe`, enter, `${name}_paren_start`);
    states[`${name}_paren_start`] = {
      rules: [match(")", opts.token ?? TOKENS.punctuation, goto(name))],
    };
  }
}

// a `)` closes an `if` condition when only blanks and comments stand between it and
// `{`. `move` is how the look-ahead hands over: goto replaces the word it was in, enter
// keeps the state between words below
function paren_probe(id: string, move: (s: string) => Partial<GrammarRule>, text: string) {
  states[id] = {
    mode: "probe",
    fallback: "close_paren",
    rules: [on("{", move("close_paren")), on(WS, enter(`${id}_ws`)), fallback(move(text))],
  };
  states[`${id}_ws`] = {
    mode: "probe",
    fallback: "close_paren",
    rules: [
      on("{", move("close_paren")),
      on(WS),
      on("#", enter(`${id}_comment`)),
      fallback(move(text)),
    ],
  };
  states[`${id}_comment`] = {
    mode: "probe",
    fallback: "close_paren",
    rules: [on("\n", enter(`${id}_ws`))],
  };
}

// the character after a `\`, which stays in the word or string whatever it is, except a
// `$` where variables are read
function escaped(name: string, token: string, vars: boolean) {
  states[`${name}_esc`] = {
    rules: [...(vars ? [on("$", goto(name))] : []), fallback({ token, ...goto(name) })],
  };
}

states.close_paren = { rules: [match(")", TOKENS.punctuation, leave())] };

// plain argument: variables, escapes
word("w_arg", { token: null, vars: true, escape: TOKENS.string_escape });
// argument inside an `if` condition
word("w_if", { token: null, vars: true, escape: TOKENS.string_escape, paren: true });
// regex
word("w_re", { token: TOKENS.regex, vars: false, escape: null });
word("w_re_if", { token: TOKENS.regex, vars: false, escape: null, paren: true });
// a `location` path, where nginx reads no variables
word("w_path", { token: null, vars: false, escape: TOKENS.string_escape });
// a key in a `map`-style body
word("w_key", { token: TOKENS.property, vars: false, escape: null });
// a key that is a keyword of the body
word("w_key_kw", { token: TOKENS.keyword, vars: false, escape: null });

// a word of digits with an optional fraction and units: `10m`, `0.5`, `1h30m`
states.w_num = {
  rules: [on(TERM, leave()), match([DIGIT, ".", ...UNITS], TOKENS.number), fallback(leave())],
};
states.w_bool = {
  rules: [on(TERM, leave()), match(["o", "n", "f"], TOKENS.boolean), fallback(leave())],
};

// look-aheads that read the rest of the word and pick how it reads
const NUM_TAIL: GrammarRule[] = [on(TERM, enter("w_num")), fallback(enter("w_arg"))];
states.num_probe = {
  mode: "probe",
  fallback: "w_num",
  rules: [
    on(DIGIT),
    on(".", enter("num_probe_frac")),
    on(UNITS, enter("num_probe_unit")),
    ...NUM_TAIL,
  ],
};
states.num_probe_frac = {
  mode: "probe",
  fallback: "w_num",
  rules: [on(DIGIT), on(UNITS, enter("num_probe_unit")), ...NUM_TAIL],
};
states.num_probe_unit = {
  mode: "probe",
  fallback: "w_num",
  rules: [on([DIGIT, ...UNITS]), ...NUM_TAIL],
};
// `on` and `off`, after the `o` that opened the look-ahead
states.bool_probe = {
  mode: "probe",
  fallback: "w_arg",
  rules: [
    on("n", enter("bool_probe_end")),
    on("f", enter("bool_probe_of")),
    fallback(enter("w_arg")),
  ],
};
states.bool_probe_of = {
  mode: "probe",
  fallback: "w_arg",
  rules: [on("f", enter("bool_probe_end")), fallback(enter("w_arg"))],
};
states.bool_probe_end = {
  mode: "probe",
  fallback: "w_bool",
  rules: [on(TERM, enter("w_bool")), fallback(enter("w_arg"))],
};

// ---------------------------------------------------------------------------
// quoted words. A look-ahead finds the closing quote; without one before the
// end of the input, the string ends at its line end.
// ---------------------------------------------------------------------------

function quoted(name: string, q: string, token: string, vars: boolean, escape: string) {
  const body = (line: boolean) => {
    const id = `${name}${line ? "_line" : ""}`;
    const rules: GrammarRule[] = [
      ...(line ? [on("\n", leave())] : []),
      ...(escape === token ? [] : [match(REAL_ESC, escape)]),
      // a string with no closing quote ends at its line end, even an escaped one
      ...(line ? [match("\\\n", token, leave())] : []),
      match("\\", token, goto(`${id}_esc`)),
      match(q, token, leave()),
    ];
    if (vars) {
      rules.push(
        match(CAPTURES, TOKENS.variable),
        match("${", TOKENS.variable, goto(`${id}_vb`)),
        match(VAR_OPEN, TOKENS.variable, goto(`${id}_v`)),
      );
      states[`${id}_v`] = {
        rules: [match(NAME_CHARS, TOKENS.variable), fallback(goto(id))],
      };
      states[`${id}_vb`] = {
        rules: [
          match(NAME_CHARS, TOKENS.variable),
          match("}", TOKENS.variable, goto(id)),
          fallback(goto(id)),
        ],
      };
    }
    rules.push(fallback({ token }));
    states[id] = { rules };
    escaped(id, token, vars);
    states[`${id}_open`] = { rules: [match(q, token, goto(id))] };
  };
  body(false);
  body(true);
  states[`${name}_probe`] = {
    mode: "probe",
    fallback: `${name}_line_open`,
    rules: [on(ESC2), on(q, enter(`${name}_open`))],
  };
}

quoted("dq", '"', TOKENS.string, true, TOKENS.string_escape);
quoted("sq", "'", TOKENS.string, true, TOKENS.string_escape);
quoted("dq_re", '"', TOKENS.regex, false, TOKENS.regex);
quoted("sq_re", "'", TOKENS.regex, false, TOKENS.regex);

const STRING_OPENERS = [on('"', enter("dq_probe")), on("'", enter("sq_probe"))];
const REGEX_OPENERS = [on('"', enter("dq_re_probe")), on("'", enter("sq_re_probe"))];

// the first character of a plain argument
const ARG_OPENERS: GrammarRule[] = [
  ...STRING_OPENERS,
  match(["~*", "~"], TOKENS.operator, enter("w_re")),
  on(DIGIT, enter("num_probe")),
  on("o", enter("bool_probe")),
  match(REAL_ESC, TOKENS.string_escape, enter("w_arg")),
  on(OTHER_ESC_BEFORE_VARS, enter("w_arg")),
  match(CAPTURES, TOKENS.variable, enter("w_arg")),
  match("${", TOKENS.variable, enter("w_arg_vb")),
  match(VAR_OPEN, TOKENS.variable, enter("w_arg_v")),
  fallback(enter("w_arg")),
];

// the rules between words: blanks, comments, and what a statement ends with
const between = (semicolon: string, brace: string): GrammarRule[] => [
  on(WS),
  comment_rule,
  match(";", TOKENS.punctuation, goto(semicolon)),
  match("{", TOKENS.punctuation, goto(brace)),
  match("}", TOKENS.punctuation, goto("stmt")),
];

// a state that reads one word of a kind, then moves on to `next`
function one_word(name: string, openers: GrammarRule[], next: string) {
  states[name] = { rules: [...between("stmt", "stmt"), fallback(goto(`${name}_word`))] };
  states[`${name}_word`] = { rules: [on(TERM, goto(next)), ...openers] };
}

const REGEX_WORD = (w: string): GrammarRule[] => [
  ...REGEX_OPENERS,
  match("\\", TOKENS.regex, enter(`${w}_esc`)),
  match("${", TOKENS.regex, enter(w)),
  fallback({ token: TOKENS.regex, ...enter(w) }),
];

// ---------------------------------------------------------------------------
// statements
// ---------------------------------------------------------------------------

states.args = { rules: [...between("stmt", "stmt"), ...ARG_OPENERS] };

// location [ = | ^~ | ~ | ~* ] path
states.location = {
  rules: [
    ...between("stmt", "stmt"),
    match("=", TOKENS.operator, goto("location_path")),
    match("^~", TOKENS.operator, goto("location_path")),
    match(["~*", "~"], TOKENS.operator, goto("location_regex")),
    fallback(goto("location_path")),
  ],
};
one_word(
  "location_path",
  [
    ...STRING_OPENERS,
    match(REAL_ESC, TOKENS.string_escape, enter("w_path")),
    on(OTHER_ESC, enter("w_path")),
    on("${", enter("w_path")),
    fallback(enter("w_path")),
  ],
  "args",
);
one_word("location_regex", REGEX_WORD("w_re"), "args");

// rewrite regex replacement [flag]
one_word("rewrite", REGEX_WORD("w_re"), "args");

// if ( condition )
const IF_UNARY = ["-f", "-d", "-e", "-x"].flatMap((o) => [o, "!" + o]);
const IF_BINARY = ["=", "!="];
const IF_REGEX = ["~", "~*", "!~", "!~*"];
const IF_WORD: GrammarRule[] = [
  ...STRING_OPENERS,
  on(")", enter("w_if_paren_start_probe")),
  match(REAL_ESC, TOKENS.string_escape, enter("w_if")),
  on(OTHER_ESC_BEFORE_VARS, enter("w_if")),
  match(CAPTURES, TOKENS.variable, enter("w_if")),
  match("${", TOKENS.variable, enter("w_if_vb")),
  match(VAR_OPEN, TOKENS.variable, enter("w_if_v")),
  fallback(enter("w_if")),
];
// an operator is a whole word
const operator_word = (ops: string[], next: string): GrammarRule =>
  keyword(ops, goto(next), TOKENS.operator);
states.if = {
  rules: [
    ...between("stmt", "stmt"),
    match("(", TOKENS.punctuation, goto("if_operand")),
    fallback(goto("args")),
  ],
};
states.if_operand = {
  rules: [
    ...between("stmt", "stmt"),
    operator_word(IF_UNARY, "if_value"),
    fallback(goto("if_operand_word")),
  ],
};
states.if_operand_word = { rules: [on(TERM, goto("if_operator")), ...IF_WORD] };
states.if_operator = {
  rules: [
    ...between("stmt", "stmt"),
    operator_word(IF_BINARY, "if_value"),
    operator_word(IF_REGEX, "if_regex"),
    fallback(goto("if_rest")),
  ],
};
states.if_value = { rules: [...between("stmt", "stmt"), fallback(goto("if_value_word"))] };
states.if_value_word = { rules: [on(TERM, goto("if_rest")), ...IF_WORD] };
states.if_regex = { rules: [...between("stmt", "stmt"), fallback(goto("if_regex_word"))] };
states.if_regex_word = {
  rules: [
    on(TERM, goto("if_rest")),
    ...REGEX_OPENERS,
    on(")", enter("w_re_if_paren_start_probe")),
    match("\\", TOKENS.regex, enter("w_re_if_esc")),
    match("${", TOKENS.regex, enter("w_re_if")),
    fallback({ token: TOKENS.regex, ...enter("w_re_if") }),
  ],
};
states.if_rest = { rules: [...between("stmt", "stmt"), ...IF_WORD] };

// map-style bodies: map, geo, split_clients, charset_map, types
states.map = { rules: [...between("stmt", "map_body"), ...ARG_OPENERS] };
const KEY_WORDS = [
  "default",
  "hostnames",
  "volatile",
  "include",
  "delete",
  "ranges",
  "proxy",
  "proxy_recursive",
];
states.map_body = {
  rules: [
    on(WS),
    comment_rule,
    match("}", TOKENS.punctuation, goto("stmt")),
    match([";", "{"], TOKENS.punctuation),
    fallback(goto("map_key")),
  ],
};
states.map_key = {
  rules: [
    on(TERM, goto("map_value")),
    // nginx reads a key as a regex when it starts with `~`, quoted or not
    on('"~', enter("dq_re_probe")),
    on("'~", enter("sq_re_probe")),
    ...STRING_OPENERS,
    match(["~*", "~"], TOKENS.operator, enter("w_re")),
    on([...new Set(KEY_WORDS.map((w) => w[0]))], enter("key_probe")),
    match("\\", TOKENS.property, enter("w_key_esc")),
    match("${", TOKENS.property, enter("w_key")),
    fallback({ token: TOKENS.property, ...enter("w_key") }),
  ],
};
// the key look-ahead starts after the first letter
states.key_probe = {
  mode: "probe",
  fallback: "w_key",
  rules: [
    on(
      KEY_WORDS.flatMap((w) => TERM.map((t) => w.slice(1) + t)),
      enter("w_key_kw"),
    ),
    fallback(enter("w_key")),
  ],
};
states.map_value = { rules: [...between("map_body", "map_body"), ...ARG_OPENERS] };

// *_by_lua_block [args] { lua }
states.lua = { rules: [...between("stmt", "lua_body"), ...ARG_OPENERS] };

const LUA_LEVELS = 8;
const lua_brackets = (prefix: string): [string, number][] =>
  Array.from({ length: LUA_LEVELS + 1 }, (_, k) => [prefix + "[" + "=".repeat(k) + "[", k]);
const LUA_TEXT: GrammarRule[] = [
  ...[...lua_brackets("--"), ...lua_brackets("")].map(([open, k]) =>
    match(open, RAW_LUA, enter(`lua_long_${k}`)),
  ),
  match("--", RAW_LUA, enter("lua_comment")),
  match('"', RAW_LUA, enter("lua_dq")),
  match("'", RAW_LUA, enter("lua_sq")),
  match("{", RAW_LUA, enter("lua_inner")),
];
states.lua_body = {
  rules: [match("}", TOKENS.punctuation, goto("stmt")), ...LUA_TEXT, fallback({ token: RAW_LUA })],
};
states.lua_inner = {
  rules: [match("}", RAW_LUA, leave()), ...LUA_TEXT, fallback({ token: RAW_LUA })],
};
states.lua_comment = { rules: [on("\n", leave()), fallback({ token: RAW_LUA })] };
for (const q of ['"', "'"]) {
  states[q === '"' ? "lua_dq" : "lua_sq"] = {
    rules: [
      on("\n", leave()),
      match(
        ESC2.filter((e) => e !== "\\\n"),
        RAW_LUA,
      ),
      on("\\\n", leave()),
      match(q, RAW_LUA, leave()),
      fallback({ token: RAW_LUA }),
    ],
  };
}
for (let k = 0; k <= LUA_LEVELS; k++) {
  states[`lua_long_${k}`] = {
    rules: [match("]" + "=".repeat(k) + "]", RAW_LUA, leave()), fallback({ token: RAW_LUA })],
  };
}

// ---------------------------------------------------------------------------
// directive names. The name is read one character at a time through a trie of
// the names that change how arguments read, and a matcher for the
// `_by_lua_block` ending; the character that ends the name picks the
// arguments state.
// ---------------------------------------------------------------------------

const SPECIAL: Record<string, string> = {
  location: "location",
  if: "if",
  rewrite: "rewrite",
  map: "map",
  geo: "map",
  split_clients: "map",
  charset_map: "map",
  types: "map",
};
const LUA_SUFFIX = "_by_lua_block";

// how much of the suffix the end of `text` matches
function suffix_match(text: string): number {
  for (let k = Math.min(LUA_SUFFIX.length, text.length); k > 0; k--) {
    if (text.endsWith(LUA_SUFFIX.slice(0, k))) return k;
  }
  return 0;
}

const name_state = (text: string): string => {
  const prefixes = Object.keys(SPECIAL).filter((n) => n.startsWith(text));
  return prefixes.length > 0 && text !== "" ? `name:${text}` : `name#${suffix_match(text)}`;
};

// every name state reached from `text` (a trie node or a suffix position)
function build_name(text: string, trie: boolean) {
  const id = trie ? `name:${text}` : `name#${text.length}`;
  if (states[id]) return;
  const rules: GrammarRule[] = [];
  states[id] = { rules };
  const done =
    trie && SPECIAL[text]
      ? SPECIAL[text]
      : !trie && text.length === LUA_SUFFIX.length
        ? "lua"
        : "args";
  rules.push(on(TERM, goto(done)));
  // the next characters that move somewhere other than the plain name state
  const next_chars = new Set<string>([...LUA_SUFFIX]);
  if (trie)
    for (const n of Object.keys(SPECIAL))
      if (n.startsWith(text) && n.length > text.length) next_chars.add(n[text.length]);
  const full = (c: string) => (trie ? text : LUA_SUFFIX.slice(0, text.length)) + c;
  for (const c of next_chars) {
    const target = name_state(full(c));
    rules.push(match(c, TOKENS.keyword, goto(target)));
    if (target.startsWith("name:")) build_name(full(c), true);
    else build_name(LUA_SUFFIX.slice(0, Number(target.slice(5))), false);
  }
  rules.push(
    match(ESC2, TOKENS.keyword, goto("name#0")),
    match("${", TOKENS.keyword, goto("name#0")),
    fallback({ token: TOKENS.keyword, ...goto("name#0") }),
  );
}

// the start of a statement
const stmt_first: GrammarRule[] = [];
{
  const firsts = new Set<string>([...Object.keys(SPECIAL).map((n) => n[0]), LUA_SUFFIX[0]]);
  for (const c of firsts) {
    const target = name_state(c);
    stmt_first.push(match(c, TOKENS.keyword, goto(target)));
    if (target.startsWith("name:")) build_name(c, true);
    else build_name(LUA_SUFFIX.slice(0, Number(target.slice(5))), false);
  }
  build_name("", false);
}

const grammar_states: States = {
  stmt: {
    rules: [
      on(WS),
      comment_rule,
      match(["}", ";", "{"], TOKENS.punctuation),
      on(['"', "'"], goto("stmt_quoted")),
      ...stmt_first,
      match(ESC2, TOKENS.keyword, goto("name#0")),
      match("${", TOKENS.keyword, goto("name#0")),
      fallback({ token: TOKENS.keyword, ...goto("name#0") }),
    ],
  },
  // a quoted first word, read as a string
  stmt_quoted: { rules: [...STRING_OPENERS, fallback(goto("args"))] },
  ...states,
};

export default define_grammar({
  name: "nginx",
  states: grammar_states,
});
