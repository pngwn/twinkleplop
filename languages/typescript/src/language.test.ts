// Smoke tests for the public `language(opts)(code, render?) → HTML` API.
// Covers the wiring path between `tokenize` and `to_html` in the language
// package, not grammar correctness (covered by grammar.test.js / reclassifier.test.ts).

import { describe, expect, it } from "vitest";
import { make_token_view } from "@twinkleplop/core";
import { language, tokenize } from "./index.js";

describe("typescript language() — HTML output", () => {
  it("returns a <pre><code> wrapper with token spans", () => {
    const ts = language();
    const html = ts("1 + 2");
    expect(html).toMatch(/^<pre class="[^"]*"><code>/);
    expect(html).toMatch(/<\/code><\/pre>$/);
    expect(html).toMatch(/<span class="tok number">1<\/span>/);
  });

  it("forwards render options on each call", () => {
    const ts = language();
    const html = ts("const x = 1", { class_name: "code" });
    expect(html).toMatch(/^<pre class="code"><code>/);
  });

  it("renders line numbers when requested", () => {
    const ts = language();
    const html = ts("a\nb", { line_numbers: true });
    expect(html).toContain('<span class="ln">1</span>');
    expect(html).toContain('<span class="ln">2</span>');
  });

  it("numbers lines from a custom start", () => {
    const ts = language();
    const html = ts("a\nb\nc", { line_numbers: { start: 10 } });
    const numbers = [...html.matchAll(/<span class="ln">(\d+)<\/span>/g)].map((m) => m[1]);
    expect(numbers).toEqual(["10", "11", "12"]);
  });

  it("emits attributes on the pre element after the class", () => {
    const ts = language();
    const html = ts("1", {
      attributes: { "data-title": 'a"b', tabindex: 0, hidden: true, draggable: false },
    });
    expect(html).toMatch(
      /^<pre class="twinkleplop" data-title="a&quot;b" tabindex="0" hidden><code>/,
    );
    expect(html).not.toContain("draggable");
  });

  it("rejects reserved attribute names", () => {
    const ts = language();
    expect(() => ts("1", { attributes: { class: "x" } })).toThrow(/class/);
    expect(() => ts("1", { attributes: { style: "x" } })).toThrow(/style/);
  });

  it("escapes HTML-significant characters in source", () => {
    const ts = language();
    const html = ts('const s = "<div>";');
    expect(html).not.toContain("<div>");
    expect(html).toContain("&lt;div&gt;");
  });

  it("respects fidelity option (low keeps interface members as identifiers)", () => {
    // a category-level smoke test: low fidelity strips the interface member
    // promotion that the high-fidelity pipeline adds. exact behaviour is
    // covered in reclassifier.test.ts; this just proves the option flows
    // through the HTML wrapper.
    const high = language({ fidelity: "high" });
    const low = language({ fidelity: "low" });
    const src = "interface I { x: number; }";
    expect(high(src)).not.toEqual(low(src));
  });
});

describe("typescript tokenize() — raw tokens passthrough", () => {
  it("returns the same shape the language() wrapper consumes", () => {
    const t = tokenize();
    const r = t("1 + 2");
    expect(r.tokens).toBeInstanceOf(Uint32Array);
    expect(Array.isArray(r.token_types)).toBe(true);
    expect(r.tokens.length % 3).toBe(0);
  });
});

