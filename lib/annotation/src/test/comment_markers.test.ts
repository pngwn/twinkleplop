// a marker hidden inside a line takes the whitespace around it with it, so
// the text on either side keeps one gap instead of a marker-wide run of spaces.

import { describe, expect, test } from "vitest";
import { compile, create_language, to_html, to_lines, visible_text } from "@twinkleplop/core";
import type { Grammar, RenderOptions } from "@twinkleplop/core";
import { parseFragment } from "parse5";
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
    ["a(); // café[!add]ünd", "a(); // café ünd"],
    ["a(); // 😀[!add]x", "a(); // 😀 x"],
    ["a(); // keep,[!add]this", "a(); // keep,this"],
    ["a(); // snake_[!add]case", "a(); // snake_ case"],
    ["a(); // snake[!add]_case", "a(); // snake _case"],
    ["a(); // $[!add]x", "a(); // $ x"],
    ["a(); // x[!add]$y", "a(); // x $y"],
    // `$` is text, like `_`, so the comment is not just a marker
    ["a(); // $[!add]$", "a(); // $ $"],
    ["a(); // $[!add]", "a(); // $"],
    ["a(); // _[!add]", "a(); // _"],
    ["a(); // ❤️[!add]x", "a(); // ❤️ x"],
  ])("%j shows %j", (input, expected) => {
    expect(shown(input)).toBe(expected);
  });

  test("the line still gets its class", () => {
    expect(js("a(); // keep [!add] this")).toContain('<span class="l diff-add">');
  });

  test("CRLF lines collapse the same way and keep their carriage returns", () => {
    expect(shown("a(); // keep [!add] this\r\nb();\r\n")).toBe("a(); // keep this\r\nb();\r\n");
    expect(shown("a(); // [!add]\r\nb();\r\n")).toBe("a();\r\nb();\r\n");
  });

  test("trailing spaces on other lines are kept", () => {
    expect(shown("a();  \nb(); // keep [!add] this\nc(); ")).toBe(
      "a();  \nb(); // keep this\nc(); ",
    );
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
    ["f(a,/*[!add]*/2)", "f(a,2)"],
    ["a(/*[!hl]*/)", "a()"],
    ["a(/* [!hl] */)", "a()"],
    ["a(/*[!hl]*/b)", "a(b)"],
    // two operator chars stay apart so they do not join into another operator
    ["a-/*[!hl]*/-b", "a- -b"],
    ["a+/*[!hl]*/+b", "a+ +b"],
    ["a+/*[!hl]*/b", "a+ b"],
    ["a:/*[!hl]*/b", "a:b"],
    ["a;/*[!hl]*/b", "a;b"],
    ["f(a /* [!add] */ , 2)", "f(a , 2)"],
    ["/* [!add] */ f()", "f()"],
    ["  /* [!add] */ f()", "  f()"],
    ["\t/* [!add] */\tf()", "\tf()"],
    // the hidden start of a continuation line is its indentation and stays
    ["a(); /* [!add]\n  */ b();", "a();\n  b();"],
    ["a(); /* [!add]\n    */b();", "a();\n    b();"],
  ])("%j shows %j", (input, expected) => {
    expect(shown(input)).toBe(expected);
  });
});

describe("a marker between a bracket or separator and an operator char", () => {
  test.each([
    // the gap stays, so the two chars do not join into another operator
    ["a:/*[!hl]*/:b", "a: :b"],
    ["a:/*[!hl]*/=b", "a: =b"],
    ["x?/*[!hl]*/:y", "x? :y"],
    ["(/*[!hl]*/*x)", "( *x)"],
    ["a(/*[!hl]*/-1)", "a( -1)"],
    ["(/*[!hl]*/!x)", "( !x)"],
    ["[/*[!hl]*/...a]", "[ ...a]"],
    // two brackets, or a bracket beside a word, read apart without a gap
    ["a[/*[!hl]*/[b]]", "a[[b]]"],
    ["f(1,/*[!hl]*/b)", "f(1,b)"],
  ])("%j shows %j", (input, expected) => {
    const result = js_tokenize({ annotation: { plugins: [hl] } })(input);
    expect(text_of(to_html(input, result))).toBe(expected);
    expect(visible_text(input, result)).toBe(expected);
  });
});

