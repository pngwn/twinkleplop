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

  describe("multi-line strings that end with extra quotes", () => {
    const cases: [string, string][] = [
      ["basic, one extra quote", '"""x""""'],
      ["basic, two extra quotes", '"""x"""""'],
      ["literal, one extra quote", "'''x''''"],
      ["literal, two extra quotes", "'''x'''''"],
    ];

    for (const [name, str] of cases) {
      it(`${name}: closes at the last three quotes in value position`, () => {
        const tokens = get_tokens(`a = ${str}\nb = 1`);
        const strings = tokens.filter((t) => t.type === "string");
        expect(strings.map((t) => t.match).join("")).toBe(str);
        expect(strings.at(-1)!.end).toBe(4 + str.length);
        expect(tokens.at(-3)).toMatchObject({ type: "property", match: "b" });
        expect(tokens.at(-1)).toMatchObject({ type: "number", match: "1" });
      });

      it(`${name}: closes at the last three quotes in key position`, () => {
        const tokens = get_tokens(`${str} = 1\nb = 2`);
        const eq = tokens.findIndex((t) => t.type === "operator");
        expect(tokens.slice(0, eq).every((t) => t.type === "property")).toBe(true);
        expect(
          tokens
            .slice(0, eq)
            .map((t) => t.match)
            .join(""),
        ).toBe(str);
        expect(tokens.at(-3)).toMatchObject({ type: "property", match: "b" });
        expect(tokens.at(-1)).toMatchObject({ type: "number", match: "2" });
      });
    }
  });
});
