import { describe, expect, test } from "vitest";
import { retained_probe_memo_cells, set_probe_memo, tokenize } from "./tokenizer";
import { compile } from "./compiler";
import type { Grammar } from "./types";
import type { TokenizerIntrospector } from "./introspector";

// `[` looks ahead for `](` on its line, and a `*` inside it opens a second
// look-ahead for the next `*`. a `*` outside looks ahead for the next `*`. each
// one gives up at a line end or at the end of input
const grammar: Grammar = {
  name: "memo",
  states: {
    main: {
      rules: [
        { match: "[", state: "look" },
        { match: "*", state: "star" },
        { match: "(", token: "paren", state: "group" },
        { match: "~", token: "tilde", state: "alt", exit: true },
        { any: true, token: "text" },
      ],
    },
    alt: {
      rules: [
        { match: "[", state: "look" },
        { match: "~", token: "tilde", state: "main", exit: true },
        { any: true, token: "alt" },
      ],
    },
    group: {
      rules: [
        { match: ")", token: "paren", exit: true },
        { match: "[", state: "look" },
        { any: true, token: "inner" },
      ],
    },
    look: {
      mode: "probe",
      fallback: "literal",
      rules: [
        { match: "](", state: "link" },
        { match: "\n", state: "literal" },
        { match: "*", state: "deeper" },
        { match: "^", state: "deeper" },
      ],
    },
    deeper: {
      mode: "probe",
      fallback: "literal",
      rules: [
        { match: "*", exit: true },
        { match: "^", exit: true },
        { match: ".", exit: true },
        { match: "!", state: "deeper" },
        { match: "\n", state: "literal" },
      ],
    },
    star: {
      mode: "probe",
      fallback: "star_literal",
      rules: [
        { match: "*", state: "emphasis" },
        { match: "\n", state: "star_literal" },
      ],
    },
    emphasis: { rules: [{ match: "*", token: "emphasis", state: "emphasis_body", exit: true }] },
    emphasis_body: {
      rules: [
        { match: "*", token: "emphasis", exit: true },
        { any: true, token: "emphasis" },
      ],
    },
    star_literal: { rules: [{ match: "*", token: "star", exit: true }] },
    literal: { rules: [{ match: "[", token: "bracket", exit: true }] },
    link: {
      rules: [
        { match: "[", token: "link_open" },
        { match: ")", token: "link_close", exit: true },
        { any: true, token: "link" },
      ],
    },
  },
};
const compiled = compile(grammar);

// the characters the tokenizer reads, look-aheads included
function reads(input: string, open = false): number {
  let count = 0;
  const hook = new Proxy(
    {},
    { get: (_target, key) => (key === "before_char" ? () => count++ : () => {}) },
  );
  tokenize(input, compiled, hook as TokenizerIntrospector, open);
  return count;
}

describe("a line of unclosed openers is read in linear time", () => {
  const shapes: [string, string, string][] = [
    ["each look-ahead reaches the end of input", "a[", ""],
    ["each look-ahead reaches a line end", "a[", "\n"],
    ["each look-ahead opens a second one at every other opener", "a[*", ""],
    ["two kinds of opener take turns", "a[b*", ""],
  ];
  for (const [name, unit, end] of shapes) {
    for (const open of [false, true]) {
      test(`${name}${open ? ", open input" : ""}`, () => {
        const counts = [1, 2, 4, 8].map((times) => reads(unit.repeat(200 * times) + end, open));
        for (let i = 1; i < counts.length; i++) {
          expect(counts[i] / counts[i - 1], `reads ${counts.join(", ")}`).toBeLessThan(2.5);
        }
      });
    }
  }
});

function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function outcome(memo: boolean, input: string, open: boolean) {
  set_probe_memo(memo);
  try {
    const result = tokenize(input, compiled, null, open);
    return { tokens: Array.from(result.tokens), stable_end: result.stable_end };
  } finally {
    set_probe_memo(true);
  }
}

describe("a look-ahead that skips ahead ends as it would have", () => {
  test.each([
    ["the same look-ahead from another state", "[a~b[c[d~e[f"],
    ["the same look-ahead one level deeper", "[a(b[c[d)e[f"],
    ["a second look-ahead open at every other opener", "[*[a[*[b[!*[c](d)"],
    ["a closer after the openers", "a[b[c[d](e)"],
    ["a line end after the openers", "a[b*c[d*e\nf[g"],
    // the first look-ahead ends on a `^` that steps out to the state below and back
    // in. a group in between puts another state under the second look-ahead
    ["the stack the skip lands on", "[a^b.(c[d)e[f^g^"],
  ])("%s", (_name, input) => {
    for (const open of [false, true]) {
      for (let cut = 1; cut <= input.length; cut++) {
        const text = input.slice(0, cut);
        expect(outcome(true, text, open), JSON.stringify(text)).toEqual(outcome(false, text, open));
      }
    }
  });

  test("on random lines of openers and closers", () => {
    const random = mulberry32(203);
    const pieces = [..."[]()*!~^.\nab", "](", "**"];
    for (let i = 0; i < 5000; i++) {
      let input = "";
      const length = 1 + Math.floor(random() * 40);
      for (let j = 0; j < length; j++) input += pieces[Math.floor(random() * pieces.length)];
      for (const open of [false, true]) {
        expect(outcome(true, input, open), JSON.stringify(input)).toEqual(
          outcome(false, input, open),
        );
      }
    }
  });
});

test("a long input's memo buffer is let go when its call ends, not at the next call that probes", () => {
  const compiled = compile(grammar);
  set_probe_memo(true);
  tokenize("[*a".repeat(200000), compiled);
  expect(retained_probe_memo_cells()).toBeLessThanOrEqual((1 << 16) * 4 * 2);
});
