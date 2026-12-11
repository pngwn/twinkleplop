import { describe, expect, it } from "vitest";
import { tokenize } from "@twinkleplop/core";
import { grammar } from "./index.js";

const pairs = (input: string) => {
  const result = tokenize(input, grammar);
  const out: [string, string][] = [];
  for (let i = 0; i < result.tokens.length / 3; i++) {
    const type = result.token_types[result.tokens[i * 3]];
    out.push([type, input.slice(result.tokens[i * 3 + 1], result.tokens[i * 3 + 2])]);
  }
  return out;
};

const block = (...inner: [string, string][]) => [
  ["selector", "a"],
  ["punctuation", "{"],
  ...inner,
  ["punctuation", "{"],
  ["punctuation", "}"],
  ["punctuation", "}"],
];

describe("a nested selector with a pseudo-class opens its block", () => {
  it.each<[string, [string, string][]]>([
    [
      "a { .bc:hover { } }",
      [
        ["selector_class", ".bc"],
        ["selector_pseudo", ":hover"],
      ],
    ],
    [
      "a { #x:hover { } }",
      [
        ["selector_id", "#x"],
        ["selector_pseudo", ":hover"],
      ],
    ],
    [
      "a { div .bc:hover { } }",
      [
        ["selector", "div"],
        ["selector_class", ".bc"],
        ["selector_pseudo", ":hover"],
      ],
    ],
    [
      "a { div :hover { } }",
      [
        ["selector", "div"],
        ["selector_pseudo", ":hover"],
      ],
    ],
    ["a { :hover { } }", [["selector_pseudo", ":hover"]]],
    [
      "a { .b:not(.c) { } }",
      [
        ["selector_class", ".b"],
        ["selector_pseudo", ":not"],
        ["punctuation", "("],
        ["identifier", ".c"],
        ["punctuation", ")"],
      ],
    ],
    [
      "a { .b:hover, .c:focus { } }",
      [
        ["selector_class", ".b"],
        ["selector_pseudo", ":hover"],
        ["selector_class", ".c"],
        ["selector_pseudo", ":focus"],
      ],
    ],
  ])("%j", (input, inner) => {
    expect(pairs(input)).toEqual(block(...inner));
  });

  it("a declaration after the nested rule is still a declaration", () => {
    expect(pairs("a { .b:hover { color: blue; } color: red; }")).toEqual([
      ["selector", "a"],
      ["punctuation", "{"],
      ["selector_class", ".b"],
      ["selector_pseudo", ":hover"],
      ["punctuation", "{"],
      ["property", "color"],
      ["punctuation", ":"],
      ["identifier", "blue"],
      ["punctuation", ";"],
      ["punctuation", "}"],
      ["property", "color"],
      ["punctuation", ":"],
      ["identifier", "red"],
      ["punctuation", ";"],
      ["punctuation", "}"],
    ]);
  });

  it("a colon after a space before a semicolon is still a value", () => {
    expect(pairs("a { color : red; }")).toEqual([
      ["selector", "a"],
      ["punctuation", "{"],
      ["property", "color"],
      ["punctuation", ":"],
      ["identifier", "red"],
      ["punctuation", ";"],
      ["punctuation", "}"],
    ]);
  });
});
