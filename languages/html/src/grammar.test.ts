// HTML grammar tests — base tokenization without embedding.
//
// These tests exercise the raw HTML grammar (no reclassifiers), verifying
// that tags, attributes, comments, doctype, and script/style raw content
// tokens are emitted correctly. The embed_grammars integration is tested
// separately in reclassifier.test.js.

import { describe, it, expect } from "vitest";
import { tokenize } from "@twinkleplop/core";
import { grammar } from "./index.js";

function tokens_of(src: string) {
  const result = tokenize(src, grammar);
  const out = [];
  for (let i = 0; i < result.tokens.length / 3; i++) {
    out.push({
      type: result.token_types[result.tokens[i * 3]],
      value: src.slice(result.tokens[i * 3 + 1], result.tokens[i * 3 + 2]),
      start: result.tokens[i * 3 + 1],
      end: result.tokens[i * 3 + 2],
    });
  }
  return out;
}

function types_of(tokens: { type: string }[]) {
  return tokens.map((t) => t.type);
}

describe("HTML grammar — basic elements", () => {
  it("tokenizes a self-closing tag", () => {
    const tokens = tokens_of("<br/>");
    expect(tokens).toEqual([
      { type: "punctuation", value: "<", start: 0, end: 1 },
      { type: "tag_name", value: "br", start: 1, end: 3 },
      { type: "punctuation", value: "/>", start: 3, end: 5 },
    ]);
  });

  it("tokenizes an open/close tag pair", () => {
    const tokens = tokens_of("<p></p>");
    // `</` is a multi-char match and seals against any adjacent same-type
    // emission, so the `>` of the open tag and the `</` of the close tag
    // stay as separate atomic punctuation lexemes.
    expect(types_of(tokens)).toEqual([
      "punctuation", // <
      "tag_name", // p
      "punctuation", // >
      "punctuation", // </
      "tag_name", // p
      "punctuation", // >
    ]);
    expect(tokens.map((t) => t.value).join("")).toBe("<p></p>");
  });

  it("tokenizes an attribute with a double-quoted value", () => {
    const tokens = tokens_of('<a href="/home">');
    const names = tokens.filter((t) => t.type === "attr_name");
    const strings = tokens.filter((t) => t.type === "string");
    expect(names[0].value).toBe("href");
    expect(strings.map((s) => s.value).join("")).toBe('"/home"');
  });

  it("tokenizes an attribute with a single-quoted value", () => {
    const tokens = tokens_of("<a href='/home'>");
    const strings = tokens.filter((t) => t.type === "string");
    expect(strings.map((s) => s.value).join("")).toBe("'/home'");
  });

  it("tokenizes multiple attributes", () => {
    const tokens = tokens_of('<input type="text" name="q" required>');
    const names = tokens.filter((t) => t.type === "attr_name").map((t) => t.value);
    expect(names).toEqual(["type", "name", "required"]);
  });

  it("tokenizes an HTML comment as contiguous comment lexemes", () => {
    const tokens = tokens_of("<!-- hi there -->");
    const comments = tokens.filter((t) => t.type === "comment");
    // the multi-char end delimiter `-->` seals, so the content and the
    // closing delimiter emit as separate comment atoms. together they
    // still cover the whole comment contiguously.
    expect(comments.length).toBeGreaterThan(0);
    expect(comments.map((c) => c.value).join("")).toBe("<!-- hi there -->");
    expect(comments[0].start).toBe(0);
    expect(comments[comments.length - 1].end).toBe(17);
  });

  it("tokenizes a DOCTYPE declaration", () => {
    const tokens = tokens_of("<!DOCTYPE html>");
    const doctype = tokens.filter((t) => t.type === "doctype");
    expect(doctype.length).toBeGreaterThan(0);
    const last_tok = tokens[tokens.length - 1];
    expect(last_tok).toMatchObject({ type: "punctuation", value: ">" });
  });

  it("leaves plain text content untokenized", () => {
    const tokens = tokens_of("<p>hello world</p>");
    const tag_tokens = tokens.filter((t) => t.type !== undefined);
    // The text "hello world" is in the gap between > at pos 2 and </ at pos 14
    const p_end = tag_tokens.find((t) => t.value === ">");
    const p_close = tag_tokens.find((t) => t.value === "</");
    expect(p_end?.end).toBe(3);
    expect(p_close?.start).toBe(14);
  });
});

