import { describe, expect, test } from "vitest";
import { visible_text } from "@twinkleplop/core";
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

describe("a marker in a command comment", () => {
  test("a marker in a bash comment after a command is hidden", () => {
    const input = "$ echo a # [!hl]\na\n";
    const result = tokenize({ annotation: { plugins: [hl] } })(input);
    expect(Array.from(result.overlays?.skip_ranges ?? [])).toEqual([9, 16]);
    expect(visible_text(input, result)).toBe("$ echo a\na\n");
  });
});
