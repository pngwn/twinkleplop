import { describe, it, expect, test } from "vitest";
import { tokenize } from "@twinkleplop/core";
import { verify } from "@twinkleplop/core/compile";
import { grammar, raw_grammar } from "./index.js";
import fs from "node:fs";
import path from "node:path";

const css_path = path.join(import.meta.dirname, "..", "test");
const css_files = fs.readdirSync(css_path);

const input_files = css_files
  .filter((file) => file.endsWith(".css"))
  .map((file) => [file, fs.readFileSync(path.join(css_path, file), "utf-8")]);

const output_modules = import.meta.glob("../test/*.js", {
  eager: true,
}) as Record<string, { test: string }>;

const output_files = Object.entries(output_modules)
  .filter((module) => !module[0].includes("index.js"))
  .map((module) => [path.basename(module[0]), module[1].test]);
// Sort both arrays to ensure they match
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

describe("CSS Grammar", () => {
  test("verify", () => {
    const issues = verify(raw_grammar);
    expect(issues).toEqual([]);
  });

  for (let i = 0; i < input_files.length; i++) {
    const test_name = input_files[i][0].replace(".css", "");
    it(`should tokenize ${test_name}`, () => {
      const tokens = get_tokens(input_files[i][1]);
      expect(tokens).toEqual(output_files[i][1]);
    });
  }
});

describe("strings end at the line break", () => {
  const crosses_break = (input: string) => {
    const nl = input.indexOf("\n");
    return get_tokens(input).filter((t) => t.start < nl && t.end > nl);
  };
  const string_text = (input: string) =>
    get_tokens(input)
      .filter((t) => t.type === "string" || t.type === "string_escape")
      .map((t) => t.match)
      .join("");

  it.each([
    ["a { content: 'oops; }"],
    ['a { content: "oops; }'],
    ['@import "oops;'],
    ["a { content: 'oops; }\r"],
    ["a { content: 'oops; }\f"],
  ])("an unclosed string on %j stops at the line end", (first) => {
    const input = `${first}\nb { color: red; }`;
    expect(crosses_break(input)).toEqual([]);
    const after = get_tokens(input).filter((t) => t.start > input.indexOf("\n"));
    expect(after.filter((t) => t.type === "string")).toEqual([]);
  });

  it("an escaped line break keeps the string open", () => {
    expect(string_text("a { content: 'x\\\ny'; }")).toBe("'x\\\ny'");
    expect(string_text("a { content: 'x\\\r\ny'; }")).toBe("'x\\\r\ny'");
  });

  it("a hex escape takes one trailing line break with it", () => {
    expect(string_text("a { content: '\\41\ny'; }")).toBe("'\\41\ny'");
    expect(string_text("a { content: '\\41\r\ny'; }")).toBe("'\\41\r\ny'");
  });
});