describe("HTML grammar — script element", () => {
  it("emits raw_script for the body of <script>", () => {
    const tokens = tokens_of("<script>var x = 1;</script>");
    const raw = tokens.filter((t) => t.type === "raw_script");
    expect(raw).toHaveLength(1);
    expect(raw[0].value).toBe("var x = 1;");
  });

  it("handles <script> with attributes before the body", () => {
    const tokens = tokens_of('<script type="module">let y = 2;</script>');
    const raw = tokens.filter((t) => t.type === "raw_script");
    expect(raw).toHaveLength(1);
    expect(raw[0].value).toBe("let y = 2;");
  });

  it("handles self-closing <script/>", () => {
    const tokens = tokens_of("<script/>");
    // No raw_script — self-closing has no body.
    const raw = tokens.filter((t) => t.type === "raw_script");
    expect(raw).toHaveLength(0);
  });

  it("does NOT enter script content for a tag that merely starts with 'script'", () => {
    // Custom element `<scripting>` starts with `script` but boundary check
    // must fail because the next char is alphabetic.
    const tokens = tokens_of("<scripting></scripting>");
    const raw = tokens.filter((t) => t.type === "raw_script");
    expect(raw).toHaveLength(0);
  });

  it("treats `</script>` as the end even if it appears to be inside a JS string", () => {
    // HTML's script data state is content-blind — any literal `</script>`
    // ends it, regardless of surrounding quotes. This is correct per spec.
    const src = `<script>var x = "</script>";</script>`;
    const tokens = tokens_of(src);
    const raw = tokens.filter((t) => t.type === "raw_script");
    // The first `</script>` ends the script; only `var x = "` is the body.
    expect(raw).toHaveLength(1);
    expect(raw[0].value).toBe('var x = "');
  });

  it("matches script open and close tags in any ASCII case independently", () => {
    const src = "<SCRIPT>a</SCRIPT><script>b</Script><sCrIpT>c</script><p>";
    const tokens = tokens_of(src);
    const raw = tokens.filter((t) => t.type === "raw_script").map((t) => t.value);
    expect(raw).toEqual(["a", "b", "c"]);
    const names = tokens.filter((t) => t.type === "tag_name").map((t) => t.value);
    expect(names).toEqual(["SCRIPT", "SCRIPT", "script", "Script", "sCrIpT", "script", "p"]);
  });

  it("does NOT enter script content for an uppercase tag that merely starts with 'SCRIPT'", () => {
    const tokens = tokens_of("<SCRIPTING></SCRIPTING>");
    expect(tokens.filter((t) => t.type === "raw_script")).toHaveLength(0);
  });
});

describe("HTML grammar — style element", () => {
  it("emits raw_style for the body of <style>", () => {
    const tokens = tokens_of("<style>body { color: red; }</style>");
    const raw = tokens.filter((t) => t.type === "raw_style");
    expect(raw).toHaveLength(1);
    expect(raw[0].value).toBe("body { color: red; }");
  });

  it("handles <style> with attributes", () => {
    const tokens = tokens_of('<style type="text/css">p {}</style>');
    const raw = tokens.filter((t) => t.type === "raw_style");
    expect(raw).toHaveLength(1);
    expect(raw[0].value).toBe("p {}");
  });

  it("matches style tag names in any ASCII case", () => {
    const src = "<STYLE>a {}</STYLE><style>b {}</Style><p>";
    const tokens = tokens_of(src);
    const raw = tokens.filter((t) => t.type === "raw_style").map((t) => t.value);
    expect(raw).toEqual(["a {}", "b {}"]);
    const names = tokens.filter((t) => t.type === "tag_name").map((t) => t.value);
    expect(names).toEqual(["STYLE", "STYLE", "style", "Style", "p"]);
  });
});

