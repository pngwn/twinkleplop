import type { Grammar, CompiledGrammar, PatternInfo, GrammarState, GrammarRule } from "./types";
import { RUN_EMITTING, RUN_TOKENLESS } from "./types";
import {
  ASCII,
  DIGIT,
  LETTER,
  LOWER,
  UPPER,
  ALNUM,
  SPACE,
  WORD,
  HEX,
  PRINT,
  PUNCT,
  CONTROL,
} from "./constants";

// helper function to set character mapping
function set_char_mapping(
  char_maps: Uint16Array,
  state_id: number,
  char_code: number,
  rule_idx: number,
): void {
  const index = state_id * 128 + char_code;
  // always use the first rule that matches a character
  // this gives us predictable precedence
  if (char_maps[index] === 65535) {
    char_maps[index] = rule_idx;
  }
}

// record a rule's claim over a span of codepoints >= 128, as a range.
//
// this used to be a per-codepoint object map, which meant a rule written as
// range([[0x80, 0xffff]]) - the usual way to say "any unicode identifier
// character" - materialised 65408 own properties per state it appeared in.
// python does that in three states and paid roughly 11ms at import for it, ten
// times what every other grammar paid. ranges are stored as ranges instead;
// the tokenizer scans the list, which stays short because non-ascii rules are
// rare. module scope rather than a closure inside compile() so that grammars
// with no non-ascii rules at all do not allocate one per compile.
function add_non_ascii(
  build: Map<number, number[]>,
  state_id: number,
  start: number,
  end: number,
  rule_idx: number,
  state_name: string,
  subject: string,
): void {
  let list = build.get(state_id);
  if (list === undefined) {
    list = [];
    build.set(state_id, list);
  }
  for (let i = 0; i < list.length; i += 3) {
    if (start <= list[i + 1] && end >= list[i]) {
      throw new Error(
        `Grammar validation error in state "${state_name}": ` +
          `Multiple rules match ${subject}. ` +
          `Rule ${list[i + 2]} and rule ${rule_idx} both match this character.`,
      );
    }
  }
  list.push(start, end, rule_idx);
}

// stable and longest first, buckets are tiny and mostly ordered so this beats a comparator sort
function sort_by_length_desc(bucket: PatternInfo[]): void {
  for (let i = 1; i < bucket.length; i++) {
    const item = bucket[i];
    let j = i - 1;
    while (j >= 0 && bucket[j].length < item.length) {
      bucket[j + 1] = bucket[j];
      j--;
    }
    bucket[j + 1] = item;
  }
}

