// a keyword rule is whole-word only on its right: the char before it is the
// grammar's to rule out. so no state that reads a name char may leave the
// rest of the name to a state with keyword rules, or `elapsed_min` reads a
// keyword `in`. checked over the three grammars, which share their states.

import { describe, expect, it } from "vitest";
import type { Grammar, GrammarRule } from "@twinkleplop/core";
import { raw_grammar as javascript } from "@twinkleplop/javascript";
import { raw_grammar as typescript } from "@twinkleplop/typescript";
import { raw_grammar as tsx } from "./index.js";

const NAME_CHARS = ["a", "z", "A", "Z", "_", "$", "é", "ϰ"];

function covers(rule: GrammarRule, char: string): boolean {
  if (rule.any) return true;
  if (rule.match !== undefined) {
    const words = Array.isArray(rule.match) ? rule.match : [rule.match];
    if (words.includes(char)) return true;
  }
  if (rule.range !== undefined) {
    const pairs = (Array.isArray(rule.range[0]) ? rule.range : [rule.range]) as [
      string | number,
      string | number,
    ][];
    const code = char.charCodeAt(0);
    for (const [lo, hi] of pairs) {
      const a = typeof lo === "string" ? lo.charCodeAt(0) : lo;
      const b = typeof hi === "string" ? hi.charCodeAt(0) : hi;
      if (code >= a && code <= b) return true;
    }
  }
  return false;
}

const has_keywords = (grammar: Grammar, state: string) =>
  (grammar.states[state]?.rules ?? []).some((rule) => rule.boundary);

// the state the char after `char` is read in, once `state` has read `char`.
// a rule without a token that moves on reads nothing, so the state it moves
// to reads the char
function after_name_char(grammar: Grammar, state: string, char: string, depth = 0): string | null {
  if (depth > 8) return null;
  const rules = grammar.states[state]?.rules ?? [];
  const rule = rules.find((r) => !r.boundary && covers(r, char));
  if (rule === undefined) return null;
  if (rule.token === undefined && rule.state !== undefined && (rule.any || rule.exit)) {
    return after_name_char(grammar, rule.state, char, depth + 1);
  }
  if (rule.token === undefined && rule.any) return null;
  if (rule.state !== undefined) return rule.state;
  return rule.exit ? null : state;
}

describe("keyword rules start only where a name does", () => {
  it.each([
    ["javascript", javascript],
    ["typescript", typescript],
    ["tsx", tsx],
  ] as [string, Grammar][])(
    "in %s no name char hands the rest of a name to keywords",
    (_, grammar) => {
      const leaks: string[] = [];
      for (const state of Object.keys(grammar.states)) {
        for (const char of NAME_CHARS) {
          const next = after_name_char(grammar, state, char);
          if (next !== null && has_keywords(grammar, next))
            leaks.push(`${state} ${char} -> ${next}`);
        }
      }
      expect(leaks).toEqual([]);
    },
  );
});
