import { describe, expect, test } from "vitest";
import { tokenize } from "./tokenizer";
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
        { match: "~", state: "alt", exit: true },
        { any: true, token: "text" },
      ],
    },
    alt: {
      rules: [
        { match: "[", state: "look" },
        { match: "~", state: "main", exit: true },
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
      ],
    },
    deeper: {
      mode: "probe",
      fallback: "literal",
      rules: [
        { match: "*", exit: true },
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