// preprocess grammar to expand match_within rules into states
function preprocess_grammar(grammar: Grammar): Grammar {
  const processed_grammar: Grammar = {
    name: grammar.name,
    states: { ...grammar.states },
  };

  // track generated states, a content state pops back to whatever pushed it
  // so identical match_within rules share one
  const generated_states: Record<string, GrammarState> = {};
  const content_states = new Map<string, string>();

  // process each state
  for (const [state_name, state] of Object.entries(processed_grammar.states)) {
    const processed_rules: GrammarRule[] = [];

    for (const rule of state.rules ?? []) {
      if (rule.match_delimited) {
        const span = rule.match_delimited;
        if (
          span.start.length < 2 ||
          span.start.charCodeAt(0) >= 128 ||
          !span.open ||
          !span.close ||
          !span.end ||
          !Number.isSafeInteger(span.max_length) ||
          span.max_length < 0 ||
          rule.match ||
          rule.range ||
          rule.any ||
          rule.match_within ||
          state.mode === "probe"
        ) {
          throw new Error(`Invalid match_delimited rule in state "${state_name}"`);
        }
        processed_rules.push({ ...rule, match: span.start });
      } else if (rule.match_within) {
        if ((rule.match_within as any).begin !== undefined) {
          throw new Error(
            `Grammar error in state "${state_name}" rule ${processed_rules.length}: ` +
              `match_within uses "start" not "begin". ` +
              `Change { begin: "..." } to { start: "..." }.`,
          );
        }
        const { start, end, escape, multiline } = rule.match_within;
        const key = JSON.stringify([start, end, escape, multiline, rule.token]);
        const shared = content_states.get(key);
        const content_state_name = shared ?? `__match_within_${content_states.size}`;
        content_states.set(key, content_state_name);

        // replace match_within rule with a rule that enters the generated state
        processed_rules.push({
          match: rule.match_within.start,
          token: rule.token,
          state: content_state_name,
          seal: rule.seal,
        });
        if (shared) continue;

        // create the content state
        const content_rules: GrammarRule[] = [];

        // a single-line form ends at a line break (\n, \r\n or \r) without taking
        // it, so the parent state reads the break and the next line starts
        // fresh. when the end delimiter is the line break itself it is taken
        // as the end, as before
        const single_line = multiline === false && end !== "\n";

        // add escape handling if specified
        if (rule.match_within.escape) {
          content_rules.push({
            match: rule.match_within.escape,
            token: rule.token,
            state: `${content_state_name}_escape`,
          });

          // create escape state that consumes one character and returns
          const escape_rules: GrammarRule[] = [];
          if (single_line) {
            // an escaped crlf is one line break, as an escaped lf is
            escape_rules.push({
              match: "\r",
              token: rule.token,
              state: `${content_state_name}_escape_cr`,
              exit: true,
            });
            generated_states[`${content_state_name}_escape_cr`] = {
              rules: [
                { match: "\n", token: rule.token, exit: true },
                { any: true, exit: true },
              ],
            };
          }
          escape_rules.push({
            range: [0, 0xffff],
            token: rule.token,
            exit: true,
          });
          generated_states[`${content_state_name}_escape`] = { rules: escape_rules };
        }

        // add end delimiter rule
        content_rules.push({
          match: rule.match_within.end,
          token: rule.token,
          exit: true,
        });

        if (single_line) {
          content_rules.push({ match: ["\n", "\r"], exit: true });
        }

        // add default rule to consume any other character, 0xffff covers utf-16 surrogate halves
        content_rules.push({
          range: [0, 0xffff],
          token: rule.token,
        });

        generated_states[content_state_name] = {
          rules: content_rules,
        };
      } else {
        // keep non match_within rules as is
        processed_rules.push(rule);
      }
    }

    processed_grammar.states[state_name] = {
      ...state,
      rules: processed_rules,
    };
  }

  // add generated states to the grammar
  Object.assign(processed_grammar.states, generated_states);

  return processed_grammar;
}
export function define_grammar(grammar: Grammar): Grammar {
  return grammar;
}

