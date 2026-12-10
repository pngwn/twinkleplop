/*
 * scope: GNU make makefiles. Each line is read the way make's own reader reads it: a
 * variable assignment first (with export, unexport, override and private in front, and
 * define ... endef), then a conditional (ifeq, ifneq, ifdef, ifndef, else, endif), then
 * include, -include, sinclude, load, vpath, export, unexport and undefine, then a rule
 * (targets, `:`, `::`, `&:`, prerequisites, `|` order-only prerequisites, static pattern
 * rules, target-specific variables and a `;` recipe). A line that starts with the recipe
 * prefix after a rule is a recipe line. Variable references `$(x)`, `${x}`, `$@` and the
 * like, nested references, substitution references `$(x:.c=.o)`, built-in functions and
 * `$$` are read in every part of a line.
 *
 * known limitations:
 * - recipes are read as plain text with make's references, not as shell.
 * - `.RECIPEPREFIX` is followed when it is set to `>` (or back to a tab) with `=`, `:=`,
 *   `::=` or `:::=` (or `+=` and `?=` while it is unset); any other character, a value
 *   that comes from a reference, and a setting made inside a branch of a conditional that
 *   make skips are not followed.
 * - make expands names before it looks for a rule's colon, so a colon that comes from a
 *   reference (`$(rule_line)`) is not seen.
 * - a define body is read as text with references, so directives and rules inside it are
 *   not marked. Past 257 defines open inside one another the tokenizer's 256-level state
 *   stack runs out and the define ends too early.
 * - references (and parentheses inside them) nested more than 16 deep: the rest of the
 *   line reads as one reference, and a rule colon or assignment after that point on the
 *   line is not seen. The cap keeps the state stack small, so reading stays linear.
 * - inside `$(...)` a `${...}` (and inside `${...}` a `$(...)`) is read as its own nested
 *   reference, so a `)` inside `${...}` does not end the outer `$(`, where make counts only
 *   the outer kind of parenthesis.
 * - a `#` inside a reference (`$(subst ;,#,$(x))`) is text, not a comment, as in make 4.3
 *   and later; older make starts a comment there.
 * - `export` (or `override`) followed by several names and an assignment
 *   (`export A B := c`) reads the operator and value as names.
 *
 * edge cases: an unclosed reference, quote or parenthesis ends at the end of its line, an
 * unterminated define runs to the end of the file, and a missing endif changes nothing,
 * since each line is read on its own.
 */

import { enter, fallback, goto, keyword, leave, match, on, range } from "@twinkleplop/core";
import type { GrammarRule, GrammarState } from "@twinkleplop/core";
import * as TOKENS from "@twinkleplop/core/tokens";
import { define_grammar } from "@twinkleplop/core/compile";

const BLANK = [" ", "\t"];
const EOL = ["\n", "\r\n"];
const CONT = ["\\\n", "\\\r\n"];
// a continued line reads as one blank, so it joins words the way a space does
const GAP = [...BLANK, ...CONT];
const LINE_SPACE = [" ", "\t", "\f", "\v", "\r"];
const ANY = range([[0, 0xffff]]);
const ASSIGN = [":::=", "::=", ":=", "+=", "?=", "!=", "="];
const ESCAPED_ASSIGN = ["\\:::=", "\\::=", "\\:="];
const MODIFIERS = ["export", "unexport", "override", "private"];
const CONDITIONALS = ["ifeq", "ifneq", "ifdef", "ifndef", "else", "endif"];
const SPECIAL_TARGETS = [
  ".PHONY",
  ".SUFFIXES",
  ".DEFAULT",
  ".PRECIOUS",
  ".INTERMEDIATE",
  ".NOTINTERMEDIATE",
  ".SECONDARY",
  ".SECONDEXPANSION",
  ".DELETE_ON_ERROR",
  ".IGNORE",
  ".LOW_RESOLUTION_TIME",
  ".SILENT",
  ".EXPORT_ALL_VARIABLES",
  ".NOTPARALLEL",
  ".ONESHELL",
  ".POSIX",
];

