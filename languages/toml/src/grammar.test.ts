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

describe("an escape takes a whole astral char", () => {
  it.each([['a = "\\😀"'], ['"\\😀" = 1'], ['a = """\\😀"""']])(
    "an escaped astral char in %j is one escape, not split between its halves",
    (input) => {
      const escapes = get_tokens(input).filter((t) => t.type === "string_escape");
      expect(escapes.map((t) => t.match)).toEqual(["\\😀"]);
    },
  );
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
  const string_text = (input: string) =>
    get_tokens(input)
      .filter((t) => t.type === "string" || t.type === "string_escape")
      .map((t) => t.match)
      .join("");

  // single-line toml strings have no line continuation
  it.each([
    ['a = "oops'],
    ["a = 'oops"],
    ['"oops = 1'],
    ["'oops = 1"],
    ['a = "x\\'],
    ['a = "oops\r'],
  ])("an unclosed string on %j leaves the next line alone", (first) => {
    const second = "b = 1";
    expect(after_break(`${first}\n${second}`)).toEqual(alone(second));
  });

  it.each([["a = 'x"], ['a = "x'], ["'k"], ['"k']])(
    "the cr of a crlf after %j stays out of the string",
    (first) => {
      const input = `${first}\r\nz = 1`;
      const quoted = get_tokens(input).filter((t) => t.type === "string" || t.type === "property");
      expect(quoted.map((t) => t.match).filter((text) => text.includes("\r"))).toEqual([]);
    },
  );

  it("multi-line strings still cross lines", () => {
    expect(string_text('a = """x\ny"""')).toBe('"""x\ny"""');
    expect(string_text("a = '''x\ny'''")).toBe("'''x\ny'''");
    expect(string_text('a = """x\\\ny"""')).toBe('"""x\\\ny"""');
  });

  it.each([['a = "x\\😀"'], ['"k\\😀" = 1']])(
    "an escape before an astral char in %j does not split it",
    (input) => {
      for (const token of get_tokens(input)) {
        for (const at of [token.start, token.end]) {
          const code = input.charCodeAt(at);
          expect(code >= 0xdc00 && code <= 0xdfff, `token edge at ${at}`).toBe(false);
        }
      }
    },
  );
});

// toml 1.0 allows no line break in a table header or between the braces of an
// inline table (outside a value), so an unclosed one ends at the break
describe("table headers and inline tables end at the line break", () => {
  const read = (input: string, from: number) =>
    get_tokens(input)
      .filter((t) => t.start >= from)
      .map((t) => [t.type, t.match]);

  it.each([
    ['["oops]'],
    ["[oops"],
    ["[a.b"],
    ['[["oops]]'],
    ["[[oops"],
    ["[[a]"],
    ['a = { b = "oops }'],
    ["a = { b = 1"],
    ["a = { b ="],
    ["a = { b"],
    ["a = { b = { c = 1"],
  ])("the lines after %j read as they do alone", (first) => {
    const rest = 'b = 1\nc = "x"\n[t]\nd = 2\n[[u]]\ne = { f = 1 }';
    for (const end of ["\n", "\r\n"]) {
      const input = `${first}${end}${rest}`;
      expect(read(input, input.length - rest.length)).toEqual(read(rest, 0));
    }
  });

  it("an array in an inline table still crosses lines", () => {
    const input = "a = { b = [\n1,\n2], c = 3 }\nd = 4";
    expect(read(input, 0)).toEqual([
      ["property", "a"],
      ["operator", "="],
      ["punctuation", "{"],
      ["property", "b"],
      ["operator", "="],
      ["punctuation", "["],
      ["number", "1"],
      ["punctuation", ","],
      ["number", "2"],
      ["punctuation", "],"],
      ["property", "c"],
      ["operator", "="],
      ["number", "3"],
      ["punctuation", "}"],
      ["property", "d"],
      ["operator", "="],
      ["number", "4"],
    ]);
  });
});
