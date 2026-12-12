import fs from "node:fs";
import path from "node:path";
import { tokenize } from "@twinkleplop/core";
import type { TokenizerIntrospector } from "@twinkleplop/core";
import { verify } from "@twinkleplop/core/compile";
import { describe, expect, it, test } from "vitest";
import { grammar, tokenize as make_language, raw_grammar } from "./index.js";

const language = make_language();

const yaml_path = path.join(import.meta.dirname, "..", "test");
const yaml_files = fs.readdirSync(yaml_path);

const input_files = yaml_files
  .filter((file) => file.endsWith(".yaml"))
  .map((file) => [file, fs.readFileSync(path.join(yaml_path, file), "utf-8")]);

const output_modules = import.meta.glob("../test/*.js", {
  eager: true,
}) as Record<string, { test: unknown }>;

const output_files = Object.entries(output_modules)
  .filter((module) => !module[0].includes("index.js"))
  .map((module) => [path.basename(module[0]), module[1].test]);

input_files.sort((a, b) => (a[0] as string).localeCompare(b[0] as string));
output_files.sort((a, b) => (a[0] as string).localeCompare(b[0] as string));

function get_tokens(input: string) {
  const result = language(input);
  const tokens = [] as Array<{
    type: string;
    start: number;
    end: number;
    match: string;
  }>;
  for (let i = 0; i < result.tokens.length / 3; i++) {
    const type = result.token_types[result.tokens[i * 3]];
    const start = result.tokens[i * 3 + 1];
    const end = result.tokens[i * 3 + 2];
    const match = input.substring(start, end);
    tokens.push({ type, start, end, match });
  }
  return tokens;
}

describe("YAML Grammar", () => {
  test("verify", () => {
    const issues = verify(raw_grammar);
    expect(issues).toEqual([]);
  });

  for (let i = 0; i < input_files.length; i++) {
    const test_name = (input_files[i][0] as string).replace(".yaml", "");
    it(`should tokenize ${test_name}`, () => {
      const tokens = get_tokens(input_files[i][1] as string);
      expect(tokens).toEqual(output_files[i][1]);
    });
  }
});

// yaml ends a line at an lf, a crlf or a lone cr
describe("a lone cr is a line break, as an lf is (#201)", () => {
  // the tokens, with each lone cr in their text read as an lf
  const read = (input: string) =>
    get_tokens(input).map((t) => [t.type, t.match.replace(/\r(?!\n)/g, "\n")]);
  const with_cr = (input: string) => input.replace(/\r?\n/g, "\r");

  it.each([
    ["a: 1 # c\nb: 2"],
    ["# c\na: 1"],
    ["- a # c\n- b # d\n"],
    ["k: | # c\n  x\nb: 1"],
    ["a: |\n  x # not a comment\n\n  y\nb: 1 # c\n"],
    ["a: >-\n    x\n    y\nb: 1"],
    ["- |\n  x\n- y"],
    ["%YAML 1.2\n---\na: 1"],
    ["[a, # c\n b]"],
  ])("%j", (input) => {
    expect(read(with_cr(input))).toEqual(read(input));
  });

  for (const [file, input] of input_files) {
    it(`reads ${file} with lone cr line ends as with lf`, () => {
      expect(read(with_cr(input as string))).toEqual(read(input as string));
    });
  }
});

// every character the tokenizer looks at, look-ahead included
const reads = (input: string) => {
  let count = 0;
  const counter = new Proxy(
    {},
    { get: (_, key) => (key === "before_char" ? () => count++ : () => undefined) },
  ) as TokenizerIntrospector;
  tokenize(input, grammar, counter);
  return count;
};

// each doubling of the input about doubles the characters read
describe("lone cr line ends read in linear time", () => {
  test.each([
    ["comments", "a: 1 # c\r"],
    ["block scalars", "a: |\r  x\r\r"],
    ["one block scalar", "  x # y\r"],
  ])("%s", (_, unit) => {
    const counts = [1, 2, 4, 8].map((times) => reads(unit.repeat(times * 100)));
    for (let i = 1; i < counts.length; i++) {
      expect(counts[i] / counts[i - 1]).toBeLessThan(2.2);
    }
  });
});
