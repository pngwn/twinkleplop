import { describe, expect, test } from "vitest";
import { to_html, visible_text } from "@twinkleplop/core";
import type { AnnotationPlugin } from "@twinkleplop/core";
import { tokenize } from "./index.js";

const hl: AnnotationPlugin = {
  verbs: ["hl"],
  handle: ({ range }) => ({
    overlays: [
      { start: range.start, end: range.end, classification: "highlight", line_mode: true },
    ],
  }),
};

const text_of = (html: string) =>
  html
    .replace(/<[^>]*>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

describe("a marker in a jsx comment", () => {
  test("a marker in a jsx comment between braces leaves the braces touching", () => {
    const input = "<div>{/* [!hl] */} x</div>";
    const result = tokenize({ annotation: { plugins: [hl] } })(input);
    expect(text_of(to_html(input, result))).toBe("<div>{} x</div>");
    expect(visible_text(input, result)).toBe("<div>{} x</div>");
  });
});