describe("a marker between a bracket and a char that never joins into an operator", () => {
  test.each([
    // quotes, other non-ASCII symbols and emoji are not operator chars, so the gap goes
    ['f(/*[!hl]*/"s")', 'f("s")'],
    ["f(/*[!hl]*/'s')", "f('s')"],
    ["f(/*[!hl]*/`s`)", "f(`s`)"],
    ["f(/*[!hl]*/\u00abx\u00bb)", "f(\u00abx\u00bb)"],
    ["(\u{1f600}/*[!hl]*/)", "(\u{1f600})"],
  ])("%j shows %j", (input, expected) => {
    const result = js_tokenize({ annotation: { plugins: [hl] } })(input);
    expect(text_of(to_html(input, result))).toBe(expected);
    expect(visible_text(input, result)).toBe(expected);
  });
});

describe("a combining mark before a marker", () => {
  test("belongs to the char before it, so a bracket with a mark leaves no gap", () => {
    const input = "a(\u0301/*[!hl]*/b)";
    const result = js_tokenize({ annotation: { plugins: [hl] } })(input);
    expect(text_of(to_html(input, result))).toBe("a(\u0301b)");
    expect(visible_text(input, result)).toBe("a(\u0301b)");
  });

  test("belongs to the char before it, so a separator with a mark meeting an operator keeps the gap", () => {
    const input = "a:\u0301/*[!hl]*/:b";
    const result = js_tokenize({ annotation: { plugins: [hl] } })(input);
    expect(text_of(to_html(input, result))).toBe("a:\u0301 :b");
    expect(visible_text(input, result)).toBe("a:\u0301 :b");
  });
});

describe("a combining mark after a marker", () => {
  test("has no base of its own, so the gap stays and the mark does not land on the bracket", () => {
    const input = "a(/*[!hl]*/\u0301x)";
    const result = js_tokenize({ annotation: { plugins: [hl] } })(input);
    expect(text_of(to_html(input, result))).toBe("a( \u0301x)");
    expect(visible_text(input, result)).toBe("a( \u0301x)");
  });

  test("has no base of its own, so the gap stays after a separator too", () => {
    const input = "f(1,/*[!hl]*/\u0301b)";
    const result = js_tokenize({ annotation: { plugins: [hl] } })(input);
    expect(text_of(to_html(input, result))).toBe("f(1, \u0301b)");
    expect(visible_text(input, result)).toBe("f(1, \u0301b)");
  });

  test("after a base char belongs to that char, so a bracket before the base leaves no gap", () => {
    const input = "a(/*[!hl]*/b\u0301)";
    const result = js_tokenize({ annotation: { plugins: [hl] } })(input);
    expect(text_of(to_html(input, result))).toBe("a(b\u0301)");
    expect(visible_text(input, result)).toBe("a(b\u0301)");
  });
});

describe("a char outside the basic plane beside a marker", () => {
  test("a symbol is read whole and is not an operator char, so the gap beside a bracket goes", () => {
    const input = "a(/*[!hl]*/\u{1d6c1}x)";
    const result = js_tokenize({ annotation: { plugins: [hl] } })(input);
    expect(text_of(to_html(input, result))).toBe("a(\u{1d6c1}x)");
    expect(visible_text(input, result)).toBe("a(\u{1d6c1}x)");
  });

  test("a combining mark is stepped over whole, so a bracket before it leaves no gap", () => {
    const input = "a(\u{1d167}/*[!hl]*/b)";
    const result = js_tokenize({ annotation: { plugins: [hl] } })(input);
    expect(text_of(to_html(input, result))).toBe("a(\u{1d167}b)");
    expect(visible_text(input, result)).toBe("a(\u{1d167}b)");
  });
});