// built-in functions by how many arguments make splits at commas (the last one keeps its
// commas), and whether `%` is a pattern in them
const FUNCTIONS: [string, number, boolean][] = [
  ["patsubst", 3, true],
  ["filter", 2, true],
  ["filter-out", 2, true],
  ["subst", 3, false],
  ["wordlist", 3, false],
  ["foreach", 3, false],
  ["let", 3, false],
  ["if", 3, false],
  ["intcmp", 5, false],
  ["addprefix", 2, false],
  ["addsuffix", 2, false],
  ["findstring", 2, false],
  ["join", 2, false],
  ["word", 2, false],
  ["file", 2, false],
  ["call", 0, false],
  ["or", 0, false],
  ["and", 0, false],
  ...[
    "abspath",
    "basename",
    "dir",
    "notdir",
    "suffix",
    "firstword",
    "lastword",
    "flavor",
    "origin",
    "realpath",
    "shell",
    "sort",
    "strip",
    "wildcard",
    "words",
    "info",
    "error",
    "warning",
    "value",
    "eval",
    "guile",
  ].map((name): [string, number, boolean] => [name, 1, false]),
];

// the recipe prefixes followed, a tab first since it is the default
const PREFIXES: [string, string][] = [
  ["tab", "\t"],
  ["gt", ">"],
];

// a backslash-newline continues the line. Two backslashes are taken together first, so
// `\\` before a line break ends the line the way make counts backslashes
const continued = (): GrammarRule[] => [on("\\\\"), match(CONT, TOKENS.operator)];

// ---------------------------------------------------------------------------
// references. Each level of nesting has its own states, so the stack holds one
// frame per open reference or parenthesis on the line, never more than
// REF_DEPTH. Past that the rest of the line reads as one reference. A reference
// ends at its closer or gives the line break back to the state that opened it
// ---------------------------------------------------------------------------

const REF_DEPTH = 16;

// `$` and one character name a variable, except the characters that start or end
// something else
const DOLLAR_NAMES = Array.from({ length: 0x7f - 0x20 }, (_, i) => String.fromCharCode(0x20 + i))
  .concat("\t")
  .filter((c) => !"({$)}#\\".includes(c))
  .map((c) => "$" + c);

// the rules that open a reference or a parenthesis at `level`
const refs = (level: number): GrammarRule[] => {
  const at = level > REF_DEPTH ? () => "too_deep" : (name: string) => `${name}_${level}`;
  return [
    match("$(", TOKENS.variable, enter(at("ref_paren"))),
    match("${", TOKENS.variable, enter(at("ref_brace"))),
    match("$$", TOKENS.string_escape),
    match(DOLLAR_NAMES, TOKENS.variable),
  ];
};
const group = (level: number, open: string, kind: string): GrammarRule =>
  match(open, TOKENS.punctuation, enter(level > REF_DEPTH ? "too_deep" : `group_${kind}_${level}`));

const REFS = refs(1);

const ref_states = (): Record<string, GrammarState> => {
  const states: Record<string, GrammarState> = {
    too_deep: { rules: [...continued(), on(EOL, leave()), fallback({ token: TOKENS.variable })] },
  };
  const groups = [...new Set(FUNCTIONS.map(([, args, pattern]) => `${args}${pattern ? "p" : ""}`))];
  for (let level = 1; level <= REF_DEPTH; level++) {
    const inner = refs(level + 1);
    for (const [kind, open, close] of [
      ["paren", "(", ")"],
      ["brace", "{", "}"],
    ]) {
      const k = (name: string) => `${name}_${kind}_${level}`;
      const shut = match(close, TOKENS.variable, leave());
      const end = on(EOL, leave());
      const nested = group(level + 1, open, kind);
      states[k("ref")] = {
        rules: [
          on(
            FUNCTIONS.map(([name]) => name),
            goto(k("function_probe")),
          ),
          fallback(goto(k("name"))),
        ],
      };
      // a function name counts only when a blank or the end of the line follows it
      states[k("function_probe")] = {
        mode: "probe",
        fallback: k("function"),
        rules: [on([...GAP, ...EOL], goto(k("function"))), fallback(goto(k("name")))],
      };
      states[k("function")] = {
        rules: groups.map((g) =>
          match(
            FUNCTIONS.filter(([, a, p]) => `${a}${p ? "p" : ""}` === g).map(([name]) => name),
            TOKENS.builtin,
            goto(k(`args_${g}_1`)),
          ),
        ),
      };
      states[k("name")] = {
        rules: [
          shut,
          ...inner,
          match(
            open,
            TOKENS.variable,
            enter(level < REF_DEPTH ? `name_group_${kind}_${level + 1}` : "too_deep"),
          ),
          match(":", TOKENS.operator, goto(k("substitution"))),
          match("\\\\", TOKENS.variable),
          ...continued(),
          end,
          fallback({ token: TOKENS.variable }),
        ],
      };
      if (level > 1)
        states[k("name_group")] = {
          rules: [
            shut,
            ...inner,
            match(
              open,
              TOKENS.variable,
              enter(level < REF_DEPTH ? `name_group_${kind}_${level + 1}` : "too_deep"),
            ),
            match("\\\\", TOKENS.variable),
            ...continued(),
            end,
            fallback({ token: TOKENS.variable }),
          ],
        };
      states[k("substitution")] = {
        rules: [
          shut,
          ...inner,
          nested,
          match("=", TOKENS.operator),
          match("%", TOKENS.constant),
          on("\\\\"),
          ...continued(),
          end,
        ],
      };
      // the line states open only a parenthesis, in the arguments of ifeq
      if (level > 1 || kind === "paren")
        states[`group_${kind}_${level}`] = {
          rules: [
            match(close, TOKENS.punctuation, leave()),
            ...inner,
            nested,
            on("\\\\"),
            ...continued(),
            end,
          ],
        };
      for (const g of groups) {
        const args = Number.parseInt(g, 10);
        const count = args === 0 ? 1 : args;
        for (let n = 1; n <= count; n++) {
          const comma =
            args === 0
              ? [match(",", TOKENS.punctuation)]
              : n < args
                ? [match(",", TOKENS.punctuation, goto(k(`args_${g}_${n + 1}`)))]
                : [];
          states[k(`args_${g}_${n}`)] = {
            rules: [
              shut,
              ...inner,
              nested,
              ...comma,
              ...(g.endsWith("p") ? [match("%", TOKENS.constant)] : []),
              on("\\\\"),
              ...continued(),
              end,
            ],
          };
        }
      }
    }
  }
  return states;
};

