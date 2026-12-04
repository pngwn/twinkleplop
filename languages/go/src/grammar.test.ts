import fs from "node:fs";
import path from "node:path";
import { tokenize } from "@twinkleplop/core";
import { verify } from "@twinkleplop/core/compile";
import { describe, expect, it, test } from "vitest";
import { grammar, raw_grammar } from "./index.js";

const test_dir = path.join(import.meta.dirname, "..", "test");
const files = fs.readdirSync(test_dir);

const input_files = files
  .filter((file) => file.endsWith(".go"))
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

describe("Go Grammar", () => {
  test("verify", () => {
    const issues = verify(raw_grammar);
    expect(issues).toEqual([]);
  });

  for (let i = 0; i < input_files.length; i++) {
    const test_name = input_files[i][0].replace(".go", "");
    it(`should tokenize ${test_name}`, () => {
      const tokens = get_tokens(input_files[i][1]);
      expect(tokens).toEqual(output_files[i][1]);
    });
  }
});

describe("stack balance", () => {
  it("tokenizes the tail after 300 of every number form", () => {
    const unit =
      "x := []float64{1, 1.5, 1e5, 1.5e-3, .5, 1_000, 0x1F, 0x1.8p3, 0x1p-2, " +
      "0b101, 0o17, 017, 1i, 1.5i, 1e5i, 0x1p2i, 1e, 0x1p}\n";
    const input = `${unit.repeat(300)}s := "after"\nif x {}`;
    const tail = get_tokens(input)
      .slice(-6)
      .map((t) => [t.type, input.slice(t.start, t.end)]);
    expect(tail).toEqual([
      ["identifier", "s"],
      ["operator", ":="],
      ["string", '"after"'],
      ["keyword", "if"],
      ["identifier", "x"],
      ["punctuation", "{}"],
    ]);
  });
});

describe("strings end at the line break", () => {
  // positions differ between the two inputs, so compare type and text
  const after_break = (input: string) => {
    const cut = input.indexOf("\n") + 1;
    return get_tokens(input)
      .filter((t) => t.start >= cut)
      .map((t) => [t.type, input.slice(t.start, t.end)]);
  };
  const alone = (line: string) => get_tokens(line).map((t) => [t.type, line.slice(t.start, t.end)]);

  // go has no line continuation, a backslash before the break ends there too
  it.each([['a := "oops'], ["a := 'x"], ['a := "x\\'], ['a := "oops\r']])(
    "an unclosed string on %j leaves the next line alone",
    (first) => {
      const second = "b := 1";
      expect(after_break(`${first}\n${second}`)).toEqual(alone(second));
    },
  );

  // the spec bans only a newline (U+000A) in these literals, so a raw cr is text
  it.each([['a := "x\ry"'], ["a := 'x\ry'"], ['a := "x\\\ry"']])(
    "a raw cr in %j is part of the string",
    (input) => {
      const strings = get_tokens(input).filter(
        (t) => t.type === "string" || t.type === "string_escape",
      );
      expect(strings.map((t) => input.slice(t.start, t.end)).join("")).toBe(input.slice(5));
    },
  );

  it("an unclosed string in a crlf file takes the cr and ends at the lf", () => {
    const input = 'a := "oops\r\nb := 1';
    const strings = get_tokens(input).filter((t) => t.type === "string");
    expect(strings.map((t) => input.slice(t.start, t.end))).toEqual(['"oops\r']);
  });

  it("raw strings still cross lines", () => {
    const input = "a := `x\ny`";
    const raw = get_tokens(input).filter((t) => t.type === "string");
    expect(raw.map((t) => input.slice(t.start, t.end)).join("")).toBe("`x\ny`");
  });
});
