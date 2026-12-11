import { describe, expect, test } from "vitest";
import { tokenize } from "@twinkleplop/core";
import type { TokenizerIntrospector } from "@twinkleplop/core";
import { grammar } from "./index.js";

const pairs = (input: string) => {
  const result = tokenize(input, grammar);
  const out: [string, string][] = [];
  for (let i = 0; i < result.tokens.length; i += 3) {
    const type = result.token_types[result.tokens[i]];
    out.push([type, input.slice(result.tokens[i + 1], result.tokens[i + 2])]);
  }
  return out;
};

const types = (input: string) => pairs(input).map(([type]) => type);

// a comment is several tokens, its text is them joined
const comments = (input: string) => {
  const found: string[] = [];
  let last = "";
  for (const [type, text] of pairs(input)) {
    if (type === "comment" && last === "comment") found[found.length - 1] += text;
    else if (type === "comment") found.push(text);
    last = type;
  }
  return found;
};

// every character the tokenizer looks at, probes included
const reads = (input: string) => {
  let count = 0;
  const counter = new Proxy(
    {},
    { get: (_, key) => (key === "before_char" ? () => count++ : () => undefined) },
  ) as TokenizerIntrospector;
  tokenize(input, grammar, counter);
  return count;
};

describe("an html comment in a paragraph", () => {
  test("is text when it does not close before a blank line, and the blocks after it keep their tokens", () => {
    const input = "a <!-- b\n\n# Heading\n\n*em*\n";
    expect(comments(input)).toEqual([]);
    expect(types(input)).toContain("heading_marker");
    expect(types(input)).toContain("bold_open");
  });

  test("does not close across a blank line", () => {
    expect(comments("a <!-- x\n\nb --> c\n")).toEqual([]);
  });

  test("runs over a soft line break to its close", () => {
    expect(comments("a <!-- x\ny --> c\n")).toEqual(["<!-- x\ny -->"]);
  });

  test("is text when a line that starts another block comes before the close", () => {
    const input = "a <!-- x\n# H -->\n";
    expect(comments(input)).toEqual([]);
    expect(types(input)).toContain("heading_marker");
  });

  test("is text in a heading when it does not close on the heading line", () => {
    expect(comments("# a <!-- b\nc -->\n")).toEqual([]);
  });

  test("closes inside emphasis", () => {
    expect(comments("*a <!-- b --> c*\n")).toEqual(["<!-- b -->"]);
  });

  test("is text in emphasis when it does not close", () => {
    const input = "*a <!-- b* c\n";
    expect(comments(input)).toEqual([]);
    expect(types(input)).toContain("bold_close");
  });

  test("keeps later comments in the paragraph after an unclosed one fails", () => {
    expect(comments("a <!-- b\n\nc <!-- d --> e\n")).toEqual(["<!-- d -->"]);
  });
});

describe("an html comment that starts a line", () => {
  test("runs past blank lines to its close", () => {
    const input = "<!-- a\n\nb -->\nc *d*\n";
    expect(comments(input)).toEqual(["<!-- a\n\nb -->"]);
    expect(types(input)).toContain("bold_open");
  });

  test("runs to the end when it never closes", () => {
    expect(comments("<!-- a\n\n# H\n")).toEqual(["<!-- a\n\n# H\n"]);
  });

  test("ends a paragraph and starts its own block", () => {
    expect(comments("a <!-- b\n<!-- c\n\nd -->\n")).toEqual(["<!-- c\n\nd -->"]);
  });
});

describe("short html comments", () => {
  test.each(["<!-->", "<!--->", "<!---->"])("%s is a whole comment in a paragraph", (comment) => {
    const input = `a ${comment} *b*\n`;
    expect(comments(input)).toEqual([comment]);
    expect(types(input)).toContain("bold_open");
  });

  test.each(["<!-->", "<!--->"])("%s is a whole comment at the start of a line", (comment) => {
    const input = `${comment}\n# H\n`;
    expect(comments(input)).toEqual([comment]);
    expect(types(input)).toContain("heading_marker");
  });
});

describe("unclosed html comments read in linear time", () => {
  const n = 2000;
  test.each([
    ["in a paragraph", "a " + "<!-- ".repeat(n)],
    ["on every line of a paragraph", "a <!--\n".repeat(n)],
    ["before every hard break", "a <!--\\\n".repeat(n)],
    ["in a heading", "# " + "<!-- ".repeat(n)],
    ["in one emphasis", "*" + "<!-- ".repeat(n)],
    ["in one closed emphasis", "*" + "<!-- ".repeat(n) + "*"],
    ["in many emphasis spans", "*<!--* ".repeat(n)],
    ["in link text", "[" + "<!-- ".repeat(n) + "](u)"],
    ["in many link texts", "[<!--](u) ".repeat(n)],
    ["in a table row", "| " + "<!-- ".repeat(n)],
  ])("%s", (_, input) => {
    expect(reads(input)).toBeLessThan(input.length * 4);
  });
});
