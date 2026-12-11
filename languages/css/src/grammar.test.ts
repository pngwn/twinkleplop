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

describe("an escape takes a whole astral char", () => {
  it.each([["a { content: '\\😀'; }"], ['a { content: "\\😀"; }']])(
    "an escaped astral char in %j is one escape, not split between its halves",
    (input) => {
      const escapes = get_tokens(input).filter((t) => t.type === "string_escape");
      expect(escapes.map((t) => t.match)).toEqual(["\\😀"]);
    },
  );
});

describe("an escape in a selector name is a string_escape inside the name", () => {
  const pairs = (input: string) => get_tokens(input).map((t) => [t.type, t.match]);
  const braces = [
    ["punctuation", "{"],
    ["punctuation", "}"],
  ];

  it.each([
    [
      ".a\\😀 { }",
      [
        ["selector_class", ".a"],
        ["string_escape", "\\😀"],
      ],
    ],
    [
      ".a\\x { }",
      [
        ["selector_class", ".a"],
        ["string_escape", "\\x"],
      ],
    ],
    [
      ".sm\\:p-4 { }",
      [
        ["selector_class", ".sm"],
        ["string_escape", "\\:"],
        ["selector_class", "p-4"],
      ],
    ],
    [
      ".\\31 23 { }",
      [
        ["selector_class", "."],
        ["string_escape", "\\31 "],
        ["selector_class", "23"],
      ],
    ],
    [
      "#a\\:b { }",
      [
        ["selector_id", "#a"],
        ["string_escape", "\\:"],
        ["selector_id", "b"],
      ],
    ],
    [
      "a\\:b { }",
      [
        ["selector", "a"],
        ["string_escape", "\\:"],
        ["selector", "b"],
      ],
    ],
  ])("%j", (input, name) => {
    expect(pairs(input)).toEqual([...name, ...braces]);
  });

  it.each([
    [
      "a { .b\\:c { } }",
      [
        ["selector_class", ".b"],
        ["string_escape", "\\:"],
        ["selector_class", "c"],
      ],
    ],
    [
      "a { b\\:c { } }",
      [
        ["selector", "b"],
        ["string_escape", "\\:"],
        ["selector", "c"],
      ],
    ],
  ])("nested: %j", (input, name) => {
    expect(pairs(input)).toEqual([
      ["selector", "a"],
      ["punctuation", "{"],
      ...name,
      ...braces,
      ["punctuation", "}"],
    ]);
  });
});

describe("a selector name takes non-ASCII chars and a leading escape", () => {
  const pairs = (input: string) => get_tokens(input).map((t) => [t.type, t.match]);
  const braces = [
    ["punctuation", "{"],
    ["punctuation", "}"],
  ];

  it.each([
    [".café { }", [["selector_class", ".café"]]],
    ["#über { }", [["selector_id", "#über"]]],
    ["café { }", [["selector", "café"]]],
    ["été { }", [["selector", "été"]]],
    [".a😀b { }", [["selector_class", ".a😀b"]]],
    [
      "\\31 23 { }",
      [
        ["string_escape", "\\31 "],
        ["selector", "23"],
      ],
    ],
    [
      "\\@b { }",
      [
        ["string_escape", "\\@"],
        ["selector", "b"],
      ],
    ],
  ])("%j", (input, name) => {
    expect(pairs(input)).toEqual([...name, ...braces]);
  });

  it.each([
    [
      "a { \\@b { } }",
      [
        ["string_escape", "\\@"],
        ["selector", "b"],
      ],
    ],
    ["a { .café { } }", [["selector_class", ".café"]]],
    ["a { été { } }", [["selector", "été"]]],
  ])("nested: %j", (input, name) => {
    expect(pairs(input)).toEqual([
      ["selector", "a"],
      ["punctuation", "{"],
      ...name,
      ...braces,
      ["punctuation", "}"],
    ]);
  });

  it("a property that starts with an escape or a non-ASCII char is read as a property", () => {
    expect(pairs("a { \\@b: 1; été: 2; }")).toEqual([
      ["selector", "a"],
      ["punctuation", "{"],
      ["string_escape", "\\@"],
      ["property", "b"],
      ["punctuation", ":"],
      ["number", "1"],
      ["punctuation", ";"],
      ["property", "été"],
      ["punctuation", ":"],
      ["number", "2"],
      ["punctuation", ";"],
      ["punctuation", "}"],
    ]);
  });

  it("an escaped `;` ends what the look-ahead decided, as a `;` does for the next word", () => {
    expect(pairs("a { b\\;c d { } }")).toEqual([
      ["selector", "a"],
      ["punctuation", "{"],
      ["property", "b"],
      ["string_escape", "\\;"],
      ["property", "c"],
      ["selector", "d"],
      ...braces,
      ["punctuation", "}"],
    ]);
  });
});

describe("a leading escape reads in linear time", () => {
  // each character read by the tokenizer, through a stand-in for the input
  const reads = (input: string) => {
    let count = 0;
    const counted = new Proxy(Object(input), {
      get(target, key) {
        if (key === "length") return input.length;
        if (key === "charCodeAt" || key === "codePointAt" || key === "charAt") {
          return (i: number) => {
            count++;
            return input[key](i);
          };
        }
        if (key === "startsWith") {
          return (search: string, from?: number) => {
            count += search.length;
            return input.startsWith(search, from);
          };
        }
        if (key === "substring" || key === "slice") return input[key].bind(input);
        if (typeof key === "string" && /^\d+$/.test(key)) {
          count++;
          return input[Number(key)];
        }
        const value = Reflect.get(target, key);
        if (typeof value === "function") throw new Error(`uncounted read through ${String(key)}`);
        return value;
      },
    });
    tokenize(counted as unknown as string, grammar);
    return count;
  };

  it.each([
    ["names", "\\31 a ", "{ }"],
    ["names to the end", "\\@b ", ""],
  ])("grows linearly on %s", (_, unit, after) => {
    const run = (n: number) => reads(unit.repeat(n) + after);
    expect(run(1024) / run(64)).toBeLessThan(16.5);
  });
});
