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

// a comment may be several tokens, its text is them joined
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

// every character the tokenizer looks at, look-ahead included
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
  test("is text when it never closes, and the blocks after it keep their tokens", () => {
    const input = "a <!-- b\n\n# H\n\n*c*\n";
    expect(comments(input)).toEqual([]);
    expect(types(input)).toContain("heading_marker");
    expect(types(input)).toContain("bold_open");
  });

  test.each(["a <!-- x\n\nb --> c\n", "a <!-- x\n  \nb --> c\n", "a <!-- x\r\n\r\nb --> c\r\n"])(
    "does not close across a blank line in %j",
    (input) => {
      expect(comments(input)).toEqual([]);
    },
  );

  test("runs over a soft line break to its close", () => {
    expect(comments("a <!-- x\ny --> c\n")).toEqual(["<!-- x\ny -->"]);
  });

  test("runs over a quoted line to its close", () => {
    expect(comments("> a <!-- b\n> c --> d\n")).toEqual(["<!-- b\n> c -->"]);
  });

  test.each([
    ["a heading", "a <!-- x\n# H -->\n", "heading_marker"],
    ["a list item", "a <!-- x\n- b -->\n", "list_marker"],
  ])("is text when %s line comes before the close", (_, input, kept) => {
    expect(comments(input)).toEqual([]);
    expect(types(input)).toContain(kept);
  });

  test("is text and lets the paragraph end where a comment starts a line", () => {
    expect(comments("a <!-- b\n<!-- c\n\nd -->\n")).toEqual(["<!-- c\n\nd -->"]);
  });

  test("closes at the first close when it holds another opener", () => {
    expect(comments("a <!-- b <!-- c --> d\n")).toEqual(["<!-- b <!-- c -->"]);
  });

  test("keeps later comments after one that never closes", () => {
    expect(comments("a <!-- b\n\nc <!-- d --> e\n")).toEqual(["<!-- d -->"]);
  });
});

describe("an html comment in a heading", () => {
  test("is text when it does not close on the heading line", () => {
    const input = "# a <!-- b\nc -->\n";
    expect(comments(input)).toEqual([]);
    const heading = pairs(input).filter(([type]) => type === "heading");
    expect(heading.map(([, text]) => text).join("")).toBe("a <!-- b");
  });

  test("closes on the heading line", () => {
    expect(comments("# a <!-- b --> c\n")).toEqual(["<!-- b -->"]);
  });
});

describe("an html comment in emphasis or link text", () => {
  test("closes inside emphasis and hides the delimiters in it", () => {
    const input = "*a <!-- x * y --> b*\n";
    expect(comments(input)).toEqual(["<!-- x * y -->"]);
    expect(types(input).filter((type) => type.startsWith("bold_"))).toEqual([
      "bold_open",
      "bold_close",
    ]);
  });

  test("is text in emphasis when it never closes", () => {
    const input = "*a <!-- b* c\n";
    expect(comments(input)).toEqual([]);
    expect(types(input)).toContain("bold_close");
  });

  test("closes inside link text", () => {
    const input = "[a <!-- b --> c](u)\n";
    expect(comments(input)).toEqual(["<!-- b -->"]);
    expect(types(input)).toContain("url");
  });

  test("is text in link text when it never closes", () => {
    const input = "[a <!-- b](u)\n";
    expect(comments(input)).toEqual([]);
    expect(types(input)).toContain("url");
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

  test("keeps a svelte-ignore comment before an element", () => {
    const input = "<!-- svelte-ignore a11y_missing_attribute -->\n<img src={x}>\n";
    expect(comments(input)).toEqual(["<!-- svelte-ignore a11y_missing_attribute -->"]);
    expect(types(input)).toContain("tag_name");
  });
});

describe("short html comments", () => {
  test.each(["<!-->", "<!--->", "<!---->"])("%s is a whole comment in a paragraph", (comment) => {
    const input = `a ${comment} *b*\n`;
    expect(comments(input)).toEqual([comment]);
    expect(types(input)).toContain("bold_open");
  });

  test.each(["<!-->", "<!--->"])("%s is a whole comment in emphasis", (comment) => {
    const input = `*a ${comment} b*\n`;
    expect(comments(input)).toEqual([comment]);
    expect(types(input)).toContain("bold_close");
  });

  test.each(["<!-->", "<!--->"])("%s is a whole comment at the start of a line", (comment) => {
    const input = `${comment}\n# H\n`;
    expect(comments(input)).toEqual([comment]);
    expect(types(input)).toContain("heading_marker");
  });
});

// doubling the input must about double the characters read, a rescan per opener would quadruple it
describe("html comments read in linear time", () => {
  const growth = (unit: string, head = "", tail = "") => {
    const at = (n: number) => reads(head + unit.repeat(n) + tail);
    return at(4000) / at(2000);
  };
  test.each([
    ["unclosed in a paragraph", "<!-- a "],
    ["unclosed on every line", "a <!--\n"],
    ["unclosed before every blank line", "a <!-- b\n\n"],
    ["unclosed before every hard break", "a <!--\\\n"],
    ["unclosed after a star", "*<!-- a "],
    ["unclosed after an underscore", "_<!-- a "],
    ["unclosed after a bracket", "[<!-- "],
    ["unclosed after a star on every line", "*a <!-- b\n"],
    ["unclosed in emphasis", "*<!--* "],
    ["unclosed in underscores", "_<!--_ "],
    ["unclosed in link text", "[<!--](u) "],
    ["unclosed in a quote", "> a <!-- b\n"],
    ["unclosed in a list", "- a <!-- b\n"],
    ["unclosed in a heading", "# a <!-- b\n"],
    ["unclosed in a table row", "| a <!-- b |\n"],
    ["unclosed after a closed one", "<!-- a --> <!-- "],
    ["closed in a paragraph", "a <!-- b --> "],
    ["closed in emphasis", "*a <!-- b --> c* "],
    ["short ones", "<!--> <!---> "],
    ["unclosed at line starts", "<!-- a\n\n"],
  ])("%s", (_, unit) => {
    expect(growth(unit)).toBeLessThan(2.2);
  });

  test.each([
    ["in one heading", "<!-- ", "# "],
    ["in one emphasis", "<!-- ", "*", "*"],
    ["in one link text", "<!-- ", "[", "](u)"],
    ["in one quote", "a <!-- b\n> ", "> "],
  ])("unclosed %s", (_, unit, head, tail) => {
    expect(growth(unit, head, tail)).toBeLessThan(2.2);
  });
});
