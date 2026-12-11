import { describe, it, expect, test } from "vitest";
import { tokenize } from "@twinkleplop/core";
import { verify } from "@twinkleplop/core/compile";
import { grammar, raw_grammar } from "./index.js";
import fs from "node:fs";
import path from "node:path";

const toml_path = path.join(import.meta.dirname, "..", "test");
const toml_files = fs.readdirSync(toml_path);

const input_files = toml_files
  .filter((file) => file.endsWith(".toml"))
  .map((file) => [file, fs.readFileSync(path.join(toml_path, file), "utf-8")]);

const output_modules = import.meta.glob("../test/*.js", {
  eager: true,
}) as Record<string, { test: string }>;

const output_files = Object.entries(output_modules)
  .filter((module) => !module[0].includes("index.js"))
  .map((module) => [path.basename(module[0]), module[1].test]);

input_files.sort((a, b) => a[0].localeCompare(b[0]));
output_files
  .sort((a, b) => a[0].localeCompare(b[0]))
  .filter((file) => !file[0].includes(".output.js"));

function get_tokens(input: string) {
  const result = tokenize(input, grammar);
  const tokens = [];
  for (let i = 0; i < result.tokens.length / 3; i++) {
    const type = result.token_types[result.tokens[i * 3]];
    const start = result.tokens[i * 3 + 1];
    const end = result.tokens[i * 3 + 2];
    const match = input.substring(start, end);
    tokens.push({ type, start, end, match });
  }
  return tokens;
}

describe("TOML Grammar", () => {
  test("verify", () => {
    const issues = verify(raw_grammar);
    expect(issues).toEqual([]);
  });

  for (let i = 0; i < input_files.length; i++) {
    const test_name = input_files[i][0].replace(".toml", "");
    it(`should tokenize ${test_name}`, () => {
      const tokens = get_tokens(input_files[i][1]);
      expect(tokens).toEqual(output_files[i][1]);
    });
  }
});

describe("a value word ends at a dash", () => {
  const pairs = (input: string) => get_tokens(input).map((t) => [t.type, t.match]);

  it.each([
    ["a = true-x", "true"],
    ["a = false-x", "false"],
    ["a = nan-x", "nan"],
    ["a = [inf-x]", "inf"],
    ["a = -inf-x", "inf"],
  ])("%j does not read %j as a value", (input, word) => {
    expect(pairs(input)).not.toContainEqual(expect.arrayContaining([word]));
  });

  it("still reads a value before a comma or a space", () => {
    expect(pairs("a = [true, -inf, nan ]").filter(([type]) => type !== "punctuation")).toEqual([
      ["property", "a"],
      ["operator", "="],
      ["boolean", "true"],
      ["operator", "-"],
      ["keyword", "inf"],
      ["keyword", "nan"],
    ]);
  });
});
