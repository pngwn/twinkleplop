import { describe, expect, test } from "vitest";
import { visible_text } from "@twinkleplop/core";
import type { AnnotationPlugin, TokenizeResult } from "@twinkleplop/core";
import { tokenize as js_tokenize } from "@twinkleplop/javascript";
import { tokenize } from "./index.js";

const hl: AnnotationPlugin = {
  verbs: ["hl"],
  handle: ({ range }) => ({
    overlays: [
      { start: range.start, end: range.end, classification: "highlight", line_mode: true },
    ],
  }),
};

const skips = (result: TokenizeResult) => Array.from(result.overlays?.skip_ranges ?? []);

describe("a marker in an html comment", () => {
  test("an html comment is a comment token, not an autolink", () => {
    const input = "a <!-- note --> b\n";
    const result = tokenize()(input);
    const types: string[] = [];
    for (let i = 0; i < result.tokens.length; i += 3) {
      types.push(result.token_types[result.tokens[i]]);
    }
    expect(types).toContain("comment");
    expect(types).not.toContain("autolink");
  });

  test("a marker in a comment after text is hidden", () => {
    const input = "a <!-- [!hl] -->\nb\n";
    const result = tokenize({ annotation: { plugins: [hl] } })(input);
    expect(skips(result)).toEqual([2, 16]);
    expect(visible_text(input, result)).toBe("a\nb\n");
  });

  test("a line holding only a marker comment is dropped", () => {
    const input = "a\n<!-- [!hl] -->\nb\n";
    const result = tokenize({ annotation: { plugins: [hl] } })(input);
    expect(skips(result).length).toBeGreaterThan(0);
    expect(visible_text(input, result)).toBe("a\nb\n");
  });

  test("a marker in a comment after a heading is hidden", () => {
    const input = "# Title <!-- [!hl] -->\n";
    const result = tokenize({ annotation: { plugins: [hl] } })(input);
    expect(visible_text(input, result)).toBe("# Title\n");
  });

  test("a marker in a comment that spans lines is hidden", () => {
    const input = "a <!--\n[!hl]\n-->\nb\n";
    const result = tokenize({ annotation: { plugins: [hl] } })(input);
    expect(visible_text(input, result)).not.toContain("[!hl]");
  });

  test("a marker in a fenced code comment is hidden, as in html and svelte", () => {
    const input = "```js\nfoo(); // [!hl]\n```\n";
    const result = tokenize({ languages: { js: js_tokenize() }, annotation: { plugins: [hl] } })(
      input,
    );
    expect(visible_text(input, result)).toBe("```js\nfoo();\n```\n");
  });
});
