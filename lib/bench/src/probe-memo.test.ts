import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import type { CompiledGrammar, TokenizeResult } from "@twinkleplop/core";
import type { TokenizerIntrospector } from "@twinkleplop/core/introspector";
import { set_probe_memo, tokenize } from "../../core/src/tokenizer";

const modules = import.meta.glob<{ grammar?: CompiledGrammar }>(
  "../../../languages/*/src/index.ts",
  { eager: true },
);
const fixture_dir = join(import.meta.dirname, "../perf/corpus/fixtures");

// grammars that open look-aheads, each with text to cut pieces from
const GRAMMARS: Record<string, string> = {
  mdsvex: "markdown.md",
  markdown: "markdown.md",
  svelte: "svelte.svelte",
  yaml: "../real/ci.yaml",
  toml: "toml.toml",
  dotenv: "dotenv.env",
  shellsession: "shellsession.sh-session",
};

const REACHES_MEMO = new Set(["mdsvex", "svelte"]);

// characters and pieces that open, close or end look-aheads in these grammars
const PIECES = [
  ..."[]()*_~^<>&:;!#`'\"={}|-+./\\$% \t\n\n",
  ..."aZf0",
  "](",
  "][",
  "**",
  "__",
  "~~",
  "``",
  "```",
  "<!--",
  "-->",
  "</",
  "{#if a}",
  "{/if}",
  "${",
  "\n- ",
  "\n> ",
  "\n# ",
  "\n$ ",
  "a = ",
  "key: ",
  "<a",
  "<<",
  "</script",
  "<script>",
  "</style",
  "\n  ",
  "- ",
  "? ",
  ": ",
  "1979-05-27",
  "12345",
  "[[",
  "export ",
  "1.5",
  "  ",
];

function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generate(random: () => number, text: string): string {
  let out = "";
  const parts = 1 + Math.floor(random() * 60);
  for (let i = 0; i < parts; i++) {
    if (random() < 0.15) {
      const start = Math.floor(random() * text.length);
      out += text.slice(start, start + 1 + Math.floor(random() * 40));
    } else {
      const piece = PIECES[Math.floor(random() * PIECES.length)];
      // a run of one piece is where look-aheads overlap
      out += random() < 0.3 ? piece.repeat(2 + Math.floor(random() * 6)) : piece;
    }
  }
  return out;
}

function outcome(result: TokenizeResult) {
  return {
    tokens: Array.from(result.tokens),
    stable_end: result.stable_end,
    comment_cut: result.comment_cut,
  };
}

function tokenize_with(memo: boolean, input: string, grammar: CompiledGrammar, open: boolean) {
  set_probe_memo(memo);
  try {
    return outcome(tokenize(input, grammar, null, open));
  } finally {
    set_probe_memo(true);
  }
}

function reads_with(memo: boolean, input: string, grammar: CompiledGrammar): number {
  let count = 0;
  const hook = new Proxy(
    {},
    { get: (_target, key) => (key === "before_char" ? () => count++ : () => {}) },
  );
  set_probe_memo(memo);
  try {
    tokenize(input, grammar, hook as TokenizerIntrospector);
  } finally {
    set_probe_memo(true);
  }
  return count;
}

describe("the probe memo changes no output", () => {
  for (const [name, fixture] of Object.entries(GRAMMARS)) {
    const grammar = modules[`../../../languages/${name}/src/index.ts`]?.grammar;
    test(name, () => {
      expect(grammar).toBeDefined();
      const text = readFileSync(join(fixture_dir, fixture), "utf8");
      const random = mulberry32(203 + name.length);
      let skipped = 0;
      for (let i = 0; i < 4000; i++) {
        const input = generate(random, text);
        for (const open of [false, true]) {
          expect(tokenize_with(true, input, grammar!, open), JSON.stringify(input)).toEqual(
            tokenize_with(false, input, grammar!, open),
          );
        }
        if (i < 300 && reads_with(true, input, grammar!) < reads_with(false, input, grammar!)) {
          skipped++;
        }
      }
      // the other grammars look ahead a few characters at most, so their look-aheads rarely overlap
      if (REACHES_MEMO.has(name)) expect(skipped).toBeGreaterThan(5);
      // whole files, and every prefix of the fixture read as open input
      for (let cut = 0; cut <= text.length; cut += Math.max(1, Math.floor(text.length / 400))) {
        const prefix = text.slice(0, cut);
        expect(tokenize_with(true, prefix, grammar!, true)).toEqual(
          tokenize_with(false, prefix, grammar!, true),
        );
      }
      expect(tokenize_with(true, text, grammar!, false)).toEqual(
        tokenize_with(false, text, grammar!, false),
      );
    });
  }
});