describe("HTML grammar — `</` inside script and style", () => {
  const raw_of = (src: string, type: string) =>
    tokens_of(src)
      .filter((t) => t.type === type)
      .map((t) => t.value);
  const names_of = (src: string) =>
    tokens_of(src)
      .filter((t) => t.type === "tag_name")
      .map((t) => t.value);

  it.each([
    ['const s = "</div>"; let x = 1;'],
    ["const s = `</div>`; let x = 1;"],
    ["// </div>\nlet x = 1;"],
    ["/* </p> */ let x = 1;"],
    ["let ok = /</.test(s); let x = 1;"],
    ["if (a </b/.x) f();"],
    ["</"],
    ["x </scripts> y </scrip> z"],
    ["a </é b"],
  ])("keeps a `</` that is not `</script` as script text in %j", (body) => {
    const src = `<script>${body}</script><p>`;
    expect(raw_of(src, "raw_script")).toEqual([body]);
    expect(names_of(src)).toEqual(["script", "script", "p"]);
  });

  it.each([
    ['a { content: "</div>"; color: red }'],
    ["/* </div> */ a { color: red }"],
    ["a::after { content: '</' }"],
    ["x </styles> y"],
  ])("keeps a `</` that is not `</style` as style text in %j", (body) => {
    const src = `<style>${body}</style><p>`;
    expect(raw_of(src, "raw_style")).toEqual([body]);
    expect(names_of(src)).toEqual(["style", "style", "p"]);
  });

  it.each([["</script >"], ["</script\n>"], ["</SCRIPT\t>"], ["</script/>"], ['</script x=">">']])(
    "ends script data at %j, as a browser does",
    (close) => {
      const src = `<script>a()${close}<p>`;
      expect(raw_of(src, "raw_script")).toEqual(["a()"]);
      expect(names_of(src).at(-1)).toBe("p");
      const last = tokens_of(src).at(-1);
      expect(last).toMatchObject({ type: "punctuation", value: ">" });
      expect(last?.end).toBe(src.length);
    },
  );

  it.each([["</style >"], ["</STYLE\n>"], ["</style/>"]])(
    "ends style data at %j, as a browser does",
    (close) => {
      const src = `<style>a {}${close}<p>`;
      expect(raw_of(src, "raw_style")).toEqual(["a {}"]);
      expect(names_of(src).at(-1)).toBe("p");
    },
  );

  // the main loop reads one char per step, so charCodeAt calls count the work.
  // doubling the input adds about twice the work of the last doubling when
  // linear, about four times when quadratic
  it.each([
    ["<script>", "a </b "],
    ["<style>", "a </b "],
  ])("work grows linearly with many `</` after %j and no closer", (open, unit) => {
    const [w400, w800, w1600] = [400, 800, 1600].map((n) =>
      char_reads(() => tokens_of(open + unit.repeat(n))),
    );
    expect((w1600 - w800) / (w800 - w400)).toBeLessThan(2.5);
  });
});

function char_reads(work: () => void): number {
  const saved = String.prototype.charCodeAt;
  let calls = 0;
  String.prototype.charCodeAt = function (this: string, index: number) {
    calls++;
    return saved.call(this, index);
  };
  try {
    work();
  } finally {
    String.prototype.charCodeAt = saved;
  }
  return calls;
}

describe("HTML grammar — `<` in text", () => {
  const pairs = (src: string) => tokens_of(src).map((t) => [t.type, t.value]);

  it("keeps `<` followed by a non-letter as text", () => {
    expect(pairs("<p>a < b</p>")).toEqual([
      ["punctuation", "<"],
      ["tag_name", "p"],
      ["punctuation", ">"],
      ["punctuation", "</"],
      ["tag_name", "p"],
      ["punctuation", ">"],
    ]);
    expect(tokens_of("x < y > z")).toEqual([]);
    expect(tokens_of("<3 <> a <= b")).toEqual([]);
  });

  it("still opens a tag after a text `<`", () => {
    expect(pairs("a <\n<br/>")).toEqual([
      ["punctuation", "<"],
      ["tag_name", "br"],
      ["punctuation", "/>"],
    ]);
  });

  it("probes the second `<` of `<<` on its own", () => {
    expect(pairs("<<p>")).toEqual([
      ["punctuation", "<<"],
      ["tag_name", "p"],
      ["punctuation", ">"],
    ]);
  });
});