// ---------------------------------------------------------------------------
// look-aheads skip references the way make does when it looks for an assignment
// or a rule's colon: inside `$(` only `(` and `)` count, inside `${` only `{`
// and `}`. A look-ahead never pops (a pop does not move past the closer), so each
// level is its own state and a close moves to the level below with a push the
// look-ahead's end throws away. Past PROBE_DEPTH levels the count stops growing
// ---------------------------------------------------------------------------

const PROBE_DEPTH = 16;

// the rules `base` needs to skip references, and the states they use. `decided` is where
// the look-ahead resolves when the line ends inside a reference
const probe_refs = (
  states: Record<string, GrammarState>,
  base: string,
  decided: string,
): GrammarRule[] => {
  const f = (name: string) => `${base}_ref_${name}`;
  for (const [kind, open, close] of [
    ["p", "(", ")"],
    ["b", "{", "}"],
  ]) {
    for (let depth = 1; depth <= PROBE_DEPTH; depth++) {
      states[f(`${kind}${depth}`)] = {
        mode: "probe",
        fallback: decided,
        rules: [
          on(open, depth < PROBE_DEPTH ? enter(f(`${kind}${depth + 1}`)) : {}),
          on(close, enter(depth === 1 ? base : f(`${kind}${depth - 1}`))),
          on(["\\\\", ...CONT]),
          on(EOL, goto(decided)),
          fallback(),
        ],
      };
    }
  }
  // `$` and the character after it, which make skips together
  states[f("dollar")] = {
    mode: "probe",
    fallback: decided,
    rules: [on(["\n", "\r", "#", "\\"], goto(base)), on(ANY, enter(base))],
  };
  return [on("$(", enter(f("p1"))), on("${", enter(f("b1"))), on("$", enter(f("dollar")))];
};

// ---------------------------------------------------------------------------
// one set of line states per recipe prefix
// ---------------------------------------------------------------------------

