import { describe, it, expect, test } from "vitest";
import { tokenize } from "@twinkleplop/core";
import { verify } from "@twinkleplop/core/compile";
import { grammar, raw_grammar } from "./index.js";
import fs from "node:fs";
import path from "node:path";

const json_path = path.join(import.meta.dirname, "..", "test");
const json_files = fs.readdirSync(json_path);

const input_files = json_files
  .filter((file) => file.endsWith(".json"))
  .map((file) => [file, fs.readFileSync(path.join(json_path, file), "utf-8")]);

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

describe("JSON Grammar", () => {
  test("verify", () => {
    const issues = verify(raw_grammar);
    expect(issues).toEqual([]);
  });

  for (let i = 0; i < input_files.length; i++) {
    const test_name = input_files[i][0].replace(".json", "");
    it(`should tokenize ${test_name}`, () => {
      const tokens = get_tokens(input_files[i][1]);
      expect(tokens).toEqual(output_files[i][1]);
    });
  }
});

describe("stack balance", () => {
  it("tokenizes the tail after 300 of every number form", () => {
    const unit = "0, -1, 1.5, -1.5e+3, 1E5, 2e-1, 1e, -, ";
    const input = `[${unit.repeat(300)}"after", true]`;
    const tail = get_tokens(input)
      .slice(-4)
      .map((t) => [t.type, input.slice(t.start, t.end)]);
    expect(tail).toEqual([
      ["string", '"after"'],
      ["punctuation", ","],
      ["boolean", "true"],
      ["punctuation", "]"],
    ]);
  });
});

describe("strings end at the line break", () => {
  // positions differ between the two inputs, so compare type and text
  const after_break = (input: string) => {
    const cut = input.indexOf("\n") + 1;
    return get_tokens(input)
      .filter((t) => t.start >= cut)
      .map((t) => [t.type, t.match]);
  };
  const alone = (line: string) => get_tokens(line).map((t) => [t.type, t.match]);

  it.each([['{ "a": "oops,'], ['{ "a": "oops,\r'], ['{ "a": "\\u12'], ['{ "oops: 1,']])(
    "an unclosed string on %j leaves the next line alone",
    (first) => {
      const second = '  "b": 1 }';
      expect(after_break(`${first}\n${second}`)).toEqual(alone(second));
    },
  );

  it("an escaped line break keeps the string open, as in jsonc", () => {
    const strings = (input: string) =>
      get_tokens(input)
        .filter((t) => t.type === "string" || t.type === "string_escape")
        .map((t) => t.match)
        .join("");
    expect(strings('["a\\\nb"]')).toBe('"a\\\nb"');
    expect(strings('["a\\\r\nb"]')).toBe('"a\\\r\nb"');
  });
});
