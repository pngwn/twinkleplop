import { describe, expect, it } from "vitest";
import { tokenize } from "@twinkleplop/core";
import type { TokenizerIntrospector } from "@twinkleplop/core/introspector";
import { grammar } from "./index.js";

// the characters the tokenizer reads, look-aheads included
function reads(input: string, open = false): number {
  let count = 0;
  const hook = new Proxy(
    {},
    { get: (_target, key) => (key === "before_char" ? () => count++ : () => {}) },
  );
  tokenize(input, grammar, hook as TokenizerIntrospector, open);
  return count;
}

describe("a long line of unclosed openers is read in linear time", () => {
  // each opener starts a look-ahead for its closer that runs to the end of the line
  for (const unit of ["Za[", "f'*", "_a}", "=[(["]) {
    for (const open of [false, true]) {
      it(`${JSON.stringify(unit)} repeated${open ? ", open input" : ""}`, () => {
        const counts = [1, 2, 4, 8].map((times) => reads(unit.repeat(250 * times), open));
        for (let i = 1; i < counts.length; i++) {
          expect(counts[i] / counts[i - 1], `reads ${counts.join(", ")}`).toBeLessThan(2.5);
        }
      });
    }
  }
});