const mode = (name: string, prefix: string): Record<string, GrammarState> => {
  const s = (state: string) => `${name}_${state}`;
  const states: Record<string, GrammarState> = {};
  const tab = prefix === "\t";
  // the prefix itself: a tab stays blank, any other character is marked
  const prefix_rule = (next: string) =>
    tab ? on(prefix, goto(s(next))) : match(prefix, TOKENS.operator, goto(s(next)));

  const comment = (target: string): string => {
    const id = s(`comment_to_${target}`);
    if (!states[id]) {
      states[id] = {
        rules: [
          match("\\\\", TOKENS.comment),
          match(CONT, TOKENS.comment),
          on(EOL, goto(s(target))),
          fallback({ token: TOKENS.comment }),
        ],
      };
    }
    return id;
  };
  const opens_comment = (target: string) => match("#", TOKENS.comment, goto(comment(target)));
  const line_end = (target: string) => on(EOL, goto(s(target)));

  // a probe that has read a word: a blank or the line's end decides `done`, anything else
  // makes the word part of a longer one
  const word_probe = (
    id: string,
    on_gap: string,
    on_end: string,
    otherwise: string,
    end_chars: string[] = [...EOL, "#"],
  ) => {
    states[s(id)] = {
      mode: "probe",
      fallback: s(on_end),
      rules: [
        on(GAP, goto(s(on_gap))),
        on(end_chars, goto(s(on_end))),
        fallback(goto(s(otherwise))),
      ],
    };
  };
  // a probe past the blanks after a word: an assignment operator makes the word a name
  const gap_probe = (id: string, on_assign: string, otherwise: string) => {
    states[s(id)] = {
      mode: "probe",
      fallback: s(otherwise),
      rules: [on(GAP), on(ASSIGN, goto(s(on_assign))), fallback(goto(s(otherwise)))],
    };
  };

  // -------------------------------------------------------------------------
  // line starts, outside a rule (`top`) and after one (`rule`)
  // -------------------------------------------------------------------------

  for (const ctx of ["top", "rule"]) {
    const after_rule = ctx === "rule";
    states[s(`line_${ctx}`)] = {
      rules: [
        ...(after_rule ? [prefix_rule("recipe_start")] : []),
        on(["﻿", ...LINE_SPACE], goto(s(`gap_${ctx}`))),
        on(CONT, goto(s(`gap_${ctx}`))),
        on(EOL),
        opens_comment(`line_${ctx}`),
        fallback(goto(s(`probe_line_${ctx}`))),
      ],
    };
    states[s(`gap_${ctx}`)] = {
      rules: [
        on([...LINE_SPACE, ...CONT]),
        line_end(`line_${ctx}`),
        opens_comment(`line_${ctx}`),
        fallback(goto(s(`probe_line_${ctx}`))),
      ],
    };
    // the first word: a conditional keeps the rule open, everything else is decided in
    // `probe_first`
    states[s(`probe_line_${ctx}`)] = {
      mode: "probe",
      fallback: s("other"),
      rules: [on(CONDITIONALS, goto(s(`probe_if_${ctx}`))), fallback(goto(s("probe_first")))],
    };
    word_probe(`probe_if_${ctx}`, `probe_if_gap_${ctx}`, `conditional_${ctx}`, "probe_name");
    gap_probe(`probe_if_gap_${ctx}`, "assign", `conditional_${ctx}`);
  }

  // the first word when it is not a conditional
  states[s("probe_first")] = {
    mode: "probe",
    fallback: s("other"),
    rules: [
      on(["include", "-include", "sinclude", "load", "-load"], goto(s("probe_include"))),
      on("vpath", goto(s("probe_vpath"))),
      on(["export", "unexport"], goto(s("probe_export"))),
      on(["override", "private"], goto(s("probe_override"))),
      on("define", goto(s("probe_define_l"))),
      on("undefine", goto(s("probe_undefine_l"))),
      on("endef", goto(s("probe_endef"))),
      fallback(goto(s("probe_name"))),
    ],
  };
  word_probe("probe_include", "probe_include_gap", "include", "probe_name");
  gap_probe("probe_include_gap", "assign", "include");
  word_probe("probe_vpath", "probe_vpath_gap", "vpath", "probe_name");
  gap_probe("probe_vpath_gap", "assign", "vpath");
  word_probe("probe_endef", "probe_endef_gap", "endef", "probe_name");
  gap_probe("probe_endef_gap", "assign", "endef");
  word_probe("probe_export", "probe_export_gap", "export", "probe_name");
  gap_probe("probe_export_gap", "assign", "probe_modified_x");
  word_probe("probe_override", "probe_override_gap", "other", "probe_name");
  gap_probe("probe_override_gap", "assign", "probe_modified_l");

  // after a first modifier: more modifiers, define, undefine or the name. `x` lines that
  // are not assignments are export lines, `l` lines go on to look for a rule's colon
  for (const family of ["l", "x"]) {
    const not_assignment = family === "x" ? "export" : "other";
    states[s(`probe_modified_${family}`)] = {
      mode: "probe",
      fallback: s(not_assignment),
      rules: [
        on(MODIFIERS, goto(s(`probe_modifier_${family}`))),
        on("define", goto(s(`probe_define_${family}`))),
        on("undefine", goto(s(`probe_undefine_${family}`))),
        fallback(goto(s(`probe_name_${family}`))),
      ],
    };
    word_probe(
      `probe_modifier_${family}`,
      `probe_modifier_gap_${family}`,
      not_assignment,
      `probe_name_${family}`,
    );
    gap_probe(`probe_modifier_gap_${family}`, "assign", `probe_modified_${family}`);
    word_probe(
      `probe_define_${family}`,
      `probe_define_gap_${family}`,
      "define",
      `probe_name_${family}`,
    );
    gap_probe(`probe_define_gap_${family}`, "assign", "define");
    word_probe(
      `probe_undefine_${family}`,
      `probe_undefine_gap_${family}`,
      "undefine",
      `probe_name_${family}`,
    );
    gap_probe(`probe_undefine_gap_${family}`, "assign", "undefine");
  }
  // an `l` name is the first word, read by `probe_name`
  states[s("probe_name_l")] = {
    mode: "probe",
    fallback: s("other"),
    rules: [fallback(goto(s("probe_name")))],
  };

  // the name of a possible assignment. make stops at the first blank, `=`, `:` or `#`
  for (const semi of [false, true]) {
    const tail = semi ? "_semi" : "";
    states[s(`probe_name${tail}`)] = {
      mode: "probe",
      fallback: s("other"),
      rules: [
        on(CONT, goto(s(`probe_name_gap${tail}`))),
        on("\\\\"),
        on(ESCAPED_ASSIGN, goto(s("assign"))),
        on("\\:", goto(s(semi ? "other" : "probe_rule"))),
        on(["\\#", "\\;"]),
        on(ASSIGN, goto(s("assign"))),
        on(":", goto(s(semi ? "other" : "rule"))),
        ...probe_refs(states, s(`probe_name${tail}`), s("other")),
        on(BLANK, goto(s(`probe_name_gap${tail}`))),
        on([...EOL, "#"], goto(s("other"))),
        semi ? on(";") : on(";", goto(s("probe_name_semi"))),
        fallback(),
      ],
    };
    states[s(`probe_name_gap${tail}`)] = {
      mode: "probe",
      fallback: s("other"),
      rules: [
        on(GAP),
        on(ASSIGN, goto(s("assign"))),
        ...(semi ? [] : [on(":", goto(s("rule")))]),
        on([...EOL, "#", ";"], goto(s("other"))),
        fallback(goto(s(semi ? "other" : "probe_rule"))),
      ],
    };
  }
  // not an assignment: a rule when a colon comes before a `;`, `#` or the line's end
  states[s("probe_rule")] = {
    mode: "probe",
    fallback: s("other"),
    rules: [
      on(["\\\\", "\\:", "\\#", "\\;"]),
      on(CONT),
      ...probe_refs(states, s("probe_rule"), s("other")),
      on(":", goto(s("rule"))),
      on([...EOL, "#", ";"], goto(s("other"))),
      fallback(),
    ],
  };
  // a name after `export`: anything but an assignment makes the line an export line
  states[s("probe_name_x")] = {
    mode: "probe",
    fallback: s("export"),
    rules: [
      on(CONT, goto(s("probe_name_gap_x"))),
      on(["\\\\", "\\#"]),
      on(ESCAPED_ASSIGN, goto(s("assign"))),
      on(ASSIGN, goto(s("assign"))),
      ...probe_refs(states, s("probe_name_x"), s("export")),
      on(BLANK, goto(s("probe_name_gap_x"))),
      on([...EOL, "#", ":", "\\:"], goto(s("export"))),
      fallback(),
    ],
  };
  gap_probe("probe_name_gap_x", "assign", "export");

  // -------------------------------------------------------------------------
  // assignments, global and target-specific
  // -------------------------------------------------------------------------

  for (const scope of ["assign", "target_var"]) {
    const a = (state: string) => s(`${scope}_${state}`);
    const name_start = scope === "assign" ? s("assign_name_start") : a("name");
    states[scope === "assign" ? s("assign") : s("target_var")] = {
      rules: [on(GAP), on(MODIFIERS, goto(a("modifier_probe"))), fallback(goto(name_start))],
    };
    // `export = 1` names a variable `export`
    states[a("modifier_probe")] = {
      mode: "probe",
      fallback: name_start,
      rules: [on(GAP, goto(a("modifier_gap"))), fallback(goto(name_start))],
    };
    states[a("modifier_gap")] = {
      mode: "probe",
      fallback: name_start,
      rules: [on(GAP), on(ASSIGN, goto(name_start)), fallback(goto(a("modifier")))],
    };
    states[a("modifier")] = {
      rules: [
        match(MODIFIERS, TOKENS.keyword, goto(scope === "assign" ? s("assign") : s("target_var"))),
      ],
    };
    states[a("name")] = {
      rules: [
        match("\\\\", TOKENS.variable),
        ...continued(),
        match(ASSIGN, TOKENS.operator, goto(s("value"))),
        ...REFS,
        on(BLANK, goto(a("name_gap"))),
        line_end("line_top"),
        fallback({ token: TOKENS.variable }),
      ],
    };
    states[a("name_gap")] = {
      rules: [
        on(BLANK),
        ...continued(),
        match(ASSIGN, TOKENS.operator, goto(s("value"))),
        fallback(goto(s("value"))),
      ],
    };
  }
  states[s("assign_name_start")] = {
    rules: [
      match(".RECIPEPREFIX", TOKENS.variable, goto(s("prefix_operator"))),
      fallback(goto(s("assign_name"))),
    ],
  };
  states[s("prefix_operator")] = {
    rules: [
      on(BLANK),
      ...continued(),
      match(
        ["=", ":=", "::=", ":::=", ...(tab ? ["+=", "?="] : [])],
        TOKENS.operator,
        goto(s("prefix_value")),
      ),
      match(ASSIGN, TOKENS.operator, goto(s("value"))),
      fallback(goto(s("assign_name"))),
    ],
  };
  // the first character of the value becomes the recipe prefix, an empty value a tab
  states[s("prefix_value")] = {
    rules: [
      on(BLANK),
      on(CONT),
      ...PREFIXES.filter(([, p]) => p !== "\t").map(([other, p]) => on(p, goto(`${other}_value`))),
      on(EOL, goto("tab_line_top")),
      match("#", TOKENS.comment, goto("tab_comment_to_line_top")),
      fallback(goto(s("value"))),
    ],
  };
  states[s("value")] = {
    rules: [
      match("\\#", TOKENS.string_escape),
      on("\\\\"),
      ...continued(),
      ...REFS,
      opens_comment("line_top"),
      line_end("line_top"),
    ],
  };

  // -------------------------------------------------------------------------
  // rules
  // -------------------------------------------------------------------------

  const SEPARATORS = ["&::", "&:", "::", ":"];
  const target_common = [
    ...continued(),
    match(SEPARATORS, TOKENS.operator, goto(s("after_colon"))),
    ...REFS,
    match("%", TOKENS.constant),
    match(["\\\\", "\\:", "\\#", "\\;"], TOKENS.function),
    opens_comment("line_top"),
    line_end("line_top"),
  ];
  states[s("rule")] = {
    rules: [
      on(BLANK),
      on(SPECIAL_TARGETS, goto(s("special_probe"))),
      ...target_common,
      fallback({ token: TOKENS.function, ...goto(s("target")) }),
    ],
  };
  states[s("special_probe")] = {
    mode: "probe",
    fallback: s("special"),
    rules: [on([...GAP, ...EOL, ":", "&"], goto(s("special"))), fallback(goto(s("target")))],
  };
  states[s("special")] = { rules: [match(SPECIAL_TARGETS, TOKENS.builtin, goto(s("target")))] };
  states[s("target")] = {
    rules: [on(BLANK, goto(s("rule"))), ...target_common, fallback({ token: TOKENS.function })],
  };

  // after the colon: a target-specific variable or prerequisites
  states[s("after_colon")] = { rules: [fallback(goto(s("tvp")))] };
  states[s("tvp")] = {
    mode: "probe",
    fallback: s("prerequisites"),
    rules: [on(GAP), on(MODIFIERS, goto(s("tvp_modifier"))), fallback(goto(s("tvp_name")))],
  };
  states[s("tvp_modifier")] = {
    mode: "probe",
    fallback: s("prerequisites"),
    rules: [on(GAP, goto(s("tvp_modifier_gap"))), fallback(goto(s("tvp_name")))],
  };
  states[s("tvp_modifier_gap")] = {
    mode: "probe",
    fallback: s("prerequisites"),
    rules: [on(GAP), on(ASSIGN, goto(s("target_var"))), fallback(goto(s("tvp")))],
  };
  states[s("tvp_name")] = {
    mode: "probe",
    fallback: s("prerequisites"),
    rules: [
      on(CONT, goto(s("tvp_gap"))),
      on("\\\\"),
      on(ESCAPED_ASSIGN, goto(s("target_var"))),
      on(ASSIGN, goto(s("target_var"))),
      ...probe_refs(states, s("tvp_name"), s("prerequisites")),
      on(BLANK, goto(s("tvp_gap"))),
      on([...EOL, "#", ";", ":"], goto(s("prerequisites"))),
      fallback(),
    ],
  };
  states[s("tvp_gap")] = {
    mode: "probe",
    fallback: s("prerequisites"),
    rules: [on(GAP), on(ASSIGN, goto(s("target_var"))), fallback(goto(s("prerequisites")))],
  };

  const prerequisite_common = [
    ...continued(),
    on(["\\\\", "\\:", "\\#", "\\;", "\\|"]),
    ...REFS,
    match("%", TOKENS.constant),
    match("|", TOKENS.operator),
    match(["::", ":"], TOKENS.operator),
    match(";", TOKENS.operator, goto(s("recipe"))),
    opens_comment("line_rule"),
    line_end("line_rule"),
  ];
  states[s("prerequisites")] = {
    rules: [
      on(BLANK),
      keyword([".WAIT"], goto(s("prerequisite")), TOKENS.builtin),
      ...prerequisite_common,
      fallback(goto(s("prerequisite"))),
    ],
  };
  states[s("prerequisite")] = {
    rules: [on(BLANK, goto(s("prerequisites"))), ...prerequisite_common, fallback()],
  };

  // -------------------------------------------------------------------------
  // recipes
  // -------------------------------------------------------------------------

  states[s("recipe_start")] = {
    rules: [on(BLANK), match(["@", "-", "+"], TOKENS.operator), fallback(goto(s("recipe")))],
  };
  states[s("recipe")] = {
    rules: [
      on("\\\\"),
      match(CONT, TOKENS.operator, goto(s("recipe_continued"))),
      ...REFS,
      line_end("line_rule"),
    ],
  };
  // make drops the recipe prefix that starts a continued recipe line
  states[s("recipe_continued")] = {
    rules: [prefix_rule("recipe"), fallback(goto(s("recipe")))],
  };

  // -------------------------------------------------------------------------
  // conditionals, which keep a rule open
  // -------------------------------------------------------------------------

  for (const ctx of ["top", "rule"]) {
    const c = (state: string) => s(`${state}_${ctx}`);
    const line = `line_${ctx}`;
    const ends = [opens_comment(line), line_end(line)];
    states[c("conditional")] = {
      rules: [
        match(["ifeq", "ifneq"], TOKENS.keyword, goto(c("if_equal"))),
        match(["ifdef", "ifndef"], TOKENS.keyword, goto(c("if_defined"))),
        match("else", TOKENS.keyword, goto(c("else"))),
        match("endif", TOKENS.keyword, goto(c("if_tail"))),
      ],
    };
    states[c("else")] = {
      rules: [
        on(GAP),
        on(["ifeq", "ifneq", "ifdef", "ifndef"], goto(c("else_probe"))),
        fallback(goto(c("if_tail"))),
      ],
    };
    states[c("else_probe")] = {
      mode: "probe",
      fallback: c("conditional"),
      rules: [on([...GAP, ...EOL, "#"], goto(c("conditional"))), fallback(goto(c("if_tail")))],
    };
    states[c("if_defined")] = {
      rules: [on(BLANK), ...continued(), ...REFS, ...ends, fallback({ token: TOKENS.variable })],
    };
    states[c("if_equal")] = {
      rules: [
        on(BLANK),
        ...continued(),
        match("(", TOKENS.punctuation, goto(c("if_first"))),
        match('"', TOKENS.string, goto(c("if_first_double"))),
        match("'", TOKENS.string, goto(c("if_first_single"))),
        ...ends,
        fallback(goto(c("if_tail"))),
      ],
    };
    const if_args = [on("\\\\"), ...continued(), ...REFS, group(1, "(", "paren"), ...ends];
    states[c("if_first")] = {
      rules: [match(",", TOKENS.punctuation, goto(c("if_second"))), ...if_args],
    };
    states[c("if_second")] = {
      rules: [match(")", TOKENS.punctuation, goto(c("if_tail"))), ...if_args],
    };
    for (const [quote, q] of [
      ['"', "double"],
      ["'", "single"],
    ]) {
      const body = [...continued(), ...REFS, ...ends, fallback({ token: TOKENS.string })];
      states[c(`if_first_${q}`)] = {
        rules: [match(quote, TOKENS.string, goto(c("if_between"))), ...body],
      };
      states[c(`if_second_${q}`)] = {
        rules: [match(quote, TOKENS.string, goto(c("if_tail"))), ...body],
      };
    }
    states[c("if_between")] = {
      rules: [
        on(BLANK),
        ...continued(),
        match('"', TOKENS.string, goto(c("if_second_double"))),
        match("'", TOKENS.string, goto(c("if_second_single"))),
        ...ends,
        fallback(goto(c("if_tail"))),
      ],
    };
    states[c("if_tail")] = { rules: [on(BLANK), ...continued(), ...REFS, ...ends] };
  }

  // -------------------------------------------------------------------------
  // other directives
  // -------------------------------------------------------------------------

  const top_ends = [opens_comment("line_top"), line_end("line_top")];
  states[s("include")] = {
    rules: [
      match(["include", "-include", "sinclude", "load", "-load"], TOKENS.keyword, goto(s("files"))),
    ],
  };
  states[s("files")] = { rules: [...continued(), ...REFS, ...top_ends] };
  states[s("vpath")] = { rules: [match("vpath", TOKENS.keyword, goto(s("vpath_args")))] };
  states[s("vpath_args")] = {
    rules: [...continued(), ...REFS, match("%", TOKENS.constant), ...top_ends],
  };
  states[s("export")] = {
    rules: [match(["export", "unexport"], TOKENS.keyword, goto(s("names")))],
  };
  states[s("undefine")] = {
    rules: [
      on(GAP),
      match(MODIFIERS, TOKENS.keyword),
      match("undefine", TOKENS.keyword, goto(s("names"))),
    ],
  };
  states[s("names")] = {
    rules: [on(BLANK), ...continued(), ...REFS, ...top_ends, fallback({ token: TOKENS.variable })],
  };
  states[s("endef")] = { rules: [match("endef", TOKENS.keyword, goto(s("tail")))] };
  states[s("tail")] = { rules: [...continued(), ...REFS, ...top_ends] };
  states[s("other")] = { rules: [...continued(), ...REFS, ...top_ends] };

  // -------------------------------------------------------------------------
  // define ... endef. The outer body sits at the bottom of the stack, each define
  // inside it pushes a level that its endef pops
  // -------------------------------------------------------------------------

  states[s("define")] = {
    rules: [
      on(GAP),
      match(MODIFIERS, TOKENS.keyword),
      match("define", TOKENS.keyword, goto(s("define_name_outer"))),
    ],
  };
  for (const depth of ["outer", "inner"]) {
    const d = (state: string) => s(`${state}_${depth}`);
    states[d("define_name")] = {
      rules: [
        on(BLANK),
        ...continued(),
        match(ASSIGN, TOKENS.operator, goto(d("define_rest"))),
        ...REFS,
        opens_comment(`body_start_${depth}`),
        line_end(`body_start_${depth}`),
        fallback({ token: TOKENS.variable }),
      ],
    };
    states[d("define_rest")] = {
      rules: [
        ...continued(),
        ...REFS,
        opens_comment(`body_start_${depth}`),
        line_end(`body_start_${depth}`),
      ],
    };
    // a body line that starts with the recipe prefix is never define or endef
    states[d("body_start")] = {
      rules: [prefix_rule(`body_${depth}`), on(EOL), fallback(goto(d("body_gap")))],
    };
    states[d("body_gap")] = {
      rules: [
        on(LINE_SPACE),
        on("endef", goto(d("endef_probe"))),
        on("define", goto(d("define_probe"))),
        line_end(`body_start_${depth}`),
        fallback(goto(d("body"))),
      ],
    };
    // make takes endef and define as words only before a blank or the line's end
    states[d("endef_probe")] = {
      mode: "probe",
      fallback: d("endef"),
      rules: [on([...GAP, ...EOL], goto(d("endef"))), fallback(goto(d("body")))],
    };
    states[d("define_probe")] = {
      mode: "probe",
      fallback: d("nested"),
      rules: [on([...GAP, ...EOL], goto(d("nested"))), fallback(goto(d("body")))],
    };
    states[d("nested")] = {
      rules: [
        match("define", TOKENS.keyword, enter(s("define_name_inner"))),
        line_end(`body_start_${depth}`),
        fallback(goto(d("body"))),
      ],
    };
    states[d("body")] = {
      rules: [on("\\\\"), ...continued(), ...REFS, line_end(`body_start_${depth}`)],
    };
    states[d("endef")] = {
      rules: [
        match("endef", TOKENS.keyword, goto(depth === "outer" ? s("tail") : d("endef_tail"))),
      ],
    };
  }
  // the line of an inner endef hands its line break back to the level it pops to
  states[s("endef_tail_inner")] = {
    rules: [
      on(EOL, leave()),
      ...continued(),
      ...REFS,
      match("#", TOKENS.comment, goto(s("endef_comment_inner"))),
    ],
  };
  states[s("endef_comment_inner")] = {
    rules: [
      match("\\\\", TOKENS.comment),
      match(CONT, TOKENS.comment),
      on(EOL, leave()),
      fallback({ token: TOKENS.comment }),
    ],
  };

  return states;
};

const modes = Object.assign({}, ...PREFIXES.map(([name, prefix]) => mode(name, prefix)));

export default define_grammar({
  name: "make",
  states: {
    tab_line_top: modes.tab_line_top,
    ...modes,
    ...ref_states(),
  },
});
