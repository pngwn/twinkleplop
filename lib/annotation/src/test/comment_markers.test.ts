// a marker hidden inside a line takes the whitespace around it with it, so
// the text on either side keeps one gap instead of a marker-wide run of spaces.

import { describe, expect, test } from "vitest";
import { compile, create_language, to_html, visible_text } from "@twinkleplop/core";
import type { Grammar } from "@twinkleplop/core";
import { language as javascript, tokenize as js_tokenize } from "@twinkleplop/javascript";
import { add } from "../diff";
import { hl } from "../hl";
import { shiki_notation } from "../shiki";

function text_of(html: string): string {
  return html
    .replace(/<[^>]*>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");
}

const js = javascript({ annotation: { plugins: [add, hl, shiki_notation()] } });

function shown(input: string): string {
  return text_of(js(input));
}

describe("a marker inside a // comment", () => {
  test.each([
    ["a(); // keep [!add] this", "a(); // keep this"],
    ["a(); // keep [!code ++] this", "a(); // keep this"],
    ["a(); // keep [!code ++]", "a(); // keep"],
    ["a(); // [!code ++]", "a();"],
    ["a(); // [!add] keep this", "a(); // keep this"],
    ["a(); // keep [!add] [!hl] this", "a(); // keep this"],
    ["a(); // keep [!add] this [!hl] too", "a(); // keep this too"],
    ["a(); // keep\t[!add]\tthis", "a(); // keep\tthis"],
    ["a(); // keep   [!add]   this", "a(); // keep   this"],
    ["a(); // keep [!add]this", "a(); // keep this"],
    ["a(); // keep[!add] this", "a(); // keep this"],
    ["a(); // keep[!add]this", "a(); // keep this"],
    ["a(); //[!add] keep", "a(); // keep"],
  ])("%j shows %j", (input, expected) => {
    expect(shown(input)).toBe(expected);
  });

  test("the line still gets its class", () => {
    expect(js("a(); // keep [!add] this")).toContain('<span class="l diff-add">');
  });

  test("CRLF lines collapse the same way", () => {
    expect(shown("a(); // keep [!add] this\r\nb();\r\n")).toBe("a(); // keep this\nb();\n");
  });

  test("a marker on a later line leaves earlier lines alone", () => {
    expect(shown("x  =  1; // a  b\ny(); // keep [!add] this\n")).toBe(
      "x  =  1; // a  b\ny(); // keep this\n",
    );
  });
});

describe("a marker inside a block comment", () => {
  test.each([
    ["a(); /* keep [!add] this */", "a(); /* keep this */"],
    ["f(a /* [!add] */, 2)", "f(a , 2)"],
    ["f(a,/*[!add]*/2)", "f(a, 2)"],
    ["f(a /* [!add] */ , 2)", "f(a , 2)"],
    ["/* [!add] */ f()", "f()"],
    ["  /* [!add] */ f()", "  f()"],
    ["\t/* [!add] */\tf()", "\tf()"],
  ])("%j shows %j", (input, expected) => {
    expect(shown(input)).toBe(expected);
  });
});

// one toy grammar holds the other comment openers so each is checked on its own
const grammar = compile<Grammar>({
  name: "toy-comments",
  states: {
    root: {
      rules: [
        { match: "#", token: "comment", state: "line_comment" },
        { match: "--", token: "comment", state: "line_comment" },
        { match: "<!--", token: "comment", state: "markup_comment" },
        { match: " ", token: "punctuation" },
        { match: "\n", token: "punctuation" },
        {
          range: [
            ["a", "z"],
            ["A", "Z"],
            ["0", "9"],
          ],
          token: "identifier",
        },
        { any: true, token: "punctuation" },
      ],
    },
    line_comment: {
      rules: [
        { match: "\n", token: "comment", exit: true },
        { any: true, token: "comment" },
      ],
    },
    markup_comment: {
      rules: [
        { match: "-->", token: "comment", exit: true },
        { any: true, token: "comment" },
      ],
    },
  },
});

const toy = create_language(grammar)({ annotation: { plugins: [add, hl] } });

describe("other comment kinds", () => {
  test.each([
    ["x = 1  # keep [!add] this", "x = 1  # keep this"],
    ["x = 1  # keep [!add]", "x = 1  # keep"],
    ["select 1 -- keep [!add] this", "select 1 -- keep this"],
    ["<p>a</p> <!-- keep [!add] this -->", "<p>a</p> <!-- keep this -->"],
    ["<p>a</p> <!-- [!add] --> <b>", "<p>a</p> <b>"],
    ["<!-- [!add] --> <b>", "<b>"],
  ])("%j shows %j", (input, expected) => {
    const result = toy(input);
    expect(text_of(to_html(input, result))).toBe(expected);
    expect(visible_text(input, result)).toBe(expected);
  });
});

describe("hidden ranges from the overlays option", () => {
  test("a hide range inside a line still renders as spaces of equal width", () => {
    const input = "a(); b(); // keep [!add] this";
    const html = js(input, { overlays: [{ start: 5, end: 9, hide: true }] });
    expect(text_of(html)).toBe("a(); " + "    " + " // keep this");
  });

  test("a hide range over a marker keeps its full width", () => {
    const input = "a(); // keep [!add] this";
    const html = js(input, { overlays: [{ start: 8, end: 20, hide: true }] });
    expect(text_of(html)).toBe("a(); // " + " ".repeat(12) + "this");
  });
});

describe("other render paths", () => {
  const input = "a();\nb(); // keep [!add] this\nc();\n";

  test("a class from the overlays option keeps the collapse", () => {
    const html = js(input, { overlays: [{ line: 1, class: "mark" }] });
    expect(text_of(html)).toBe("a();\nb(); // keep this\nc();\n");
  });

  test("a range of lines keeps the collapse", () => {
    const html = js(input, { range: { from: 5, to: 30 } });
    expect(text_of(html)).toBe("b(); // keep this");
  });

  test("visible text matches the render", () => {
    const result = js_tokenize({ annotation: { plugins: [add] } })(input);
    expect(visible_text(input, result)).toBe("a();\nb(); // keep this\nc();\n");
    expect(visible_text(input, result, { whitespace: "all" })).toBe(
      "a();\nb(); // keep this\nc();\n",
    );
  });
});