export function compile(grammar: Grammar): CompiledGrammar {
  // preprocess grammar to expand match_within rules
  const processed_grammar = preprocess_grammar(grammar);
  const state_names = Object.keys(processed_grammar.states);
  const state_map = new Map<string, number>();
  state_names.forEach((name, idx) => state_map.set(name, idx));

  // map token names to sequential IDs
  const token_type_set = new Set<string>();
  for (const name of state_names) {
    const state = processed_grammar.states[name];
    (state.rules ?? []).forEach((rule) => {
      if (rule.token) {
        token_type_set.add(rule.token);
      }
    });
  }
  const token_types = Array.from(token_type_set);
  const token_type_map = new Map<string, number>();
  token_types.forEach((type, idx) => token_type_map.set(type, idx));

  if (state_names.length > 65534) {
    throw new Error(
      `Grammar exceeds state limit: ${state_names.length} states (max 65534, including states generated by match_within).`,
    );
  }

  const grammar_label = grammar.name ?? "unnamed";

  // set to true when any rule sets seal/boundary; the tokenizer uses this
  // to skip per-emission seal_flags lookup on grammars that don't opt in.
  let has_seals = false;

  // warn about exit:true in the root state, there is no parent to return to
  const root_state_name = state_names[0];
  const root_state = processed_grammar.states[root_state_name];
  (root_state.rules ?? []).forEach((rule, rule_idx) => {
    if (rule.exit && !rule.state) {
      console.warn(
        `Grammar warning: rule ${rule_idx} in root state "${root_state_name}" ` +
          `has exit:true but there is no parent state to return to. ` +
          `This exit will be a no-op.`,
      );
    }
  });

  // pre-allocate transitions and character maps
  const max_rules = 256;
  const transitions = new Uint16Array(state_names.length * max_rules * 3);
  transitions.fill(65535);

  // initialize char_maps with 65535 (no rule)
  const char_maps = new Uint16Array(state_names.length * 128);
  char_maps.fill(65535);

  const fallback_transitions = new Uint16Array(state_names.length * 3);
  fallback_transitions.fill(65535);

  // seal flags, indexed by (state * 256 + rule_idx), and fallback-seal flags
  // indexed by state. a 1 means the emission at that rule seals a lexeme
  // boundary (blocks backward coalescing). kept in separate Uint8Arrays so
  // the transitions table's stack_op slot stays in {0,1,2} — the tokenizer
  // reads it without a mask on every transition.
  const seal_flags = new Uint8Array(state_names.length * max_rules);
  const fallback_seal_flags = new Uint8Array(state_names.length);

  const keywords = new Map();
  // the tokenizer only reads a pattern's codes, so states share them
  const codes_of = new Map<string, Uint16Array>();
  const patterns = new Map(); // state -> char -> Array<{codes, length, rule_idx}>
  // state -> flat [start, end, rule_idx] triples covering codepoints >= 128.
  // see add_non_ascii for why these are ranges and not per-codepoint entries.
  const non_ascii_build = new Map<number, number[]>();
  const boundary_rules = new Set<number>(); // track rules that require boundary checking
  // track which states are probe states based on state.mode property
  const probe_states = new Set<number>();
  // track fallback states for probe states
  const probe_fallbacks = new Map<number, number>();

  state_names.forEach((name) => {
    const state = processed_grammar.states[name];
    const state_id = state_map.get(name);
    if (state_id === undefined) {
      throw new Error(`State ${name} not found in state_map`);
    }
    // a rule index is 8 bits in the tables and in the tokenizer's failed-probe key,
    // where 255 stands for the any fallback
    if ((state.rules?.length ?? 0) > 255) {
      throw new Error(
        `Grammar "${grammar_label}": state "${name}" has ${state.rules!.length} rules (max 255).`,
      );
    }

    // check if this state has mode: "probe"
    if (state.mode === "probe") {
      probe_states.add(state_id);
      // if probe state has a fallback, store it
      if (state.fallback) {
        const fallback_state_id = state_map.get(state.fallback);
        if (fallback_state_id === undefined) {
          throw new Error(
            `Grammar "${grammar.name ?? "unnamed"}": probe state "${name}" fallback references unknown state "${state.fallback}"`,
          );
        }
        probe_fallbacks.set(state_id, fallback_state_id);
      }
    }

    // build per state buckets for multi char patterns
    // made on the first multi char pattern, most states have none
    let state_buckets: (PatternInfo[] | null)[] | null = null;

    state.rules!.forEach((rule, rule_idx) => {
      let next_state = 65535;
      let stack_op = 0;

      // handle state transitions and exits
      if (rule.state && rule.exit) {
        // sideways transition: exit current state and enter new state
        const sid = state_map.get(rule.state);
        if (sid === undefined) {
          throw new Error(
            `Grammar "${grammar.name ?? "unnamed"}": state "${name}" rule ${rule_idx} references unknown state "${rule.state}"`,
          );
        }
        next_state = sid;
        stack_op = 2; // use exit operation, but with a target state
      } else if (rule.state) {
        // regular push transition
        const sid = state_map.get(rule.state);
        if (sid === undefined) {
          throw new Error(
            `Grammar "${grammar.name ?? "unnamed"}": state "${name}" rule ${rule_idx} references unknown state "${rule.state}"`,
          );
        }
        next_state = sid;
        stack_op = 1;
      } else if (rule.exit) {
        // regular pop/exit
        stack_op = 2;
      }

      let token_type = 65535;
      if (rule.token) {
        const mapped_type = token_type_map.get(rule.token);
        if (mapped_type !== undefined) {
          token_type = mapped_type;
        }
      }

      // a rule seals (forces a lexeme boundary on emission) when it is
      // boundary-checked or the author opted in explicitly. structural
      // transitions (push/pop/sideways) do NOT automatically seal: most
      // grammars use single-char push rules whose emission is meant to
      // coalesce with a following body (e.g. `E` prefix + `LSE`
      // continuation, opening quote + string body). grammars that need
      // a push/pop to seal opt in with `seal: true`.
      //
      // multi-char "lexeme atom" sealing is enforced at runtime by the
      // tokenizer — it checks whether the emission came from a
      // multi-char bucket match. that means a rule like
      // `match: [...OP_4CHAR, "?"]` seals only when one of the longer
      // alternatives actually fires, not when the bare `?` matches.
      //
      // the seal flag lives in a parallel Uint8Array (seal_flags); the
      // transitions table's stack_op slot stays in {0,1,2} so the hot
      // loop can read it without masking.
      const seal = rule.seal === true || rule.boundary === true;
      if (seal) {
        has_seals = true;
        seal_flags[state_id * max_rules + rule_idx] = 1;
      }

      const t_base = ((state_id << 8) + rule_idx) * 3; // optimize multiplication
      transitions[t_base] = next_state;
      transitions[t_base + 1] = token_type;
      transitions[t_base + 2] = stack_op;

      // handle patterns with smart validation
      if (rule.match) {
        const matches = Array.isArray(rule.match) ? rule.match : [rule.match];
        for (const match of matches) {
          // handle symbol constants
          if (match === ASCII) {
            // all ASCII characters (0-127)
            for (let i = 0; i < 128; i++) {
              set_char_mapping(char_maps, state_id, i, rule_idx);
            }
          } else if (match === DIGIT) {
            // digits 0-9
            for (let i = 48; i <= 57; i++) {
              set_char_mapping(char_maps, state_id, i, rule_idx);
            }
          } else if (match === LETTER) {
            // letters a-z, A-Z
            for (let i = 65; i <= 90; i++) {
              set_char_mapping(char_maps, state_id, i, rule_idx);
            }
            for (let i = 97; i <= 122; i++) {
              set_char_mapping(char_maps, state_id, i, rule_idx);
            }
          } else if (match === LOWER) {
            // lowercase letters a-z
            for (let i = 97; i <= 122; i++) {
              set_char_mapping(char_maps, state_id, i, rule_idx);
            }
          } else if (match === UPPER) {
            // uppercase letters A-Z
            for (let i = 65; i <= 90; i++) {
              set_char_mapping(char_maps, state_id, i, rule_idx);
            }
          } else if (match === ALNUM) {
            // alphanumeric: a-z, A-Z, 0-9
            for (let i = 48; i <= 57; i++) {
              set_char_mapping(char_maps, state_id, i, rule_idx);
            }
            for (let i = 65; i <= 90; i++) {
              set_char_mapping(char_maps, state_id, i, rule_idx);
            }
            for (let i = 97; i <= 122; i++) {
              set_char_mapping(char_maps, state_id, i, rule_idx);
            }
          } else if (match === SPACE) {
            // whitespace: space, tab, newline, carriage return
            const spaces = [32, 9, 10, 13];
            for (const i of spaces) {
              set_char_mapping(char_maps, state_id, i, rule_idx);
            }
          } else if (match === WORD) {
            // word characters: a-z, A-Z, 0-9, _
            for (let i = 48; i <= 57; i++) {
              set_char_mapping(char_maps, state_id, i, rule_idx);
            }
            for (let i = 65; i <= 90; i++) {
              set_char_mapping(char_maps, state_id, i, rule_idx);
            }
            for (let i = 97; i <= 122; i++) {
              set_char_mapping(char_maps, state_id, i, rule_idx);
            }
            // underscore
            set_char_mapping(char_maps, state_id, 95, rule_idx);
          } else if (match === HEX) {
            // hex digits: 0-9, a-f, A-F
            for (let i = 48; i <= 57; i++) {
              set_char_mapping(char_maps, state_id, i, rule_idx);
            }
            for (let i = 65; i <= 70; i++) {
              set_char_mapping(char_maps, state_id, i, rule_idx);
            }
            for (let i = 97; i <= 102; i++) {
              set_char_mapping(char_maps, state_id, i, rule_idx);
            }
          } else if (match === PRINT) {
            // printable ASCII: 32-126
            for (let i = 32; i <= 126; i++) {
              set_char_mapping(char_maps, state_id, i, rule_idx);
            }
          } else if (match === PUNCT) {
            // ASCII punctuation
            const punct_ranges = [
              [33, 47], // ! " # $ % & ' ( ) * + , - . /
              [58, 64], // : ; < = > ? @
              [91, 96], // [ \ ] ^ _ `
              [123, 126], // { | } ~
            ];
            for (const [start, end] of punct_ranges) {
              for (let i = start; i <= end; i++) {
                set_char_mapping(char_maps, state_id, i, rule_idx);
              }
            }
          } else if (match === CONTROL) {
            // control characters: 0-31, 127
            for (let i = 0; i <= 31; i++) {
              set_char_mapping(char_maps, state_id, i, rule_idx);
            }
            set_char_mapping(char_maps, state_id, 127, rule_idx);
          } else if (typeof match === "string") {
            if (match.length === 1) {
              // single character
              const code = match.charCodeAt(0);
              if (code < 128) {
                set_char_mapping(char_maps, state_id, code, rule_idx);
                // track if this rule requires boundary checking
                if (rule.boundary) {
                  boundary_rules.add(state_id * 256 + rule_idx);
                }
              } else {
                // non ASCII character
                add_non_ascii(
                  non_ascii_build,
                  state_id,
                  code,
                  code,
                  rule_idx,
                  name,
                  `non-ASCII character '${match}' (code: ${code})`,
                );
                // track if this rule requires boundary checking
                if (rule.boundary) {
                  boundary_rules.add(state_id * 256 + rule_idx);
                }
              }
            } else if (match.length > 1) {
              // multi character pattern
              const first_char = match.charCodeAt(0);
              if (first_char < 128) {
                // store pattern
                let codes = codes_of.get(match);
                if (codes === undefined) {
                  codes = new Uint16Array(match.length);
                  for (let i = 0; i < match.length; i++) {
                    codes[i] = match.charCodeAt(i);
                  }
                  codes_of.set(match, codes);
                }

                const info: PatternInfo = {
                  delimited: rule.match_delimited,
                  codes,
                  length: match.length,
                  rule_idx,
                  boundary: rule.boundary,
                };

                // add to the appropriate bucket
                if (state_buckets === null) {
                  state_buckets = Array(128);
                  for (let i = 0; i < 128; i++) state_buckets[i] = null;
                }
                if (!state_buckets[first_char]) {
                  state_buckets[first_char] = [];
                }
                state_buckets[first_char]!.push(info);

                // for multi char patterns, we don't set char_map
                // they are only matched through the pattern bucket mechanism
                // the char_map should only be set for single character matches
              }
            }
          }
        }
      }

      // handle ranges
      if (rule.range) {
        const ranges = Array.isArray(rule.range[0]) ? rule.range : [rule.range];

        for (const range of ranges as Array<[string | number, string | number]>) {
          const start = typeof range[0] === "string" ? range[0].charCodeAt(0) : range[0];
          const end = typeof range[1] === "string" ? range[1].charCodeAt(0) : range[1];

          // the ascii half still expands per character because char_maps is a
          // dense table keyed by codepoint. the non-ascii half must not: it is
          // unbounded in principle and 65408 wide in practice.
          const ascii_end = end < 127 ? end : 127;
          for (let code = start; code <= ascii_end; code++) {
            set_char_mapping(char_maps, state_id, code, rule_idx);
          }
          if (end >= 128) {
            const non_ascii_start = start < 128 ? 128 : start;
            add_non_ascii(
              non_ascii_build,
              state_id,
              non_ascii_start,
              end,
              rule_idx,
              name,
              `characters in range ${non_ascii_start}..${end}`,
            );
          }
        }
      }

      // handle 'any' for matching any character (fallback)
      if (rule.any) {
        // mark all unmapped characters
        for (let c = 0; c < 128; c++) {
          if (char_maps[state_id * 128 + c] === 65535) {
            char_maps[state_id * 128 + c] = rule_idx;
          }
        }
        const idx = state_id * 3;
        fallback_transitions[idx] = next_state;
        fallback_transitions[idx + 1] = token_type;
        fallback_transitions[idx + 2] = stack_op;
        if (seal) fallback_seal_flags[state_id] = 1;
      }
    });

    // sort each bucket by descending length to enable first fit longest match.
    // the rules callback sets the table, which narrowing does not see
    const buckets = state_buckets as (PatternInfo[] | null)[] | null;
    if (buckets !== null) {
      for (let i = 0; i < 128; i++) {
        const bucket = buckets[i];
        if (bucket !== null && bucket.length > 1) sort_by_length_desc(bucket);
      }
      patterns.set(state_id, buckets);
    }
  });

  // build a compact probe mask for hot path lookup
  const probe_mask = new Uint8Array(state_names.length);
  probe_states.forEach((id) => {
    probe_mask[id] = 1;
  });

  // the tokenizer reads this dense copy per matched char, the set stays for tooling
  let boundary_flags: Uint8Array | undefined;
  if (boundary_rules.size > 0) {
    boundary_flags = new Uint8Array(state_names.length * max_rules);
    for (const key of boundary_rules) boundary_flags[key] = 1;
  }

  // folds every static condition of the tokenizer run fast path into one
  // byte per rule, so the hot loop tests a single load per match
  const run_kinds = new Uint8Array(state_names.length * max_rules);
  for (const name of state_names) {
    const state_id = state_map.get(name)!;
    // a probe emits nothing, so its self loop rules all skip their run
    const probe = probe_mask[state_id] === 1;
    const rule_count = processed_grammar.states[name].rules?.length ?? 0;
    for (let rule_idx = 0; rule_idx < rule_count; rule_idx++) {
      const key = state_id * max_rules + rule_idx;
      const t_base = key * 3;
      if (transitions[t_base] !== 65535 || transitions[t_base + 2] !== 0) continue;
      if (boundary_flags?.[key] === 1) continue;
      // a tokenless rule has nothing to seal
      if (probe || transitions[t_base + 1] === 65535) run_kinds[key] = RUN_TOKENLESS;
      else if (seal_flags[key] !== 1) run_kinds[key] = RUN_EMITTING;
    }
  }

  // order does not matter: overlapping ranges are rejected above, so at most
  // one entry can match a given codepoint whatever order the scan takes.
  const non_ascii_ranges = new Map<number, Int32Array>();
  for (const [state_id, list] of non_ascii_build) {
    non_ascii_ranges.set(state_id, Int32Array.from(list));
  }

  // dense copies for the tokenizer, which rereads them on every state change,
  // the maps stay for tooling, filling by push keeps the arrays packed
  const patterns_by_state: ((PatternInfo[] | null)[] | undefined)[] = [];
  const non_ascii_by_state: (Int32Array | undefined)[] = [];
  for (let state_id = 0; state_id < state_names.length; state_id++) {
    patterns_by_state.push(patterns.get(state_id));
    non_ascii_by_state.push(non_ascii_ranges.get(state_id));
  }

  return {
    states: state_map,
    transitions,
    char_maps,
    keywords,
    token_types,
    patterns: patterns,
    fallback_transitions,
    non_ascii_ranges,
    patterns_by_state,
    non_ascii_by_state,
    probe_states: probe_states,
    probe_mask,
    probe_fallbacks: probe_fallbacks,
    boundary_rules: boundary_rules.size > 0 ? boundary_rules : undefined,
    boundary_flags,
    run_kinds,
    has_seals,
    seal_flags: has_seals ? seal_flags : undefined,
    fallback_seal_flags: has_seals ? fallback_seal_flags : undefined,
  };
}
