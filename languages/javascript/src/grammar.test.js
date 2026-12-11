import { describe, it, expect } from "vitest";
import { tokenize } from "@twinkleplop/core";
import { verify } from "@twinkleplop/core/compile";

import { grammar, raw_grammar } from "./index.js";
import fs from "node:fs";
import path from "node:path";

const test_dir = path.join(import.meta.dirname, "..", "test");
const files = fs.readdirSync(test_dir);

const input_files = files
  .filter((file) => file.endsWith(".txt"))
  .map((file) => [file, fs.readFileSync(path.join(test_dir, file), "utf-8")]);

const output_modules = import.meta.glob("../test/*.js", {
  eager: true,
});

const output_files = Object.entries(output_modules)
  .filter((module) => !module[0].includes("index.js"))
  .map((module) => [path.basename(module[0]), module[1].default]);
// Sort both arrays to ensure they match
input_files.sort((a, b) => a[0].localeCompare(b[0]));
output_files
  .sort((a, b) => a[0].localeCompare(b[0]))
  .filter((file) => !file[0].includes(".output.js"));

function get_tokens(input) {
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

describe("JavaScript Grammar", () => {
  test("verify", () => {
    const issues = verify(raw_grammar);
    expect(issues).toEqual([]);
  });

  for (let i = 0; i < input_files.length; i++) {
    const test_name = input_files[i][0].replace(".txt", "");
    it(`should tokenize ${test_name}`, () => {
      const tokens = get_tokens(input_files[i][1]);
      expect(tokens).toEqual(output_files[i][1]);
    });
  }
});

// the chars the tokenizer reads, a char read again after a probe counts again
function reads(input) {
  let count = 0;
  const introspector = new Proxy(
    {},
    {
      get: (_, name) =>
        name === "before_char"
          ? () => {
              count++;
            }
          : () => {},
    },
  );
  tokenize(input, grammar, introspector);
  return count;
}

describe("declarations read linearly", () => {
  it.each([
    ["a long function name", (n) => `function ${"a".repeat(n)}() {}`],
    ["function heads with no paren", (n) => "function a ".repeat(n)],
    [
      "function declarations",
      (n) => "function f(a, b = {}) { return a / b; }\n/x/.test(s);\n".repeat(n),
    ],
    ["class heads", (n) => "class a extends b.c ".repeat(n)],
    ["async heads", (n) => "async a ".repeat(n)],
  ])("%s", (_, input) => {
    const [r1, r2] = [400, 800].map((n) => reads(input(n)));
    expect(r2 / r1).toBeLessThan(2.2);
  });
});

describe("stack balance", () => {
  it("tokenizes the tail after 300 of every number form", () => {
    const unit =
      "x = [1, 1.5, 1e5, 1.5e-3, 1_000, 0x1F, 0b101, 0o17, 10n, 1e];\n" +
      "f(1, 1.5, 1e5, 1.5e-3, 1_000, 0x1F, 0b101, 0o17, 10n, 1e);\n" +
      "`${1.5e-3}`;\n";
    const input = `${unit.repeat(300)}const s = "after"; if (x) {}`;
    const tail = get_tokens(input)
      .slice(-7)
      .map((t) => [t.type, input.slice(t.start, t.end)]);
    expect(tail).toEqual([
      ["string", '"after"'],
      ["punctuation", ";"],
      ["keyword", "if"],
      ["punctuation", "("],
      ["identifier", "x"],
      ["punctuation", ")"],
      ["punctuation", "{}"],
    ]);
  });

  it("tokenizes the tail after 300 grouped call arguments", () => {
    const unit = "f((a) / 2, 1 / 3);\n`${g((b) / 2)}`;\n";
    const input = `${unit.repeat(300)}x = /re/;`;
    const tail = get_tokens(input)
      .slice(-4)
      .map((t) => [t.type, input.slice(t.start, t.end)]);
    expect(tail).toEqual([
      ["identifier", "x"],
      ["operator", "="],
      ["regex", "/re/"],
      ["punctuation", ";"],
    ]);
  });
  it("tokenizes the tail after 300 blocks, objects and function bodies", () => {
    const unit =
      "if (a) { x = { b: {} } / 2; }\n" +
      "x = function () { if (b) {} } / 2;\n" +
      "f({ c: 1 }, () => { d(); });\n" +
      "x = `${() => { if (a) { e(); } }}`;\n" +
      "try {} catch {} finally {}\n";
    const input = `${unit.repeat(300)}{}\n/re/.test(y);`;
    const tail = get_tokens(input)
      .slice(-7)
      .map((t) => [t.type, input.slice(t.start, t.end)]);
    expect(tail).toEqual([
      ["punctuation", "{}"],
      ["regex", "/re/"],
      ["punctuation", "."],
      ["function", "test"],
      ["punctuation", "("],
      ["identifier", "y"],
      ["punctuation", ");"],
    ]);
  });
  it("tokenizes the tail after 300 control-statement heads", () => {
    const unit =
      "if (f(a, (b), g(c))) /re/.test(d);\n" +
      "while ((m = re.exec(s)) !== null) n++;\n" +
      "for (let i = 0; i < n; i++) { if (a[i]) b(); }\n" +
      "if (x = /abc\n) y;\n" +
      "if (`${a ? (b) : c}` === d) e;\n";
    const input = `${unit.repeat(300)}if (x) /re/.test(y);`;
    const tail = get_tokens(input)
      .slice(-10)
      .map((t) => [t.type, input.slice(t.start, t.end)]);
    expect(tail).toEqual([
      ["keyword", "if"],
      ["punctuation", "("],
      ["identifier", "x"],
      ["punctuation", ")"],
      ["regex", "/re/"],
      ["punctuation", "."],
      ["function", "test"],
      ["punctuation", "("],
      ["identifier", "y"],
      ["punctuation", ");"],
    ]);
  });
});
