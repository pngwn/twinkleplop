import { describe, it, expect, test } from "vitest";
import { tokenize } from "@twinkleplop/core";
import { verify } from "@twinkleplop/core/compile";
import { grammar, raw_grammar } from "./index.js";
import fs from "node:fs";
import path from "node:path";

const test_dir = path.join(import.meta.dirname, "..", "test");
const files = fs.readdirSync(test_dir);

const input_files = files
  .filter((file) => file.endsWith(".sql"))
  .map((file) => [file, fs.readFileSync(path.join(test_dir, file), "utf-8")]);

const output_modules = import.meta.glob("../test/*.output.js", {
  eager: true,
}) as Record<string, { test: string }>;

const output_files = Object.entries(output_modules).map((module) => [
  path.basename(module[0]),
  module[1].test,
]);

input_files.sort((a, b) => a[0].localeCompare(b[0]));
output_files.sort((a, b) => a[0].localeCompare(b[0]));

function get_tokens(input: string) {
  const result = tokenize(input, grammar);
  const tokens = [];
  for (let i = 0; i < result.tokens.length / 3; i++) {
    const type = result.token_types[result.tokens[i * 3]];
    const start = result.tokens[i * 3 + 1];
    const end = result.tokens[i * 3 + 2];
    tokens.push({ type, start, end });
  }
  return tokens;
}

describe("SQL Grammar", () => {
  test("verify", () => {
    const issues = verify(raw_grammar);
    expect(issues).toEqual([]);
  });

  for (let i = 0; i < input_files.length; i++) {
    const test_name = input_files[i][0].replace(".sql", "");
    it(`should tokenize ${test_name}`, () => {
      const tokens = get_tokens(input_files[i][1]);
      expect(tokens).toEqual(output_files[i][1]);
    });
  }
});

describe("stack balance", () => {
  // raw sql tags keywords as identifiers, so the tail asserts a line comment
  it("tokenizes the tail after 300 of every number form", () => {
    const unit = "1, 1.5, 1e5, 1.5e-3, 1_000, 0x1F, 0b101, 0o17, 1e, ";
    const input = `SELECT ${unit.repeat(300)}'after' -- note\n2.5`;
    const tail = get_tokens(input)
      .slice(-3)
      .map((t) => [t.type, input.slice(t.start, t.end)]);
    expect(tail).toEqual([
      ["string", "'after'"],
      ["comment", "-- note\n"],
      ["number", "2.5"],
    ]);
  });

  it("tokenizes the tail after 300 of every parameter and variable form", () => {
    const unit = "SELECT @a, @@b, $1, :name, ?1, ? FROM t;\n";
    const input = `${unit.repeat(300)}SELECT 'after' -- note\n2.5`;
    const tail = get_tokens(input)
      .slice(-3)
      .map((t) => [t.type, input.slice(t.start, t.end)]);
    expect(tail).toEqual([
      ["string", "'after'"],
      ["comment", "-- note\n"],
      ["number", "2.5"],
    ]);
  });
});

describe("an escape takes a whole astral char", () => {
  it.each([["SELECT '\\😀'"], ["SELECT E'\\😀'"]])(
    "an escaped astral char in %j is one escape, not split between its halves",
    (input) => {
      const escapes = get_tokens(input).filter((t) => t.type === "string_escape");
      expect(escapes.map((t) => input.slice(t.start, t.end))).toEqual(["\\😀"]);
    },
  );

  it("a lone high half after a backslash is still taken alone", () => {
    const input = "SELECT '\\\ud83dx'";
    const escapes = get_tokens(input).filter((t) => t.type === "string_escape");
    expect(escapes.map((t) => input.slice(t.start, t.end))).toEqual(["\\\ud83d"]);
  });
});