describe("typescript language() — overlays option", () => {
  // `total` sits at 6..11, line 2 is `console.log(total);`, line 3 is
  // `let a = 2;` at 37..47.
  const code = "const total = 1;\nconsole.log(total);\nlet a = 2;\nlet b = 3;";
  const items = [
    { start: 6, end: 11, class: "highlighted-word" },
    { start: { line: 2, character: 0 }, end: { line: 2, character: 7 }, class: "mark" },
    { lines: [1, [3, 4]], class: "highlight" },
    { start: 41, end: 47, hide: true },
  ];

  it("applies ranges, lines and hidden ranges from one call", () => {
    const html = language()(code, { overlays: items });
    expect(html).toMatch(/^<pre class="twinkleplop has-highlight has-highlighted-word has-mark">/);
    expect(html).toContain(
      '<span class="tok highlighted-word"><span class="tok constant">total</span></span>',
    );
    expect(html).toContain(
      '<span class="tok mark"><span class="tok identifier">console</span></span>',
    );
    expect(html.match(/<span class="l[^"]*">/g)).toEqual([
      '<span class="l highlight">',
      '<span class="l">',
      '<span class="l highlight">',
      '<span class="l highlight">',
    ]);
    expect(html).toContain('<span class="tok keyword">let</span></span>\n');
    expect(html).not.toContain("= 2");
  });

  it("matches the tokenize + overlays() + to_html pipeline", async () => {
    const { overlays, to_html } = await import("@twinkleplop/core");
    const result = tokenize()(code);
    result.overlays = overlays(code, items);
    expect(to_html(code, result)).toBe(language()(code, { overlays: items }));
  });

  it("rejects a malformed item and an out of range position", () => {
    const ts = language();
    expect(() => ts(code, { overlays: [{ line: 1, class: "bad class!" }] })).toThrow(TypeError);
    expect(() => ts(code, { overlays: [{ line: 9, class: "x" }] })).toThrow(RangeError);
  });
});

describe("typescript language() — inline structure and hooks", () => {
  const code = "const x = 1;\nlet y = 2;";

  it("renders inline markup with <br> between lines", () => {
    const html = language()(code, { structure: "inline" });
    expect(html).toMatch(/^<span class="tok keyword">const<\/span> /);
    expect(html).not.toContain("<pre");
    expect(html).not.toContain("<code");
    expect(html).not.toContain('class="l');
    expect(html.match(/<br>/g)).toHaveLength(1);
    expect(html).toContain(
      '<span class="tok punctuation">;</span><br><span class="tok keyword">let</span>',
    );
  });

  it("puts line hook output on the line element", () => {
    const html = language()(code, { line: (n) => ({ attrs: { "data-line": String(n) } }) });
    expect(html).toContain('<span class="l" data-line="1"><span class="tok keyword">const</span>');
    expect(html).toContain('<span class="l" data-line="2"><span class="tok keyword">let</span>');
  });

  it("puts token hook output on the token span", () => {
    const html = language()(code, {
      token: (type, start, end) =>
        type === "keyword" ? { attrs: { "data-range": `${start}-${end}` } } : undefined,
    });
    expect(html).toContain('<span class="tok keyword" data-range="0-5">const</span>');
    expect(html).toContain('<span class="tok keyword" data-range="13-16">let</span>');
    expect(html.replace(/ data-range="\d+-\d+"/g, "")).toBe(language()(code));
  });

  it("rejects reserved hook attributes", () => {
    expect(() => language()(code, { token: () => ({ attrs: { class: "x" } }) })).toThrow(TypeError);
    expect(() => language()(code, { line: () => ({ attrs: { style: "x" } }) })).toThrow(TypeError);
  });
});

describe("typescript language() — whitespace and indent guides", () => {
  const code = "\tif (x) {\n\t\treturn  1;  \n";

  it("wraps trailing whitespace and splits indentation into levels", () => {
    const html = language()(code, { whitespace: "trailing", indent_guides: true });
    expect(html).toBe(
      '<pre class="twinkleplop"><code><span class="l"><span class="indent">\t</span><span class="tok keyword">if</span> <span class="tok punctuation">(</span><span class="tok identifier">x</span><span class="tok punctuation">)</span> <span class="tok punctuation">{</span></span>\n' +
        '<span class="l"><span class="indent">\t</span><span class="indent">\t</span><span class="tok keyword">return</span>  <span class="tok number">1</span><span class="tok punctuation">;</span><span class="tok space"> </span><span class="tok space"> </span></span>\n' +
        '<span class="l"></span></code></pre>',
    );
  });

  it("leaves whitespace inside a string alone", () => {
    const html = language()("const s = 'a b';", { whitespace: "all" });
    expect(html).toContain('<span class="tok string">&#39;a b&#39;</span>');
    expect(html.match(/<span class="tok space"> <\/span>/g)).toHaveLength(3);
  });

  it("nests the tab span inside the indent span", () => {
    const html = language()(code, { whitespace: "all", indent_guides: true, structure: "inline" });
    expect(html).toMatch(
      /^<span class="indent"><span class="tok tab">\t<\/span><\/span><span class="tok keyword">if<\/span><span class="tok space"> <\/span>/,
    );
  });

  it("is byte identical without either option", () => {
    const plain = language()(code);
    expect(language()(code, { whitespace: undefined, indent_guides: false })).toBe(plain);
    expect(plain).not.toContain("indent");
  });
});