// one toy grammar holds the other comment openers so each is checked on its own
const grammar = compile<Grammar>({
  name: "toy-comments",
  states: {
    root: {
      rules: [
        { match: "#", token: "comment", state: "hash_comment" },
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
    // like some real grammars, a # comment also ends before a carriage return
    hash_comment: {
      rules: [
        { match: ["\r", "\n"], token: null, exit: true },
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
    // the comment is hidden whole with the spaces it ends in, a lone carriage return follows it
    ["x\r# [!add]  \t\ry", "x\r \ry"],
    ["x = 1 # [!add]  \t\ry", "x = 1 \ry"],
    ["x\r# [!add]  \t\r y", "x\r \r y"],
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

describe("verbatim ranges from the overlays option", () => {
  // "a(); // keep [!add] this": the marker is [13, 19)
  const input = "a(); // keep [!add] this";

  function both(items: { start: number; end: number; verbatim: true }[]) {
    const result = js_tokenize({ annotation: { plugins: [add] } })(input);
    const html = text_of(to_html(input, result, { overlays: items }));
    expect(visible_text(input, result, { overlays: items })).toBe(html);
    return html;
  }

  test("a verbatim range over the whitespace after a marker keeps it as written", () => {
    expect(both([{ start: 19, end: 24, verbatim: true }])).toBe("a(); // keep  this");
  });

  test("a verbatim range over the whitespace before a marker keeps it as written", () => {
    expect(both([{ start: 8, end: 13, verbatim: true }])).toBe("a(); // keep this");
  });

  test("verbatim ranges on both sides keep both gaps", () => {
    expect(
      both([
        { start: 8, end: 13, verbatim: true },
        { start: 19, end: 24, verbatim: true },
      ]),
    ).toBe("a(); // keep  this");
  });

  test("a verbatim range touching a marker with no whitespace between", () => {
    const tight = "a(); // keep [!add]this";
    const result = js_tokenize({ annotation: { plugins: [add] } })(tight);
    const items = [{ start: 19, end: 23, verbatim: true as const }];
    expect(text_of(to_html(tight, result, { overlays: items }))).toBe("a(); // keep this");
  });

  test("a verbatim range over the marker itself still throws", () => {
    expect(() => js(input, { overlays: [{ start: 13, end: 24, verbatim: true }] })).toThrow(
      "overlays[0] is a verbatim range that overlaps a hidden range",
    );
  });
});

describe("hide ranges from the overlays option next to a marker", () => {
  const input = "a(); // keep [!add] this";

  test.each([
    // the hidden bytes of a hide range keep their width, the rest of the run is still removed
    [12, 13, "a(); // keep this"],
    [19, 20, "a(); // keep  this"],
    [8, 13, "a(); //      this"],
    [19, 24, "a(); // keep  " + "    "],
  ])("hide [%i, %i) shows %j", (start, end, expected) => {
    const items = [{ start, end, hide: true as const }];
    const result = js_tokenize({ annotation: { plugins: [add] } })(input);
    expect(text_of(to_html(input, result, { overlays: items }))).toBe(expected.trimEnd());
    expect(visible_text(input, result, { overlays: items })).toBe(expected.trimEnd());
  });
});

describe("a carriage return next to a marker", () => {
  function both(input: string): string {
    const result = js_tokenize({ annotation: { plugins: [add, hl] } })(input);
    const html = text_of(to_html(input, result));
    expect(visible_text(input, result)).toBe(html);
    return html;
  }

  test.each([
    ["a(); // x [!hl]\ry", "a(); // x \ry"],
    ["a(); // x [!hl] \ry", "a(); // x \ry"],
    ["a(); // x\r[!hl] y", "a(); // x\r y"],
    ["a(); // x\r [!hl] y", "a(); // x\r y"],
    ["a(); // x [!hl]\r[!add] y", "a(); // x \r y"],
    ["a(); // x [!hl]\r", "a(); // x"],
    ["a(); // x [!hl] \r\nb();", "a(); // x\r\nb();"],
    ["a(); // x [!hl] y\r\nb();", "a(); // x y\r\nb();"],
  ])("%j shows %j", (input, expected) => {
    expect(both(input)).toBe(expected);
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

  test("a range of CRLF lines keeps the carriage returns it draws a line break for", () => {
    const crlf = "a();\r\nb(); // [!add]  \r\nc(); // keep [!add] this \r\nd();\r\n";
    const html = js(crlf, { range: { from: 6, to: 51 } });
    expect(text_of(html)).toBe("b();\r\nc(); // keep this ");
    expect(dom_text(html)).toBe("b();\nc(); // keep this ");
  });

  test("visible text matches the render", () => {
    const result = js_tokenize({ annotation: { plugins: [add] } })(input);
    expect(visible_text(input, result)).toBe("a();\nb(); // keep this\nc();\n");
    expect(visible_text(input, result, { whitespace: "all" })).toBe(
      "a();\nb(); // keep this\nc();\n",
    );
  });
});

// the text a browser builds from the html: \r\n becomes one line break, a \r
// anywhere else becomes a line break of its own
function dom_text(html: string): string {
  let out = "";
  const walk = (node: any) => {
    if (node.nodeName === "#text") out += node.value;
    for (const child of node.childNodes ?? []) walk(child);
  };
  walk(parseFragment(html));
  return out;
}

const as_browser = (text: string) => text.replace(/\r\n?/g, "\n");

describe("CRLF line ends in the browser", () => {
  const tokenize = js_tokenize({ annotation: { plugins: [add, hl, shiki_notation()] } });
  const inputs = [
    "a(); // [!hl]\r\nb();\r\n",
    "a();\r\nb();\r\n",
    "a(); // keep [!add] this\r\nb();\r\n",
    "a();  \r\n  b(); // [!hl]  \r\nc(); // x\r\n/* y\r\n z */\r\n`t\r\nu`\r\nd();",
    "a(); // x\r\n\r\n\r\nb(); // [!code ++]\r\n",
  ];
  const option_sets: RenderOptions[] = [
    {},
    { line_numbers: true },
    { whitespace: "all" },
    { indent_guides: true },
    { overlays: [{ line: 1, class: "mark" }] },
    { overlays: [{ start: 0, end: 6, class: "w" }] },
    { overlays: [{ start: 0, end: 4, verbatim: true }] },
    { line: () => ({ class: "x" }) },
    { token: () => ({ attrs: { "data-t": 1 } }) },
    { escape: { "{": "&#123;" } },
  ];

  for (const input of inputs) {
    for (const options of option_sets) {
      test(`${JSON.stringify(input)} ${JSON.stringify(options)}`, () => {
        const result = tokenize(input);
        const html = to_html(input, result, options);
        const text = visible_text(input, result, options);
        expect(html).not.toMatch(/\r(?!\n)/);
        const body = html.replace(/<span class="ln">\d+<\/span>/g, "");
        expect(text_of(body)).toBe(text);
        expect(dom_text(body)).toBe(as_browser(text));
      });
    }
  }

  test("the carriage return goes out with its line break, after the line's closing tag", () => {
    expect(js("a(); // [!hl]\r\nb();\r\n")).toContain(
      '<span class="tok punctuation">();</span></span>\r\n<span class="l">',
    );
    expect(js("a(); // x\r\nb();")).toContain("// x</span></span>\r\n<span");
  });

  test("a marker does not add a blank line after each line", () => {
    expect(dom_text(js("a(); // [!hl]\r\nb();\r\n"))).toBe("a();\nb();\n");
    expect(dom_text(js("a();\r\nb();\r\n"))).toBe("a();\nb();\n");
  });

  test("a lone carriage return before a CRLF stays in the line, the CRLF goes with the break", () => {
    const input = "a();\r\r\nb(); // [!hl]\r\r\n";
    const html = js(input);
    expect(text_of(html)).toBe("a();\r\r\nb();\r\n");
    expect(visible_text(input, tokenize(input))).toBe("a();\r\r\nb();\r\n");
    expect(html.match(/<\/span>\r\n/g)).toHaveLength(2);
    expect(html).toContain("();</span>\r</span>\r\n");
    // the source itself has two line breaks after a();, a browser shows them as two
    expect(dom_text(html)).toBe("a();\n\nb();\n");
  });

  test("inline structure writes the carriage return right before its <br>", () => {
    for (const input of ["a(); // [!hl]\r\nb();\r\n", "a(); // x\r\nb();"]) {
      const html = js(input, { structure: "inline" });
      expect(html).not.toMatch(/\r(?!<br>)/);
    }
  });

  test("lines of a range join into the whole block", () => {
    const input = "a();\r\nb(); // [!hl]\r\nc();\r\n";
    const result = tokenize(input);
    const first = to_lines(input, result, { range: { from: 0, to: 6 } });
    const rest = to_lines(input, result, { range: { from: 6 } });
    expect(first).not.toMatch(/\r/);
    expect(dom_text(first + "\n" + rest)).toBe("a();\nb();\nc();\n");
  });

  test("a range ending in a removed line ends at the last drawn line", () => {
    const input = "a();\r\n// [!hl]\r\nb();\r\n";
    const html = js(input, { range: { from: 0, to: 16 } });
    expect(html).not.toMatch(/\r/);
    expect(dom_text(html)).toBe("a();");
  });
});
