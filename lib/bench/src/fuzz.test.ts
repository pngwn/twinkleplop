// seeded property tests. FUZZ_RUNS and FUZZ_SEED widen a local run, CI keeps
// the defaults.

import { describe, expect, test } from "vitest";
import fc from "fast-check";
import type { LanguageFn } from "@twinkleplop/core";
import * as bash from "@twinkleplop/bash";
import * as css from "@twinkleplop/css";
import * as go from "@twinkleplop/go";
import * as javascript from "@twinkleplop/javascript";
import * as json from "@twinkleplop/json";
import * as python from "@twinkleplop/python";
import * as svelte from "@twinkleplop/svelte";
import * as toml from "@twinkleplop/toml";
import * as tsx from "@twinkleplop/tsx";
import * as typescript from "@twinkleplop/typescript";

const RUNS = Number(process.env.FUZZ_RUNS ?? 40);
const SEED = Number(process.env.FUZZ_SEED ?? 190);
const params = { numRuns: RUNS, seed: SEED };

const PACKAGES: Readonly<Record<string, { tokenize: () => LanguageFn }>> = {
  bash,
  css,
  go,
  javascript,
  json,
  python,
  svelte,
  toml,
  tsx,
  typescript,
};
const run = new Map<string, LanguageFn>();
for (const [name, pkg] of Object.entries(PACKAGES)) run.set(name, pkg.tokenize());

interface Token {
  type: string;
  start: number;
  end: number;
}

function tokens(name: string, input: string): Token[] {
  const result = run.get(name)!(input);
  const out: Token[] = [];
  for (let i = 0; i < result.tokens.length; i += 3) {
    out.push({
      type: result.token_types[result.tokens[i]],
      start: result.tokens[i + 1],
      end: result.tokens[i + 2],
    });
  }
  return out;
}

// any char outside the basic plane, two utf-16 units. fc.string never cuts
// one apart, so the halves are built here
const astral = fc.integer({ min: 0x10000, max: 0x10ffff }).map((cp) => String.fromCodePoint(cp));
const high = fc.integer({ min: 0xd800, max: 0xdbff }).map((unit) => String.fromCharCode(unit));
// what may follow a lone high half: anything but a low half
const not_low = fc.constantFrom("a", "x", " ", "1", "é", "\ud83d", "😀");

// an escape lead (a backslash unless named) and the text around it, in each
// kind of quote that takes escapes
const ESCAPES: readonly [string, string, string, string?][] = [
  ["bash", "echo $'", "'"],
  ["bash", "echo $'", "'", "\\c"],
  ["javascript", "a = '", "'"],
  ["javascript", 'a = "', '"'],
  ["javascript", "a = `", "`"],
  ["typescript", "a = '", "'"],
  ["tsx", 'a = "', '"'],
  ["svelte", "<script>\na = '", "'\n</script>"],
  ["json", '{ "a": "', '" }'],
  ["json", '{ "', '": 1 }'],
  ["css", "a { content: '", "' }"],
  ["css", 'a { content: "', '" }'],
  ["python", "a = '", "'"],
  ["python", 'a = f"', '"'],
  ["python", "a = '''", "'''"],
  ["python", 'a = b"', '"'],
  ["go", 'a := "', '"'],
  ["go", "a := '", "'"],
  ["toml", 'a = "', '"'],
  ["toml", '"', '" = 1'],
  ["toml", 'a = """', '"""'],
];

const ESCAPE_CASES = ESCAPES.map(
  ([name, before, after, lead = "\\"]) => [name, lead, before, after] as const,
);

describe("an escape takes a whole astral char", () => {
  test.each(ESCAPE_CASES)(
    "%s: no token edge between the halves after %j in %j",
    (name, lead, before, after) => {
      fc.assert(
        fc.property(astral, (char) => {
          const input = `${before}${lead}${char}${after}`;
          const low = before.length + lead.length + 1;
          for (const token of tokens(name, input)) {
            expect(token.start === low || token.end === low).toBe(false);
          }
          // and the escape is one token, the backslash and both halves
          const escape = tokens(name, input).find((token) => token.start === before.length);
          expect(escape?.type).toBe("string_escape");
          expect(escape?.end).toBe(before.length + lead.length + 2);
        }),
        params,
      );
    },
  );

  test.each(ESCAPE_CASES)(
    "%s: a lone high half after %j in %j is taken alone",
    (name, lead, before, after) => {
      fc.assert(
        fc.property(high, not_low, (half, next) => {
          const input = `${before}${lead}${half}${next}${after}`;
          const escape = tokens(name, input).find((token) => token.start === before.length);
          expect(escape?.type).toBe("string_escape");
          expect(escape?.end).toBe(before.length + lead.length + 1);
        }),
        params,
      );
    },
  );
});
