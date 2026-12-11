import { describe, it, expect, test } from "vitest";
import { tokenize } from "@twinkleplop/core";
import { verify } from "@twinkleplop/core/compile";
import { grammar, raw_grammar } from "./index.js";
import fs from "node:fs";
import path from "node:path";

const cpp_path = path.join(import.meta.dirname, "..", "test");
const cpp_files = fs.readdirSync(cpp_path);

const input_files = cpp_files
  .filter((file) => file.endsWith(".cpp"))
  .map((file) => [file, fs.readFileSync(path.join(cpp_path, file), "utf-8")]);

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

describe("CPP Grammar", () => {
  test("verify", () => {
    const issues = verify(raw_grammar);
    expect(issues).toEqual([]);
  });

  for (let i = 0; i < input_files.length; i++) {
    const test_name = input_files[i][0].replace(".cpp", "");
    it(`should tokenize ${test_name}`, () => {
      const tokens = get_tokens(input_files[i][1]);
      expect(tokens).toEqual(output_files[i][1]);
    });
  }
});

describe("an escape takes a whole astral char", () => {
  it.each([['"\\😀"'], ["'\\😀'"], ['u8"\\😀"']])(
    "an escaped astral char in %j is one escape, not split between its halves",
    (input) => {
      const escapes = get_tokens(input).filter((t) => t.type === "string_escape");
      expect(escapes.map((t) => t.match)).toEqual(["\\😀"]);
    },
  );

  it("a lone high half after a backslash is still taken alone", () => {
    const escapes = get_tokens('"\\\ud83dx"').filter((t) => t.type === "string_escape");
    expect(escapes.map((t) => t.match)).toEqual(["\\\ud83d"]);
  });
});
