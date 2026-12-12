// a twoslash block takes the render options a language takes (#193, #179)

import { describe, it, expect } from "vitest";
import { language as typescript } from "@twinkleplop/typescript";
import type { AnnotationPlugin, RenderOptions } from "@twinkleplop/core";
import { create_highlighter } from "../src/index.js";
import type { HighlightOptions } from "../src/types.js";

const env_cache = new Map();

function build(options: HighlightOptions = {}) {
  return create_highlighter({
    ...options,
    twoslash: { cache: env_cache, ...options.twoslash },
  });
}

const highlight = build();

// a line-mode `hl` with no arguments, enough to see markers read and hidden
const hl: AnnotationPlugin = {
  verbs: ["hl"],
  handle: ({ range }) => ({
    overlays: [
      { start: range.start, end: range.end, classification: "highlight", line_mode: true },
    ],
  }),
};

// the text a reader copies: aria-hidden subtrees dropped, tags stripped
function copy_text(html: string): string {
  let out = "";
  let i = 0;
  let depth = 0;
  const tag = /<(\/?)([a-zA-Z][^\s/>]*)([^>]*)>/g;
  let m: RegExpExecArray | null;
  while ((m = tag.exec(html))) {
    if (depth === 0) out += html.slice(i, m.index);
    i = tag.lastIndex;
    const closing = m[1] === "/";
    if (depth > 0) depth += closing ? -1 : 1;
    else if (!closing && /\saria-hidden=["']true["']/.test(m[3])) depth = 1;
  }
  if (depth === 0) out += html.slice(i);
  return out
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&amp;", "&");
}

// the elements in the order they open, each as tag.class
function lines_of(html: string): string[] {
  return [...html.matchAll(/<span class="(l(?: [^"]*)?)"/g)].map((m) => m[1]);
}

function balanced(html: string): boolean {
  let depth = 0;
  for (const m of html.matchAll(/<(\/?)span\b/g)) {
    depth += m[1] === "/" ? -1 : 1;
    if (depth < 0) return false;
  }
  return depth === 0;
}

describe("lines", () => {
  it("wraps every line in span.l", () => {
    const html = highlight("const a = 1;\nconst b = a * 2;");
    expect(lines_of(html)).toEqual(["l", "l"]);
    expect(html).toContain('</span>\n<span class="l">');
    expect(balanced(html)).toBe(true);
  });

  it("gives tokens the tok class a language gives them", () => {
    const html = highlight("const a = 1;");
    expect(html).toContain('<span class="tok keyword">const</span>');
    expect(html).toContain('<span class="tok number">1</span>');
  });

  it("keeps the hover markup inside the line", () => {
    const html = highlight("const greeting = 1;");
    expect(html).toMatch(
      /^<pre class="twinkleplop twoslash"><code><span class="l"><span class="tok keyword">const<\/span> <span class="twoslash-hover"><span class="twoslash-target"><span class="tok constant">greeting<\/span><\/span><span class="twoslash-popover" aria-hidden="true">/,
    );
  });
});

describe("line_numbers", () => {
  it("numbers each line", () => {
    const html = highlight("const a = 1;\nconst b = a * 2;", { line_numbers: true });
    expect(html).toContain('<span class="l"><span class="ln">1</span>');
    expect(html).toContain('<span class="l"><span class="ln">2</span>');
  });

  it("starts where asked", () => {
    const html = highlight("const a = 1;\nconst b = a * 2;", { line_numbers: { start: 7 } });
    expect(html).toContain('<span class="ln">7</span>');
    expect(html).toContain('<span class="ln">8</span>');
  });
});

describe("overlays", () => {
  const code = "const a = 1;\nconst b = a * 2;";

  it("puts a line-mode class on the line", () => {
    const html = highlight(code, { overlays: [{ lines: [1], class: "highlight" }] });
    expect(lines_of(html)).toEqual(["l highlight", "l"]);
  });

  it("wraps a range the way a language does (#179)", () => {
    const overlays = [{ start: 25, end: 28, class: "highlight add" }];
    const html = highlight(code, { overlays });
    const plain = typescript()(code, { overlays });
    const wrapped = /<span class="tok highlight add">(.*?)<\/span><\/span>/.exec(html);
    expect(wrapped).not.toBeNull();
    expect(copy_text(wrapped![1])).toBe("* 2");
    expect(plain).toContain('<span class="tok highlight add">');
    expect(html).toContain('<pre class="twinkleplop twoslash has-highlight">');
  });

  it("splits a range that starts inside a hover target, keeping one popover", () => {
    // `greeting` is 6..14, the range covers `eting = 1`
    const source = "const greeting = 1;";
    const html = highlight(source, { overlays: [{ start: 9, end: 18, class: "mark" }] });
    expect(html.match(/class="twoslash-popover"/g)?.length).toBe(1);
    expect(html).toContain(
      '<span class="twoslash-target"><span class="tok constant">gre</span><span class="tok mark"><span class="tok constant">eting</span></span></span>',
    );
    expect(copy_text(html)).toBe(source);
    expect(balanced(html)).toBe(true);
  });

  it("splits a range that ends inside a hover target", () => {
    const source = "const greeting = 1;";
    const html = highlight(source, { overlays: [{ start: 0, end: 9, class: "mark" }] });
    expect(html.match(/class="twoslash-popover"/g)?.length).toBe(1);
    expect(html).toContain(
      '<span class="twoslash-target"><span class="tok mark"><span class="tok constant">gre</span></span><span class="tok constant">eting</span></span>',
    );
    expect(copy_text(html)).toBe(source);
  });

  it("counts lines in the code twoslash shows", () => {
    const source = "const point = { x: 1 }\n//    ^?\nconst b = 2;";
    const html = highlight(source, { overlays: [{ line: 2, class: "highlight" }] });
    expect(lines_of(html)).toEqual(["l", "l highlight"]);
  });
});

describe("annotation", () => {
  it("reads markers and hides them", () => {
    const html = build({ annotation: { plugins: [hl] } })(
      "const a = 1;\nconst b = a * 2; // [!hl]",
    );
    expect(html).not.toContain("[!hl]");
    expect(lines_of(html)).toEqual(["l", "l highlight"]);
    expect(copy_text(html)).toBe("const a = 1;\nconst b = a * 2;");
  });
});

describe("twoslash markup", () => {
  it("puts a query after the line break, outside the lines", () => {
    const html = highlight("const point = { x: 1 }\n//    ^?\nconst b = 2;");
    expect(html).toMatch(/<\/span>\n<span class="twoslash-query">.*?<\/span><span class="l">/s);
  });

  it("puts a tag for the last line after it", () => {
    const html = highlight("// @log: hi\nconst a = 1");
    expect(html).toMatch(
      /<\/span><span class="twoslash-tag" data-tag-name="log">hi<\/span><\/code><\/pre>$/,
    );
  });

  it("keeps the line breaks of a lifted type (#77)", () => {
    const html = highlight("const point = { x: 1, y: 2 }\n//    ^?\n");
    const type = /<span class="twoslash-query-type">(.*?)<\/span><\/span>/s.exec(html)![1];
    expect(copy_text(type)).toContain("{\n    x: number;\n    y: number;\n}");
  });

  it("keeps popovers out of the copied text (#52)", () => {
    const source = 'const greeting = "hello world";\nconst n = greeting.length;';
    expect(copy_text(highlight(source))).toBe(source);
    expect(copy_text(highlight(source, { line_numbers: true }))).toBe(
      '1const greeting = "hello world";\n2const n = greeting.length;',
    );
  });

  it("renders a completion list at the caret (#51)", () => {
    const html = highlight("// @noErrors\nconsole.lo\n//        ^|\n");
    expect(html).toContain(
      '<span class="tok identifier">lo</span></span><span class="twoslash-popover" aria-hidden="true">',
    );
    expect(html).toMatch(/<\/span><\/span><span class="twoslash-completion" data-prefix="lo">/);
    expect(lines_of(html)).toEqual(["l", "l"]);
    expect(balanced(html)).toBe(true);
  });

  it("closes a multi-line error at each line end", () => {
    const source = "// @errors: 2345\nfunction f(n: number) {}\nf({\n  a: 1,\n});";
    const html = highlight(source);
    expect(html.match(/<span class="twoslash-error"/g)?.length).toBe(3);
    expect(balanced(html)).toBe(true);
    for (const line of html.split("\n"))
      expect(balanced(line.replace(/<\/?(pre|code)[^>]*>/g, ""))).toBe(true);
  });
});

describe("block options", () => {
  it("keeps its own class when render options name one", () => {
    const render: RenderOptions = {
      class_name: "twinkleplop language-ts",
      attributes: { "data-language": "ts" },
    };
    const html = highlight("const a = 1;", render);
    expect(html.startsWith('<pre class="twinkleplop twoslash" data-language="ts">')).toBe(true);
  });

  it("draws inline structure with no line elements", () => {
    const html = highlight("const a = 1;\nconst b = a;", { structure: "inline" });
    expect(html).not.toContain("<pre");
    expect(html).toContain("<br>");
    expect(html).toContain("twoslash-hover");
  });
});
