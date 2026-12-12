import { describe, expect, test } from "vitest";
import { to_html, to_lines } from "./generator";
import { visible_text } from "./visible_text";
import type { MarkupLayer, TokenizeResult } from "./types";

// tokens as [type, start, end] over a fixed type table
function tokens(list: [number, number, number][]): TokenizeResult {
  return { tokens: Uint32Array.from(list.flat()), token_types: ["word", "space"] };
}

function with_markup(result: TokenizeResult, markup: Partial<MarkupLayer>): TokenizeResult {
  return { ...result, markup: { wraps: [], points: [], after_line: [], ...markup } };
}

const input = "ab cd\nef gh";
const words = tokens([
  [0, 0, 2],
  [0, 3, 5],
  [0, 6, 8],
  [0, 9, 11],
]);
const wrap = (start: number, end: number, name = "w") => ({
  start,
  end,
  open: `<${name}>`,
  close: `</${name}>`,
});

describe("markup layer", () => {
  test("an empty layer draws what no layer draws", () => {
    expect(to_html(input, with_markup(words, {}))).toBe(to_html(input, words));
    expect(to_html(input, with_markup(words, {}), { line_numbers: true })).toBe(
      to_html(input, words, { line_numbers: true }),
    );
  });

  test("a wrap sits outside the token span and splits it", () => {
    const html = to_html(input, with_markup(words, { wraps: [wrap(1, 4)] }));
    expect(html).toBe(
      '<pre class="twinkleplop"><code><span class="l"><span class="tok word">a</span><w><span class="tok word">b</span> <span class="tok word">c</span></w><span class="tok word">d</span></span>\n' +
        '<span class="l"><span class="tok word">ef</span> <span class="tok word">gh</span></span></code></pre>',
    );
  });

  test("a wrap over a line break closes at the line end and opens on the next line", () => {
    const html = to_html(input, with_markup(words, { wraps: [wrap(3, 8)] }));
    expect(html).toContain('<w><span class="tok word">cd</span></w></span>\n<span class="l"><w>');
  });

  test("wraps nest by start, the longer outside, and cross by closing and opening", () => {
    const nested = to_html(
      input,
      with_markup(words, { wraps: [wrap(0, 2, "i"), wrap(0, 5, "o")] }),
    );
    expect(nested).toContain('<o><i><span class="tok word">ab</span></i> ');
    const crossed = to_html(
      input,
      with_markup(words, { wraps: [wrap(0, 4, "x"), wrap(3, 5, "y")] }),
    );
    expect(crossed).toContain(
      '<x><span class="tok word">ab</span> <y><span class="tok word">c</span></y></x><y><span class="tok word">d</span></y>',
    );
  });

  test("a point goes inside the wraps and outside the token span and the overlay", () => {
    const html = to_html(
      input,
      with_markup(words, { wraps: [wrap(0, 5)], points: [{ at: 1, html: "<p/>" }] }),
      {
        overlays: [{ start: 0, end: 5, class: "mark" }],
      },
    );
    expect(html).toContain(
      '<w><span class="tok mark"><span class="tok word">a</span></span><p/><span class="tok mark"><span class="tok word">b</span>',
    );
  });

  test("a point at a line end or the input end is written before the line closes", () => {
    const html = to_html(
      input,
      with_markup(words, {
        points: [
          { at: 5, html: "<p/>" },
          { at: 11, html: "<q/>" },
        ],
      }),
    );
    expect(html).toContain("cd</span><p/></span>\n");
    expect(html).toContain("gh</span><q/></span></code>");
  });

  test("after_line html follows the line break, or the last line", () => {
    const html = to_html(
      input,
      with_markup(words, {
        after_line: [
          { line: 1, html: "<a1/>" },
          { line: 2, html: "<a2/>" },
          { line: 1, html: "<b1/>" },
        ],
      }),
    );
    expect(html).toContain('</span>\n<a1/><b1/><span class="l">');
    expect(html).toMatch(/<\/span><a2\/><\/code><\/pre>$/);
  });

  test("inline structure keeps the layer", () => {
    const html = to_html(
      input,
      with_markup(words, { wraps: [wrap(0, 2)], after_line: [{ line: 1, html: "<a/>" }] }),
      {
        structure: "inline",
      },
    );
    expect(html).toBe(
      '<w><span class="tok word">ab</span></w> <span class="tok word">cd</span><br><a/><span class="tok word">ef</span> <span class="tok word">gh</span>',
    );
  });

  test("a range or a held tail is refused rather than drawn without the layer", () => {
    const result = with_markup(words, { wraps: [wrap(3, 8)] });
    expect(() => to_lines(input, result, { range: { from: 6 } })).toThrow(TypeError);
    expect(() => to_html(input, result, { range: { from: 6 } })).toThrow(TypeError);
  });

  test("a layer alone leaves the text as the source, trailing spaces included", () => {
    const source = "ab  \ncd";
    const result = with_markup(
      tokens([
        [0, 0, 2],
        [0, 5, 7],
      ]),
      { wraps: [wrap(0, 2)] },
    );
    const text = to_html(source, result).replace(/<[^>]*>/g, "");
    expect(text).toBe(source);
    expect(visible_text(source, result)).toBe(source);
  });
});
