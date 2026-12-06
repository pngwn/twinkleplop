import { describe, test, expect } from "vitest";
import { tokenize } from "./tokenizer";
import { compile } from "./compiler";
import type { Grammar, GrammarState, TokenizeResult } from "./types";

function values(result: TokenizeResult, input: string) {
  const out: { type: string; value: string }[] = [];
  for (let i = 0; i < result.tokens.length; i += 3) {
    out.push({
      type: result.token_types[result.tokens[i]],
      value: input.slice(result.tokens[i + 1], result.tokens[i + 2]),
    });
  }
  return out;
}

function filler_states(count: number): Record<string, GrammarState> {
  const states: Record<string, GrammarState> = {};
  for (let i = 0; i < count; i++) states[`filler_${i}`] = { rules: [{ match: "~" }] };
  return states;
}

describe("a failed probe skips only its own rule", () => {
  test("in a grammar with more than 256 states", () => {
    // main is state 0 and wide is state 256. a probe from wide fails at pos 2, and
    // main then reads the "b" at pos 3
    const grammar: Grammar = {
      name: "wide",
      states: {
        main: {
          rules: [
            { match: "b", token: "bee" },
            { match: "x", token: "ex", state: "wide" },
            { any: true, token: "other" },
          ],
        },
        ...filler_states(255),
        wide: {
          rules: [
            { match: "ab", state: "probing" },
            { match: "a", token: "plain_a", state: "main" },
            { match: "y", token: "why" },
          ],
        },
        probing: {
          mode: "probe",
          rules: [{ match: "!", state: "found" }, { any: true }],
        },
        found: { rules: [{ any: true, token: "found" }] },
      },
    };
    const compiled = compile(grammar);
    expect(compiled.states.get("wide")).toBe(256);

    const input = "xyabq";
    expect(values(tokenize(input, compiled), input)).toEqual([
      { type: "ex", value: "x" },
      { type: "why", value: "y" },
      { type: "plain_a", value: "a" },
      { type: "bee", value: "b" },
      { type: "other", value: "q" },
    ]);
  });

  test("and no rule shares the fallback's key: more than 255 rules in a state is a compile error", () => {
    // rule 256 would write over the next state's first rule, and rule 255 shares the
    // fallback's failed-probe key
    const rules = (count: number) =>
      Array.from({ length: count }, (_, i) => ({ match: `r${i}`, token: "word" }));
    const grammar = (count: number): Grammar => ({
      name: "many",
      states: { main: { rules: rules(count) }, next: { rules: [{ match: "x", token: "ex" }] } },
    });
    expect(() => compile(grammar(255))).not.toThrow();
    expect(() => compile(grammar(256))).toThrow(/state "main" has 256 rules \(max 255\)/);
    expect(() => compile(grammar(257))).toThrow(/max 255/);
  });

  test("and the runs before and after a failed probe read the same", () => {
    // each "@" opens a probe that fails at the end, the letter and space runs
    // around them are self loops
    const grammar: Grammar = {
      name: "runs",
      states: {
        main: {
          rules: [
            { match: "@", state: "probing" },
            { range: [97, 122], token: "word" },
            { match: " ", token: "space" },
          ],
        },
        probing: { mode: "probe", rules: [{ match: "!", state: "found" }, { any: true }] },
        found: { rules: [{ any: true, token: "found", state: "main" }] },
      },
    };
    const compiled = compile(grammar);
    const input = "@ab  cd@ ef  gh";
    expect(values(tokenize(input, compiled), input)).toEqual([
      { type: "word", value: "ab" },
      { type: "space", value: "  " },
      { type: "word", value: "cd" },
      { type: "space", value: " " },
      { type: "word", value: "ef" },
      { type: "space", value: "  " },
      { type: "word", value: "gh" },
    ]);
  });

  test("when two probes fail at the same position", () => {
    // at each "a" the "ab" probe fails at the end, then the "a" probe does too.
    // neither may reopen, so every "b" after them reads as a plain "b"
    const grammar: Grammar = {
      name: "twice",
      states: {
        main: {
          rules: [
            { match: "ab", state: "probing" },
            { match: "a", state: "probing" },
            { match: "b", token: "bee" },
            { any: true, token: "other" },
          ],
        },
        probing: { mode: "probe", rules: [{ match: "!", state: "found" }, { any: true }] },
        found: { rules: [{ any: true, token: "found", state: "main" }] },
      },
    };
    const compiled = compile(grammar);
    for (const input of ["abq", "zabq ab"]) {
      const tokens = values(tokenize(input, compiled), input);
      expect(tokens.filter((t) => t.value === "b")).toEqual(
        [...input].filter((c) => c === "b").map(() => ({ type: "bee", value: "b" })),
      );
      expect(tokens.some((t) => t.type === "found")).toBe(false);
    }
  });

  test("in an input longer than 65536 chars", () => {
    // the probe from pos 0 runs into "#" and fails at the end of the input. the
    // same rule at pos 65536 sees "!" first and opens
    const grammar: Grammar = {
      name: "long",
      states: {
        main: {
          rules: [
            { match: "a", state: "probing" },
            { match: ".", token: "dot" },
            { match: "#", token: "hash" },
            { match: "!", token: "bang" },
          ],
        },
        probing: {
          mode: "probe",
          rules: [{ match: "!", state: "found" }, { match: "#", state: "dead" }, { any: true }],
        },
        dead: { mode: "probe", rules: [{ any: true }] },
        found: {
          rules: [
            { match: "a", token: "special_a" },
            { match: "!", token: "bang", state: "main" },
          ],
        },
      },
    };
    const compiled = compile(grammar);

    for (const at of [32768, 65536, 131072]) {
      const input = "a#" + ".".repeat(at - 2) + "a!";
      const tokens = values(tokenize(input, compiled), input);
      expect(tokens.slice(-2)).toEqual([
        { type: "special_a", value: "a" },
        { type: "bang", value: "!" },
      ]);
    }
  });
});
