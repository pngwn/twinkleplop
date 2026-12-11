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
  test("is an autolink, not a comment", () => {
    const input = "a <!-- b --> c\n";
    expect(comments(input)).toEqual([]);
    expect(types(input)).toContain("autolink_open");
  });

  test("lets emphasis around it close", () => {
    const input = "*a <!-- b --> c*\n";
    expect(comments(input)).toEqual([]);
    expect(types(input)).toContain("italic_close");
  });

  test("lets link text around it close", () => {
    const input = "[a <!-- b -->](u)\n";
    expect(comments(input)).toEqual([]);
    expect(types(input)).toContain("link_text_close");
  });

  test("in a block quote ends with its line", () => {
    const input = "> a <!-- b\n> c --> d\n";
    expect(comments(input)).toEqual([]);
    expect(types(input).filter((type) => type === "blockquote_marker")).toHaveLength(2);
  });

  test("does not run to the end when it never closes", () => {
    const input = "a <!-- b\n\n# H\n";
    expect(comments(input)).toEqual([]);
    expect(types(input)).toContain("heading_marker");
  });

  test.each(["<!-->", "<!--->"])("%s is not a comment", (comment) => {
    expect(comments(`a ${comment} b\n`)).toEqual([]);
  });
});

describe("an html comment that starts a line", () => {
  test("runs past blank lines to its close", () => {
    const input = "<!-- a\n\nb -->\nc *d*\n";
    expect(comments(input)).toEqual(["<!-- a\n\nb -->"]);
    expect(types(input)).toContain("italic_open");
  });

  test("runs to the end when it never closes", () => {
    expect(comments("<!-- a\n\n# H\n")).toEqual(["<!-- a\n\n# H\n"]);
  });

  test("may be indented up to three spaces", () => {
    expect(comments("   <!-- a -->\n")).toEqual(["<!-- a -->"]);
  });

  test("is code when indented four spaces", () => {
    expect(comments("    <!-- a -->\n")).toEqual([]);
  });

  test("starts after a block quote marker", () => {
    expect(comments("> <!-- a -->\n")).toEqual(["<!-- a -->"]);
  });

  test("starts after a list marker", () => {
    expect(comments("- <!-- a -->\n")).toEqual(["<!-- a -->"]);
  });

  test("keeps the rest of its line out of the paragraph", () => {
    const input = "<!-- a --> *b*\nc *d*\n";
    expect(comments(input)).toEqual(["<!-- a -->"]);
    expect(types(input).filter((type) => type === "italic_open")).toHaveLength(1);
  });

  test("ends a paragraph and starts its own block", () => {
    expect(comments("a <!-- b\n<!-- c\n\nd -->\n")).toEqual(["<!-- c\n\nd -->"]);
  });
});

describe("short html comments", () => {
  test.each(["<!-->", "<!--->", "<!---->"])(
    "%s is a whole comment at the start of a line",
    (comment) => {
      const input = `${comment}\n# H\n`;
      expect(comments(input)).toEqual([comment]);
      expect(types(input)).toContain("heading_marker");
    },
  );
});

describe("html comments read in linear time", () => {
  const n = 2000;
  test.each([
    ["unclosed in a paragraph", "a " + "<!-- ".repeat(n)],
    ["in emphasis", "*<!-- a ".repeat(n)],
    ["on every line of a paragraph", "a <!--\n".repeat(n)],
    ["before every hard break", "a <!--\\\n".repeat(n)],
    ["in a heading", "# " + "<!-- ".repeat(n)],
    ["in link text", "[" + "<!-- ".repeat(n) + "](u)"],
    ["in a table row", "| " + "<!-- ".repeat(n)],
    ["as many blocks", "<!-- a -->\n".repeat(n)],
    ["as many unclosed blocks", "<!-- a\n".repeat(n)],
    ["as many list items", "- <!-- a -->\n".repeat(n)],
    ["as many short blocks", "<!--->\n".repeat(n)],
  ])("%s", (_, input) => {
    expect(reads(input)).toBeLessThan(input.length * 4);
  });
});