describe("typescript const declarations", () => {
  const type_of = (input: string, name: string) => {
    const result = tokenize()(input);
    for (let i = 0; i < result.tokens.length; i += 3) {
      if (input.slice(result.tokens[i + 1], result.tokens[i + 2]) === name) {
        return result.token_types[result.tokens[i]];
      }
    }
  };

  it.each([
    ["const a = [1] as const, b = 2"],
    ["const f = <const T,>(x: T) => x, b = 2"],
    ["const a = 'x'\nconst b = 2"],
  ])("a const inside %j does not end the binding list", (input) => {
    expect(type_of(input, "b")).toBe("constant");
  });

  it.each([
    ["const a = x as const\nfoo = 1, bar = 2", ["foo", "bar"]],
    ["<const T,>(x: T) => x", ["T"]],
    ["function f<A, const T>(x: T) {}", ["T"]],
    ["const a = x as const\nfoo = 1, bar = 2\n<const T,>(x: T) => x", ["foo", "bar", "T"]],
    ["const a = x!\nfoo = 1, bar = 2", ["foo", "bar"]],
  ])("names after a const that declares nothing in %j are not constants", (input, names) => {
    for (const name of names) expect(type_of(input, name)).not.toBe("constant");
  });
});

// every pass reads tokens through a TokenView and the core passes read the
// input with charCodeAt, so the two counts together are the whole
// pipeline's work. doubling the input adds about twice the work of the last
// doubling when linear, about four times when quadratic
describe("typescript work on long bracket runs", () => {
  it.each([
    ["(((1)))", (n: number) => "(".repeat(n) + "1" + ")".repeat(n)],
    ["const a = ((((", (n: number) => "const a = " + "((".repeat(n) + "\n"],
    ["const a = ((((1))))", (n: number) => "const a = " + "((".repeat(n) + "1" + "))".repeat(n)],
    ["const {[({[(", (n: number) => "const " + "{[(".repeat(n) + "\n"],
    ["const a = b\n--c", (n: number) => "const a = b\n--c, d = 1\n".repeat(n)],
    ["const a = b ++ ++ ++", (n: number) => "const a = b" + " ++".repeat(n)],
  ])("pipeline work grows linearly with %s", (_, make) => {
    const run = tokenize();
    const [w400, w800, w1600] = [400, 800, 1600].map((n) => pipeline_work(() => run(make(n))));
    expect((w1600 - w800) / (w800 - w400)).toBeLessThan(2.5);
  });
});

function pipeline_work(work: () => unknown): number {
  const proto = Object.getPrototypeOf(make_token_view("", new Uint32Array(0), []));
  const names = Object.getOwnPropertyNames(proto).filter((name) => name !== "constructor");
  const saved = names.map((name) => proto[name]);
  let calls = 0;
  names.forEach((name, i) => {
    proto[name] = function (...args: unknown[]) {
      calls++;
      return saved[i].apply(this, args);
    };
  });
  const char_code_at = String.prototype.charCodeAt;
  String.prototype.charCodeAt = function (index: number) {
    calls++;
    return char_code_at.call(this, index);
  };
  try {
    work();
  } finally {
    names.forEach((name, i) => {
      proto[name] = saved[i];
    });
    String.prototype.charCodeAt = char_code_at;
  }
  return calls;
}
