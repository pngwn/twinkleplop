// the svelte highlighter takes the render options a language takes (#193)

import { describe, it, expect } from "vitest";
import type { AnnotationPlugin } from "@twinkleplop/core";
import { create_highlighter } from "../src/index.js";

const env_cache = new Map();

const hl: AnnotationPlugin = {
  verbs: ["hl"],
  handle: ({ range }) => ({
    overlays: [
      { start: range.start, end: range.end, classification: "highlight", line_mode: true },
    ],
  }),
};

const source = `<script lang="ts">\n\tlet count = 0; // [!hl]\n</script>\n\n<p>{count}</p>`;

describe("render options", () => {
  it("draws lines, line numbers, overlays and markers", () => {
    const highlight = create_highlighter({
      annotation: { plugins: [hl] },
      twoslash: { cache: env_cache },
    });
    const html = highlight(source, {
      line_numbers: true,
      overlays: [{ lines: [5], class: "focus" }],
    });
    expect(html).not.toContain("[!hl]");
    expect([...html.matchAll(/<span class="(l(?: [^"]*)?)"/g)].map((m) => m[1])).toEqual([
      "l",
      "l highlight",
      "l",
      "l",
      "l focus",
    ]);
    expect(html).toContain('<span class="ln">5</span>');
    expect(html).toContain("twoslash-hover");
    expect(html).toMatch(/<span class="tok [a-z_]+">count<\/span>/);
  });
});
