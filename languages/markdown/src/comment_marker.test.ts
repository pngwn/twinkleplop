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
  test("a line holding only a marker comment is dropped", () => {
    const input = "a\n<!-- [!hl] -->\nb\n";
    const result = tokenize({ annotation: { plugins: [hl] } })(input);
    expect(skips(result).length).toBeGreaterThan(0);
    expect(visible_text(input, result)).toBe("a\nb\n");
  });

  test("a marker in a comment after a list marker is hidden", () => {
    const input = "- <!-- [!hl] -->\n- b\n";
    const result = tokenize({ annotation: { plugins: [hl] } })(input);
    expect(visible_text(input, result)).not.toContain("[!hl]");
  });

  test("a marker in a comment block that spans lines is hidden", () => {
    const input = "a\n<!--\n[!hl]\n-->\nb\n";
    const result = tokenize({ annotation: { plugins: [hl] } })(input);
    expect(visible_text(input, result)).not.toContain("[!hl]");
  });

  test("a marker in a comment after text on its line is not found", () => {
    const input = "a <!-- [!hl] -->\nb\n";
    const result = tokenize({ annotation: { plugins: [hl] } })(input);
    expect(skips(result)).toEqual([]);
  });

  test("a marker in a fenced code comment is hidden, as in html and svelte", () => {
    const input = "```js\nfoo(); // [!hl]\n```\n";
    const result = tokenize({ languages: { js: js_tokenize() }, annotation: { plugins: [hl] } })(
      input,
    );
    expect(visible_text(input, result)).toBe("```js\nfoo();\n```\n");
  });
});
