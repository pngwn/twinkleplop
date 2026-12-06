import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { tokenize as raw_tokenize } from "@twinkleplop/core";
import { compile } from "@twinkleplop/core/compile";
import type { CompiledGrammar, TokenizerIntrospector } from "@twinkleplop/core";

interface LanguageModule {
  grammar?: CompiledGrammar;
}

const modules = import.meta.glob<LanguageModule>("../../../languages/*/src/index.ts", {
  eager: true,
});
const corpus_dir = join(import.meta.dirname, "../perf/corpus");
const manifest: { entries: { family: string; lang: string; file: string }[] } = JSON.parse(
  readFileSync(join(corpus_dir, "manifest.json"), "utf8"),
);

// the state stack grows as deep as a grammar pushes, so a grammar that pushes
// a state it never pops only costs memory. the depth left at the end of the
// input is the one place a leak shows
function depth_at_end(input: string, grammar: CompiledGrammar): number {
  let depth = -1;
  const watcher = new Proxy(
    {},
    {
      get: (_, key) =>
        key === "complete"
          ? ({ final_stack_ptr }: { final_stack_ptr: number }) => {
              depth = final_stack_ptr;
            }
          : () => undefined,
    },
  ) as TokenizerIntrospector;
  raw_tokenize(input, grammar, watcher);
  return depth;
}

// a file that ends inside a string or a block ends deeper than it started,
// but a leak grows with every copy of the file
function leaks(input: string, grammar: CompiledGrammar): boolean {
  const once = Math.max(depth_at_end(input, grammar), depth_at_end(`${input}\n${input}`, grammar));
  const many = depth_at_end(Array.from({ length: 8 }, () => input).join("\n"), grammar);
  return many > once;
}

// a top-level line that ends what a whole file's last statement still waits
// for, where a language reads past a construct's end: scss looks past an
// `@if` block's `}` for `@else` until the next statement, and a sass block or
// comment goes on over deeper lines until a line that is not deeper
const NEXT_LINE: Readonly<Record<string, string>> = {
  sass: "\n@debug 1\n",
  scss: "\na {}\n",
};

const languages = Object.keys(modules)
  .sort()
  .map((path) => ({
    name: path.split("/").at(-3)!,
    grammar: modules[path].grammar,
    test_dir: join(import.meta.dirname, "../../../languages", path.split("/").at(-3)!, "test"),
  }))
  .filter((entry) => entry.grammar !== undefined);

describe("every grammar pops each state it pushes", () => {
  for (const { name, grammar, test_dir } of languages) {
    const corpus = manifest.entries.filter(
      (entry) => entry.lang === name && ["micro", "fixtures", "real"].includes(entry.family),
    );

    test(`${name}: whole files end at depth 0`, () => {
      for (const { family, file } of corpus.filter((entry) => entry.family !== "fixtures")) {
        const source = readFileSync(join(corpus_dir, family, file), "utf8");
        const whole = source + (NEXT_LINE[name] ?? "");
        expect(depth_at_end(whole, grammar!), `${family}/${file}`).toBe(0);
      }
    });

    test(`${name}: no file leaves more states with each copy`, () => {
      const sources = corpus.map((entry) => join(corpus_dir, entry.family, entry.file));
      let fixtures: string[] = [];
      try {
        fixtures = readdirSync(test_dir, { withFileTypes: true })
          .filter((entry) => entry.isFile() && !entry.name.endsWith(".js"))
          .map((entry) => join(test_dir, entry.name));
      } catch {
        // a language without a test directory has only its corpus files
      }
      for (const path of [...sources, ...fixtures]) {
        expect(leaks(readFileSync(path, "utf8"), grammar!), path).toBe(false);
      }
    });
  }
});

test("a whole scss file ending in an @if block ends at depth 0 once a next line comes", () => {
  const scss = languages.find((entry) => entry.name === "scss")!.grammar!;
  expect(depth_at_end("@if $a {}\n", scss)).toBe(1);
  expect(depth_at_end("@if $a {}\n" + NEXT_LINE.scss, scss)).toBe(0);
  expect(depth_at_end("a {\n" + NEXT_LINE.scss, scss)).toBe(1);
});

test("a whole sass file ending in a comment ends at depth 0 once a top-level line comes", () => {
  const sass = languages.find((entry) => entry.name === "sass")!.grammar!;
  expect(depth_at_end("/* x\n  y\n", sass)).toBe(1);
  expect(depth_at_end("/* x\n  y\n" + NEXT_LINE.sass, sass)).toBe(0);
  expect(depth_at_end(".a\n  b: f(\n" + NEXT_LINE.sass, sass)).toBeGreaterThan(0);
});

test("a grammar that never pops what it pushes is caught", () => {
  const leaky = compile({
    name: "leaky",
    states: {
      root: { rules: [{ match: ["("], token: "punctuation", state: "group" }] },
      group: { rules: [{ match: ["("], token: "punctuation", state: "group" }] },
    },
  });
  expect(leaks("(a)\n", leaky)).toBe(true);
  const balanced = compile({
    name: "balanced",
    states: {
      root: { rules: [{ match: ["("], token: "punctuation", state: "group" }] },
      group: { rules: [{ match: [")"], token: "punctuation", exit: true }] },
    },
  });
  expect(leaks("(a)\n", balanced)).toBe(false);
  expect(depth_at_end("(a)\n", balanced)).toBe(0);
});
