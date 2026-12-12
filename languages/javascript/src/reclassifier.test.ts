// Integration tests for the JavaScript language pipeline.
//
// These tests use the top-level `language(input)` entry point — the full
// tokenize + reclassify experience that consumers get from one call. They
// cover the positive cases the Phase 1 function-variable rule should catch
// and a set of negatives that must NOT be rewritten.

import { describe, it, expect } from "vitest";
import { make_token_view } from "@twinkleplop/core";
import { may_embed_groups, tokenize as make_language } from "./index.js";

const language = make_language();

function enrich(input) {
  const result = language(input);
  const out = [];
  for (let i = 0; i < result.tokens.length / 3; i++) {
    const start = result.tokens[i * 3 + 1];
    const end = result.tokens[i * 3 + 2];
    out.push({
      type: result.token_types[result.tokens[i * 3]],
      value: input.slice(start, end),
      start,
      end,
    });
  }
  return out;
}

function type_of(tokens, value) {
  return tokens.find((t) => t.value === value)?.type;
}

describe("JavaScript reclassifier — function-variable (positive cases)", () => {
  it("const foo = () => { }", () => {
    const tokens = enrich("const foo = () => { }");
    expect(type_of(tokens, "foo")).toBe("function");
  });

  it("const add = (a, b) => a + b", () => {
    const tokens = enrich("const add = (a, b) => a + b");
    expect(type_of(tokens, "add")).toBe("function");
    // Params inside the arrow are promoted by promote_js_parameters.
    expect(type_of(tokens, "a")).toBe("parameter");
    expect(type_of(tokens, "b")).toBe("parameter");
  });

  it("const double = x => x * 2", () => {
    const tokens = enrich("const double = x => x * 2");
    expect(type_of(tokens, "double")).toBe("function");
  });

  it("const fetchData = async () => 1", () => {
    const tokens = enrich("const fetchData = async () => 1");
    expect(type_of(tokens, "fetchData")).toBe("function");
  });

  it("const baz = function() { }", () => {
    const tokens = enrich("const baz = function() { }");
    expect(type_of(tokens, "baz")).toBe("function");
  });

  it("let baz = async function() { }", () => {
    const tokens = enrich("let baz = async function() { }");
    expect(type_of(tokens, "baz")).toBe("function");
  });

  it("var f = (a, (b, c)) => a", () => {
    const tokens = enrich("var f = (a, (b, c)) => a");
    expect(type_of(tokens, "f")).toBe("function");
  });

  it("object property with arrow value", () => {
    const tokens = enrich("const obj = { foo: (x, y) => x + y }");
    expect(type_of(tokens, "foo")).toBe("function");
  });

  it("object property with function value", () => {
    const tokens = enrich("const obj = { run: function() {} }");
    expect(type_of(tokens, "run")).toBe("function");
  });

  it("reassignment without declaration", () => {
    const tokens = enrich("foo = () => 1");
    expect(type_of(tokens, "foo")).toBe("function");
  });

  it("trivia (comment) between identifier and =", () => {
    const tokens = enrich("const foo /* wat */ = () => 1");
    expect(type_of(tokens, "foo")).toBe("function");
  });
});

describe("JavaScript reclassifier — function-variable (negative cases)", () => {
  // Names below are tagged `constant` by promote_js_const_bindings, not
  // `function` — the function-variable rule doesn't match a non-function
  // value, which is what these tests guard against. The name isn't
  // `identifier` because the const-binding pass claims it.
  it("const x = 5", () => {
    const tokens = enrich("const x = 5");
    expect(type_of(tokens, "x")).not.toBe("function");
    expect(type_of(tokens, "x")).toBe("constant");
  });

  it("const y = someCall()", () => {
    const tokens = enrich("const y = someCall()");
    expect(type_of(tokens, "y")).not.toBe("function");
    expect(type_of(tokens, "y")).toBe("constant");
    // The base grammar already marks `someCall` as function via probe mode,
    // so this is just a sanity check that the reclassifier doesn't trample.
    expect(type_of(tokens, "someCall")).toBe("function");
  });

  it("const z = a + b", () => {
    const tokens = enrich("const z = a + b");
    expect(type_of(tokens, "z")).not.toBe("function");
    expect(type_of(tokens, "z")).toBe("constant");
    // RHS identifiers are untouched — they're values, not bindings.
    expect(type_of(tokens, "a")).toBe("identifier");
    expect(type_of(tokens, "b")).toBe("identifier");
  });

  it("const zs = [1, 2, 3]", () => {
    const tokens = enrich("const zs = [1, 2, 3]");
    expect(type_of(tokens, "zs")).not.toBe("function");
    expect(type_of(tokens, "zs")).toBe("constant");
  });
});

describe("JavaScript reclassifier — property detection", () => {
  it("object literal: { key: value }", () => {
    const tokens = enrich("const o = { key: 1 }");
    expect(type_of(tokens, "key")).toBe("property");
  });

  it("object literal after comma: { a: 1, b: 2 }", () => {
    const tokens = enrich("const o = { a: 1, b: 2 }");
    expect(type_of(tokens, "a")).toBe("property");
    expect(type_of(tokens, "b")).toBe("property");
  });

  it("function param is NOT property: fn(body: any)", () => {
    const tokens = enrich("json(body: any)");
    expect(type_of(tokens, "body")).toBe("identifier");
  });

  it("ternary colon is NOT property: a ? b : c", () => {
    const tokens = enrich("x ? b : c");
    expect(type_of(tokens, "b")).toBe("identifier");
  });

  it("nested object in call: fn({a: 1})", () => {
    const tokens = enrich("fn({a: 1})");
    expect(type_of(tokens, "a")).toBe("property");
  });
});

describe("JavaScript reclassifier — class_name promoter", () => {
  it("class Foo { } — Foo becomes class_name", () => {
    const tokens = enrich("class Foo { }");
    expect(type_of(tokens, "Foo")).toBe("class_name");
  });

  it("class Foo extends Bar — both become class_name", () => {
    const tokens = enrich("class Foo extends Bar { }");
    expect(type_of(tokens, "Foo")).toBe("class_name");
    expect(type_of(tokens, "Bar")).toBe("class_name");
  });

  it("new Foo() — Foo becomes class_name (not function)", () => {
    const tokens = enrich("const e = new Foo();");
    expect(type_of(tokens, "Foo")).toBe("class_name");
  });

  it("new pkg.util.Foo() — only last segment promotes", () => {
    const tokens = enrich("const d = new pkg.util.Foo();");
    expect(type_of(tokens, "pkg")).toBe("identifier");
    expect(type_of(tokens, "util")).toBe("identifier");
    expect(type_of(tokens, "Foo")).toBe("class_name");
  });

  it("instanceof Foo — Foo becomes class_name", () => {
    const tokens = enrich("if (x instanceof Foo) { }");
    expect(type_of(tokens, "Foo")).toBe("class_name");
  });

  it("extends SuperClass works even with dotted path", () => {
    const tokens = enrich("class Foo extends pkg.Bar { }");
    expect(type_of(tokens, "pkg")).toBe("identifier");
    expect(type_of(tokens, "Bar")).toBe("class_name");
  });

  it("plain PascalCase identifier in value position stays identifier", () => {
    // free-standing PascalCase no longer auto-promotes to class_name —
    // class_name only fires from positional cues (class/new/instanceof/
    // extends/implements).
    const tokens = enrich("const x = Foo + 1;");
    expect(type_of(tokens, "Foo")).toBe("identifier");
  });

  it("camelCase identifier in value position stays identifier", () => {
    const tokens = enrich("const x = foo + 1;");
    expect(type_of(tokens, "foo")).toBe("identifier");
  });

  it("function call does not get class_name", () => {
    const tokens = enrich("const x = fn();");
    expect(type_of(tokens, "fn")).toBe("function");
  });
});

describe("JavaScript reclassifier — known limitations (documented misses)", () => {
  // These cases are where the Prism-style lookahead heuristic is known to
  // miss. They're documented here so regressions show up if the rule ever
  // tightens or loosens. Feel free to flip these expectations if you improve
  // the rule — they are NOT requirements.

  it("ternary: const foo = cond ? () => 1 : () => 2 — NOT function", () => {
    const tokens = enrich("const foo = cond ? () => 1 : () => 2");
    // Function-variable miss: we'd need to peek past `?`. The const-binding
    // pass still tags `foo` — but as `constant`, not `function`.
    expect(type_of(tokens, "foo")).not.toBe("function");
    expect(type_of(tokens, "foo")).toBe("constant");
  });
});

describe("JavaScript reclassifier — tagged template literals", () => {
  it("tokenizes html`<div>hi</div>` as HTML", () => {
    const src = "const x = html`<div>hi</div>`";
    const tokens = enrich(src);
    // The backticks stay as template (wrap_token preserved them).
    const template_toks = tokens.filter((t) => t.type === "template");
    expect(template_toks.map((t) => t.value)).toEqual(["`", "`"]);
    // The content is tokenized as HTML — we see HTML-specific token types.
    expect(tokens.some((t) => t.type === "tag_name" && t.value === "div")).toBe(true);
    // raw_template_html should NOT appear — embed_grammars replaced it.
    expect(tokens.some((t) => t.type === "raw_template_html")).toBe(false);
  });

  it("tokenizes css`color: red;` as CSS", () => {
    const src = "const s = css`color: red;`";
    const tokens = enrich(src);
    // The backticks stay as template.
    expect(tokens.filter((t) => t.type === "template").map((t) => t.value)).toEqual(["`", "`"]);
    // `color` should be tokenized as CSS (the CSS grammar tags bare names
    // outside a declaration block as `selector` — we don't care about the
    // exact CSS semantics here, just that CSS tokens are present).
    const css_tokens = tokens.filter(
      (t) => t.type === "selector" || t.type === "property" || t.type === "selector_pseudo",
    );
    expect(css_tokens.length).toBeGreaterThan(0);
    // raw_template_css should NOT appear.
    expect(tokens.some((t) => t.type === "raw_template_css")).toBe(false);
  });

  it("untagged template literals stay as `template`", () => {
    const src = "const x = `not a tag`";
    const tokens = enrich(src);
    // Full template (backticks + content) stays as one `template` token.
    expect(tokens.some((t) => t.type === "template" && t.value === "`not a tag`")).toBe(true);
  });

  it("templates tagged with unknown identifiers are left alone", () => {
    const src = "const x = foo`some content`";
    const tokens = enrich(src);
    // `foo` is still identifier, not a function-variable (doesn't match
    // the anchor value for the tagged template rule).
    expect(type_of(tokens, "foo")).toBe("identifier");
    // The template stays as one unclassified template token.
    expect(tokens.some((t) => t.type === "template" && t.value === "`some content`")).toBe(true);
  });

  it("preserves input-global positions across the splice", () => {
    const src = "const x = html`<p>hi</p>`";
    const tokens = enrich(src);
    // The `<p>` should be at its real offsets in the source.
    const lt = tokens.find((t) => t.type === "punctuation" && t.value === "<");
    expect(lt?.start).toBe(15); // Position right after the opening backtick
    // The `</p>` should be at the right offset too — find the closing
    // tag-boundary token that starts with `</`.
    const close_p = tokens.find((t) => t.type === "punctuation" && t.value === "</");
    expect(close_p).toBeDefined();
  });

  it("function-variable rule still fires around tagged templates", () => {
    // The `render` identifier is a function-variable; the `html` tagged
    // template is inside its body. Both rewrites should apply cleanly.
    const src = "const render = () => html`<p></p>`";
    const tokens = enrich(src);
    expect(type_of(tokens, "render")).toBe("function");
    expect(tokens.some((t) => t.type === "tag_name" && t.value === "p")).toBe(true);
  });
});

describe("JavaScript reclassifier — interpolated tagged templates", () => {
  it("content-position interpolation: html`<p>${name}</p>`", () => {
    const src = "const x = html`<p>${name}</p>`";
    const tokens = enrich(src);
    // Opening and closing backticks preserved as template.
    const templates = tokens.filter((t) => t.type === "template");
    expect(templates.map((t) => t.value)).toEqual(["`", "`"]);
    // Both `<p>` and `</p>` tokenized as HTML.
    expect(tokens.some((t) => t.type === "tag_name" && t.value === "p")).toBe(true);
    expect(tokens.filter((t) => t.type === "tag_name" && t.value === "p")).toHaveLength(2);
    // JS interpolation tokens preserved between chunks.
    expect(tokens.some((t) => t.type === "punctuation" && t.value === "${")).toBe(true);
    expect(type_of(tokens, "name")).toBe("identifier");
    expect(tokens.some((t) => t.type === "punctuation" && t.value === "}")).toBe(true);
  });

  // THE EXEMPLAR CASE — the attribute-position interpolation that the
  // previous per-chunk approach could not support. This test must pass.
  it('attribute-position interpolation: html`<p class="${cls}">hi</p>`', () => {
    const src = 'const x = html`<p class="${cls}">hi</p>`';
    const tokens = enrich(src);
    // Backticks preserved.
    const templates = tokens.filter((t) => t.type === "template");
    expect(templates.map((t) => t.value)).toEqual(["`", "`"]);
    // The attribute name `class` is tokenized as HTML attr-name.
    expect(type_of(tokens, "class")).toBe("attr_name");
    // The attribute value's opening and closing quotes are BOTH tokenized
    // as string — the sub-tokenizer saw a well-formed attribute value
    // thanks to virtual-source state continuity, and the resulting string
    // token was split at the hole boundary into two "-char pieces.
    const strings = tokens.filter((t) => t.type === "string");
    expect(strings).toHaveLength(2);
    expect(strings[0]).toMatchObject({ value: '"' });
    expect(strings[1]).toMatchObject({ value: '"' });
    // Between them sit the JS interpolation tokens.
    const string_positions = strings.map((t) => t.start);
    expect(string_positions[0]).toBeLessThan(string_positions[1]);
    const interpolation = tokens.filter(
      (t) => t.start > string_positions[0] && t.end <= string_positions[1],
    );
    expect(interpolation.some((t) => t.value === "${")).toBe(true);
    expect(interpolation.some((t) => t.value === "cls")).toBe(true);
    expect(interpolation.some((t) => t.value === "}")).toBe(true);
    // `hi` is plain text after the attribute value — no specific token
    // type; just verify `</p>` is tokenized as HTML.
    expect(tokens.some((t) => t.type === "punctuation" && t.value === "</")).toBe(true);
  });

  it("tag-name-position interpolation: html`<${Tag}>hi</${Tag}>`", () => {
    const src = "const x = html`<${Tag}>hi</${Tag}>`";
    const tokens = enrich(src);
    // Opening and closing HTML `<` and `>` boundary tokens preserved.
    expect(tokens.some((t) => t.type === "punctuation" && t.value === "<")).toBe(true);
    expect(tokens.some((t) => t.type === "punctuation" && t.value === "</")).toBe(true);
    // Interpolations passed through as JS. `Tag` stays as identifier —
    // no positional cue (no class/new/instanceof) places it in a class
    // position, and the convention-based PascalCase promoter is gone.
    const tag_tokens = tokens.filter((t) => t.value === "Tag");
    expect(tag_tokens).toHaveLength(2);
    expect(tag_tokens.every((t) => t.type === "identifier")).toBe(true);
  });

  it("multiple interpolations: html`<p>${a}<br>${b}</p>`", () => {
    const src = "const x = html`<p>${a}<br>${b}</p>`";
    const tokens = enrich(src);
    // Two interpolations preserved.
    const interpolation_starts = tokens.filter((t) => t.value === "${");
    expect(interpolation_starts).toHaveLength(2);
    const interpolation_ends = tokens.filter((t) => t.type === "punctuation" && t.value === "}");
    expect(interpolation_ends).toHaveLength(2);
    // All three HTML tags tokenized: <p>, <br>, </p>.
    const tag_names = tokens.filter((t) => t.type === "tag_name");
    const tag_name_values = tag_names.map((t) => t.value);
    expect(tag_name_values).toContain("p");
    expect(tag_name_values).toContain("br");
  });

  it("nested-brace interpolation: html`<p>${fn({ a: 1 })}</p>`", () => {
    // The JS grammar tracks brace depth inside interpolations via pushed
    // states, so `${fn({ a: 1 })}` correctly closes the interpolation at
    // the OUTER `}` — not the inner one — even though there's an object
    // literal inside the function call.
    const src = "const x = html`<p>${fn({ a: 1 })}</p>`";
    const tokens = enrich(src);
    expect(tokens.filter((t) => t.type === "template")).toHaveLength(2);
    expect(tokens.filter((t) => t.type === "tag_name" && t.value === "p")).toHaveLength(2);
    expect(type_of(tokens, "fn")).toBe("function");
    expect(type_of(tokens, "a")).toBe("property");
    expect(type_of(tokens, "1")).toBe("number");
  });

  it("css-tagged template with interpolation: css`color: ${c}; margin: 0;`", () => {
    const src = "const s = css`color: ${c}; margin: 0;`";
    const tokens = enrich(src);
    // Two backticks preserved.
    expect(tokens.filter((t) => t.type === "template")).toHaveLength(2);
    // CSS tokens present (color/margin are selectors in this context
    // because the CSS grammar treats bare names outside `{}` as selectors).
    expect(tokens.some((t) => t.type === "selector" && t.value === "color")).toBe(true);
    expect(tokens.some((t) => t.type === "selector" && t.value === "margin")).toBe(true);
    // JS interpolation preserved.
    expect(type_of(tokens, "c")).toBe("identifier");
    expect(tokens.some((t) => t.value === "${")).toBe(true);
  });

  it("interpolation positions are globally correct", () => {
    const src = "const x = html`<p>${name}</p>`";
    const tokens = enrich(src);
    // `name` in the source is at offset 20.
    const name_tok = tokens.find((t) => t.value === "name");
    expect(name_tok?.start).toBe(20);
    // The closing backtick is at the final position of the source.
    const templates = tokens.filter((t) => t.type === "template");
    expect(templates[templates.length - 1].start).toBe(src.length - 1);
  });

  it("malformed tagged template (unterminated) leaves tokens untouched", () => {
    // Unterminated template — no closing backtick. The scanner should
    // bail and the `template` token stays as-is.
    const src = "const x = html`<p>";
    const tokens = enrich(src);
    // No HTML tag-name tokens — the scan bailed out.
    expect(tokens.some((t) => t.type === "tag_name")).toBe(false);
  });

  // THE NESTED TAGGED TEMPLATE REGRESSION GUARD.
  //
  // `` html`<style>${css`body { color: red; }`}</style>` `` has TWO tagged
  // templates — an outer `html` that contains a `css` nested inside an
  // interpolation hole of the outer template. The first scan pass finds
  // only the outer one and advances past the whole group, so the inner
  // `css` template sits untouched in the hole. embed_interleaved iterates
  // until stable, so a second pass picks up the inner template and the
  // CSS sub-language tokenizes `body { color: red; }`.
  it("nested tagged templates compose: html`<style>${css`...`}</style>`", () => {
    const src = "const page = html`<style>${css`body { color: red; }`}</style>`";
    const tokens = enrich(src);
    // Outer HTML tag-name for style is present.
    expect(tokens.some((t) => t.type === "tag_name" && t.value === "style")).toBe(true);
    // The inner CSS is tokenized — `body` as selector, `color` as property.
    expect(type_of(tokens, "body")).toBe("selector");
    expect(type_of(tokens, "color")).toBe("property");
    // `red` is emitted as an identifier (CSS named color) by the CSS grammar.
    expect(type_of(tokens, "red")).toBe("identifier");
    // The inner `css` identifier has been consumed by the inner group,
    // so no leftover raw template body shows up as a plain `template`
    // token spanning the CSS source text.
    expect(
      tokens.some(
        (t) => t.type === "template" && t.value.includes("body") && t.value.includes("color"),
      ),
    ).toBe(false);
  });
});

describe("JavaScript reclassifier — class field exclusion", () => {
  // the bug: `class C { name: T = value; }` would otherwise rewrite `name`
  // to property because it's preceded by `{` and followed by `:`. the
  // type-annotation rule didn't catch it (`: id =` doesn't end in `;`).
  // the new exclusion rule's lookbehind matches the actual `class IDENT
  // [extends IDENT] {` header sequence, so it's precise.

  it("first class field with a default value stays as identifier", () => {
    const tokens = enrich("class Foo { bar: T = 1; }");
    expect(type_of(tokens, "bar")).toBe("identifier");
  });

  it("works with extends in the class header", () => {
    const tokens = enrich("class Foo extends Bar { baz: T = 2; }");
    expect(type_of(tokens, "baz")).toBe("identifier");
  });

  it("works with a class-member modifier between { and the field name", () => {
    const tokens = enrich(`class Foo { static name: T = "x"; }`);
    expect(type_of(tokens, "name")).toBe("identifier");
  });

  it("regression: destructure-with-default keeps the key as property", () => {
    const tokens = enrich("let { a: b = c } = obj;");
    expect(type_of(tokens, "a")).toBe("property");
  });

  it("regression: object literal with assignment value keeps the key as property", () => {
    const tokens = enrich("let obj = { a: b = 1 };");
    expect(type_of(tokens, "a")).toBe("property");
  });

  it("regression: regular object literal property classification still works", () => {
    const tokens = enrich("let obj = { a: b, c: d };");
    expect(type_of(tokens, "a")).toBe("property");
    expect(type_of(tokens, "c")).toBe("property");
  });

  it("regression: class field with no default still classifies as identifier", () => {
    const tokens = enrich("class Foo { bar: T; }");
    expect(type_of(tokens, "bar")).toBe("identifier");
  });

  it("regression: subsequent class fields (after ;) stay as identifier", () => {
    const tokens = enrich("class C { x; y: T = 5; z = 6; w: T = 7; }");
    expect(type_of(tokens, "y")).toBe("identifier");
    expect(type_of(tokens, "z")).toBe("identifier");
    expect(type_of(tokens, "w")).toBe("identifier");
  });

  it("methods continue to classify as function", () => {
    const tokens = enrich("class Foo { bar: T = 1; method() { return 1; } }");
    expect(type_of(tokens, "bar")).toBe("identifier");
    expect(type_of(tokens, "method")).toBe("function");
  });
});

describe("JavaScript reclassifier — constant promotion", () => {
  function tokens_of(input, options) {
    const result = make_language(options)(input);
    const out = [];
    for (let i = 0; i < result.tokens.length / 3; i++) {
      out.push({
        type: result.token_types[result.tokens[i * 3]],
        value: input.slice(result.tokens[i * 3 + 1], result.tokens[i * 3 + 2]),
      });
    }
    return out;
  }
  const pick = (tokens, value) => tokens.find((t) => t.value === value)?.type;

  it("multi-char UPPER_SNAKE_CASE names promote to constant", () => {
    const tokens = tokens_of("const MAX_SIZE = 100; const PI = 3.14;");
    expect(pick(tokens, "MAX_SIZE")).toBe("constant");
    expect(pick(tokens, "PI")).toBe("constant");
  });

  // Any const binding is tagged `constant` by promote_js_const_bindings,
  // regardless of casing. This is a deliberate choice: JS `const` is an
  // immutable binding, and users asked for the signal even though the
  // reference can still be mutated if it holds a mutable value.
  it("single uppercase char const: X becomes constant", () => {
    const tokens = tokens_of("const X = 1;");
    expect(pick(tokens, "X")).toBe("constant");
  });

  it("PascalCase const name becomes constant (overrides pascal_case)", () => {
    const tokens = tokens_of("const MaxSize = 100;");
    expect(pick(tokens, "MaxSize")).toBe("constant");
  });

  it("lowercase const name becomes constant", () => {
    const tokens = tokens_of("const max_size = 100;");
    expect(pick(tokens, "max_size")).toBe("constant");
  });

  it("underscore-prefixed const name becomes constant", () => {
    const tokens = tokens_of("const _MAX = 1;");
    expect(pick(tokens, "_MAX")).toBe("constant");
  });

  it("fidelity='low' leaves UPPER_SNAKE_CASE as identifier", () => {
    const tokens = tokens_of("const MAX_SIZE = 100;", { fidelity: "low" });
    expect(pick(tokens, "MAX_SIZE")).toBe("identifier");
  });

  it("fidelity allowlist excluding 'constant' leaves as identifier", () => {
    const tokens = tokens_of("const MAX_SIZE = 100;", {
      fidelity: ["function"],
    });
    expect(pick(tokens, "MAX_SIZE")).toBe("identifier");
  });

  it("fidelity allowlist including 'constant' promotes", () => {
    const tokens = tokens_of("const MAX_SIZE = 100;", {
      fidelity: ["constant"],
    });
    expect(pick(tokens, "MAX_SIZE")).toBe("constant");
  });
});

describe("JavaScript reclassifier — free-standing PascalCase stays identifier", () => {
  // class_name promotion is positional only (class/new/instanceof/
  // extends/implements). free-standing PascalCase references in value
  // position get no special treatment — they stay as `identifier`.
  function tokens_of(input, options) {
    const result = make_language(options)(input);
    const out = [];
    for (let i = 0; i < result.tokens.length / 3; i++) {
      out.push({
        type: result.token_types[result.tokens[i * 3]],
        value: input.slice(result.tokens[i * 3 + 1], result.tokens[i * 3 + 2]),
      });
    }
    return out;
  }
  const pick = (tokens, value) => tokens.find((t) => t.value === value)?.type;

  it("free-standing PascalCase stays identifier", () => {
    const tokens = tokens_of("const x = Foo.bar;");
    expect(pick(tokens, "Foo")).toBe("identifier");
  });

  it("positional `new Foo()` still becomes class_name", () => {
    const tokens = tokens_of("new Widget();");
    expect(pick(tokens, "Widget")).toBe("class_name");
  });

  it("camelCase stays as identifier", () => {
    const tokens = tokens_of("const x = fooBar;");
    expect(pick(tokens, "fooBar")).toBe("identifier");
  });

  it("call-site PascalCase is `function` (grammar identifier_probe)", () => {
    const tokens = tokens_of("const x = Foo();");
    expect(pick(tokens, "Foo")).toBe("function");
  });

  it("UPPER_SNAKE does not collide (constant wins)", () => {
    const tokens = tokens_of("const MAX_X = 1;");
    expect(pick(tokens, "MAX_X")).toBe("constant");
  });
});

describe("JavaScript reclassifier — namespace promotion", () => {
  function tokens_of(input, options) {
    const result = make_language(options)(input);
    const out = [];
    for (let i = 0; i < result.tokens.length / 3; i++) {
      out.push({
        type: result.token_types[result.tokens[i * 3]],
        value: input.slice(result.tokens[i * 3 + 1], result.tokens[i * 3 + 2]),
      });
    }
    return out;
  }
  const pick = (tokens, value) => tokens.find((t) => t.value === value)?.type;

  it("`import * as X from ...` promotes X to namespace", () => {
    const tokens = tokens_of('import * as React from "react";');
    expect(pick(tokens, "React")).toBe("namespace");
  });

  it("default import stays as identifier — not namespace", () => {
    // No `* as` pattern, so namespace promoter doesn't fire. without
    // a positional cue (no `new`, `extends`, etc.) the binding stays
    // as a plain identifier.
    const tokens = tokens_of('import React from "react";');
    expect(pick(tokens, "React")).toBe("identifier");
  });

  it("named imports `{ X }` stay as identifier (the binding is a value)", () => {
    const tokens = tokens_of('import { useState } from "react";');
    expect(pick(tokens, "useState")).toBe("identifier");
  });

  it("fidelity='low' leaves X as identifier", () => {
    const tokens = tokens_of('import * as React from "react";', {
      fidelity: "low",
    });
    expect(pick(tokens, "React")).toBe("identifier");
  });

  it("`import def, * as X` promotes X after a default binding", () => {
    const tokens = tokens_of('import def, * as ns from "x";');
    expect(pick(tokens, "def")).toBe("identifier");
    expect(pick(tokens, "ns")).toBe("namespace");
  });
});

describe("JavaScript reclassifier: stars", () => {
  function stars_of(input, options) {
    const result = make_language(options)(input);
    const out = [];
    for (let i = 0; i < result.tokens.length / 3; i++) {
      if (input.slice(result.tokens[i * 3 + 1], result.tokens[i * 3 + 2]) === "*") {
        out.push(result.token_types[result.tokens[i * 3]]);
      }
    }
    return out;
  }

  it.each([
    "import * as utils from './utils.js';",
    "import def, * as ns from 'x';",
    "export * from './x.js';",
    "export * as ns from './x.js';",
    "import /* a */ * /* b */ as ns from 'x';",
  ])("%s tags the star `constant`", (input) => {
    expect(stars_of(input)).toEqual(["constant"]);
  });

  it.each(["const n = a * b;", "export default a * b;", "export const n = a * b;"])(
    "%s leaves multiplication an operator",
    (input) => {
      expect(stars_of(input)).toEqual(["operator"]);
    },
  );

  it("gates with `constant` fidelity", () => {
    const input = "import * as utils from './utils.js';";
    expect(stars_of(input, { fidelity: "low" })).toEqual(["operator"]);
    expect(stars_of(input, { fidelity: ["namespace"] })).toEqual(["operator"]);
    expect(stars_of(input, { fidelity: ["constant"] })).toEqual(["constant"]);
  });

  it.each([
    ["function* g() {}", ["keyword"]],
    ["async function *g() {}", ["keyword"]],
    ["const g = function /* c */ * () {};", ["keyword"]],
    [
      "function* g() { yield* inner(); yield *x; yield 2 * 3; }",
      ["keyword", "keyword", "keyword", "operator"],
    ],
    [
      "class A { *m() {} static *s() {} async *a() {} static async *b() {} }",
      ["keyword", "keyword", "keyword", "keyword"],
    ],
    [
      "class A { *[Symbol.iterator]() {} *default() {} x = a * b; }",
      ["keyword", "keyword", "operator"],
    ],
    [
      "const o = { *m() {}, async *a() {}, x: b * c(d), *[k]() {} };",
      ["keyword", "keyword", "operator", "keyword"],
    ],
  ])("%s tags generator stars `keyword`", (input, expected) => {
    expect(stars_of(input)).toEqual(expected);
  });

  it.each(["a\n*b();", "const o = { y: b\n* c };", "[a, b * c]; f(a, b * c);"])(
    "%j leaves a continued multiplication an operator",
    (input) => {
      expect(stars_of(input).every((t) => t === "operator")).toBe(true);
    },
  );

  it("keeps generator stars at fidelity='low'", () => {
    expect(stars_of("function* g() { yield* inner(); }", { fidelity: "low" })).toEqual([
      "keyword",
      "keyword",
    ]);
  });
});

describe("JavaScript reclassifier — parameter promotion", () => {
  function tokens_of(input, options) {
    const result = make_language(options)(input);
    const out = [];
    for (let i = 0; i < result.tokens.length / 3; i++) {
      out.push({
        type: result.token_types[result.tokens[i * 3]],
        value: input.slice(result.tokens[i * 3 + 1], result.tokens[i * 3 + 2]),
      });
    }
    return out;
  }
  const pick = (tokens, value) => tokens.find((t) => t.value === value)?.type;

  it("named function declaration params promote", () => {
    const tokens = tokens_of("function add(x, y) { return x + y; }");
    expect(pick(tokens, "x")).toBe("parameter");
    expect(pick(tokens, "y")).toBe("parameter");
  });

  it("anonymous function expression params promote", () => {
    const tokens = tokens_of("const f = function(a, b) { return a; };");
    expect(pick(tokens, "a")).toBe("parameter");
    expect(pick(tokens, "b")).toBe("parameter");
  });

  it("default values keep the name as parameter", () => {
    const tokens = tokens_of("function f(x = 1, y = 2) { }");
    expect(pick(tokens, "x")).toBe("parameter");
    expect(pick(tokens, "y")).toBe("parameter");
  });

  it("rest parameters promote", () => {
    const tokens = tokens_of("function f(a, ...rest) { }");
    expect(pick(tokens, "a")).toBe("parameter");
    expect(pick(tokens, "rest")).toBe("parameter");
  });

  it("arrow function with paren param list promotes", () => {
    const tokens = tokens_of("const f = (x, y) => x + y;");
    expect(pick(tokens, "x")).toBe("parameter");
    expect(pick(tokens, "y")).toBe("parameter");
  });

  it("single-identifier arrow promotes the binding", () => {
    const tokens = tokens_of("const f = x => x + 1;");
    expect(pick(tokens, "x")).toBe("parameter");
  });

  it("inline arrow inside a call promotes params", () => {
    const tokens = tokens_of("arr.map((item, i) => item + i);");
    expect(pick(tokens, "item")).toBe("parameter");
    expect(pick(tokens, "i")).toBe("parameter");
  });

  it("inline single-ident arrow promotes binding", () => {
    const tokens = tokens_of("arr.map(x => x * 2);");
    expect(pick(tokens, "x")).toBe("parameter");
  });

  it("async arrow promotes params", () => {
    const tokens = tokens_of("const f = async (a, b) => a + b;");
    expect(pick(tokens, "a")).toBe("parameter");
    expect(pick(tokens, "b")).toBe("parameter");
  });

  it("class method params promote", () => {
    const tokens = tokens_of("class C { m(a, b) { return a + b; } }");
    expect(pick(tokens, "a")).toBe("parameter");
    expect(pick(tokens, "b")).toBe("parameter");
  });

  it("class getter / setter params promote", () => {
    const tokens = tokens_of("class C { get p() { return 1; } set p(v) { } }");
    expect(pick(tokens, "v")).toBe("parameter");
  });

  it("generator method params promote", () => {
    const tokens = tokens_of("class C { *gen(a, b) { yield a; yield b; } }");
    expect(pick(tokens, "a")).toBe("parameter");
    expect(pick(tokens, "b")).toBe("parameter");
  });

  it("object method shorthand params promote", () => {
    const tokens = tokens_of("const o = { run(x, y) { return x + y; } };");
    expect(pick(tokens, "x")).toBe("parameter");
    expect(pick(tokens, "y")).toBe("parameter");
  });

  it("object arrow-value shorthand params promote", () => {
    const tokens = tokens_of("const o = { run: (x, y) => x + y };");
    expect(pick(tokens, "x")).toBe("parameter");
    expect(pick(tokens, "y")).toBe("parameter");
  });

  it("grouped expression is NOT mistaken for arrow params", () => {
    // `(a, b)` without a following `=>` is a comma expression. the
    // identifiers must stay as-is (identifier in this case).
    const tokens = tokens_of("const z = (a, b);");
    expect(pick(tokens, "a")).toBe("identifier");
    expect(pick(tokens, "b")).toBe("identifier");
  });

  it("call-site arguments stay as identifier", () => {
    const tokens = tokens_of("add(a, b);");
    expect(pick(tokens, "a")).toBe("identifier");
    expect(pick(tokens, "b")).toBe("identifier");
  });

  it("fidelity='low' leaves params as identifier", () => {
    const tokens = tokens_of("function f(x, y) { }", { fidelity: "low" });
    expect(pick(tokens, "x")).toBe("identifier");
    expect(pick(tokens, "y")).toBe("identifier");
  });
});

describe("JavaScript reclassifier — const binding promotion", () => {
  function tokens_of(input, options) {
    const result = make_language(options)(input);
    const out = [];
    for (let i = 0; i < result.tokens.length / 3; i++) {
      out.push({
        type: result.token_types[result.tokens[i * 3]],
        value: input.slice(result.tokens[i * 3 + 1], result.tokens[i * 3 + 2]),
      });
    }
    return out;
  }
  const pick = (tokens, value) => tokens.find((t) => t.value === value)?.type;

  it("simple const binding promotes to constant", () => {
    const tokens = tokens_of("const x = 1;");
    expect(pick(tokens, "x")).toBe("constant");
  });

  it("multiple comma-separated const bindings all promote", () => {
    const tokens = tokens_of("const a = 1, b = 2, c;");
    expect(pick(tokens, "a")).toBe("constant");
    expect(pick(tokens, "b")).toBe("constant");
    expect(pick(tokens, "c")).toBe("constant");
  });

  it("function-valued const stays as function (fn_var wins)", () => {
    const tokens = tokens_of("const f = () => 1;");
    expect(pick(tokens, "f")).toBe("function");
  });

  it("object destructuring: shorthand bindings are constant", () => {
    const tokens = tokens_of("const { a, b } = obj;");
    expect(pick(tokens, "a")).toBe("constant");
    expect(pick(tokens, "b")).toBe("constant");
  });

  it("object destructuring with renaming: target is the binding, source isn't tagged", () => {
    const tokens = tokens_of("const { src: dst } = obj;");
    expect(pick(tokens, "dst")).toBe("constant");
    // `src` is the source-side property key. claim_property_scope emits a
    // property claim for it, so it becomes `property`.
    expect(pick(tokens, "src")).toBe("property");
  });

  it("object destructuring with defaults: binding is constant", () => {
    const tokens = tokens_of("const { a = 5, b: c = 6 } = obj;");
    expect(pick(tokens, "a")).toBe("constant");
    expect(pick(tokens, "c")).toBe("constant");
  });

  it("object destructuring with rest: rest binding is constant", () => {
    const tokens = tokens_of("const { a, ...rest } = obj;");
    expect(pick(tokens, "a")).toBe("constant");
    expect(pick(tokens, "rest")).toBe("constant");
  });

  it("array destructuring: bindings are constant", () => {
    const tokens = tokens_of("const [a, b, ...r] = arr;");
    expect(pick(tokens, "a")).toBe("constant");
    expect(pick(tokens, "b")).toBe("constant");
    expect(pick(tokens, "r")).toBe("constant");
  });

  it("nested destructuring promotes inner bindings", () => {
    const tokens = tokens_of("const { a: [b, c] } = o;");
    expect(pick(tokens, "b")).toBe("constant");
    expect(pick(tokens, "c")).toBe("constant");
  });

  it("TS type annotation doesn't tag type names as constant", () => {
    const tokens = tokens_of("const x: number = 1;");
    expect(pick(tokens, "x")).toBe("constant");
    expect(pick(tokens, "number")).not.toBe("constant");
  });

  it("for-of const binding promotes", () => {
    const tokens = tokens_of("for (const item of items) { use(item); }");
    expect(pick(tokens, "item")).toBe("constant");
  });

  it("let bindings are NOT promoted (only const)", () => {
    const tokens = tokens_of("let x = 1;");
    expect(pick(tokens, "x")).toBe("identifier");
  });

  it("var bindings are NOT promoted (only const)", () => {
    const tokens = tokens_of("var x = 1;");
    expect(pick(tokens, "x")).toBe("identifier");
  });

  it("RHS identifiers are not mistaken for bindings", () => {
    const tokens = tokens_of("const z = a + b;");
    expect(pick(tokens, "z")).toBe("constant");
    expect(pick(tokens, "a")).toBe("identifier");
    expect(pick(tokens, "b")).toBe("identifier");
  });

  it("fidelity='low' leaves const bindings as identifier", () => {
    const tokens = tokens_of("const x = 1;", { fidelity: "low" });
    expect(pick(tokens, "x")).toBe("identifier");
  });

  it("fidelity allowlist excluding 'constant' leaves as identifier", () => {
    const tokens = tokens_of("const x = 1;", { fidelity: ["function"] });
    expect(pick(tokens, "x")).toBe("identifier");
  });

  it("fidelity allowlist including 'constant' promotes", () => {
    const tokens = tokens_of("const x = 1;", { fidelity: ["constant"] });
    expect(pick(tokens, "x")).toBe("constant");
  });

  it("a declaration without a `;` still ends at the next const", () => {
    const tokens = tokens_of("const a = 'x'\nconst b = 1, c = 2\nconst d");
    expect(["a", "b", "c", "d"].map((name) => pick(tokens, name))).toEqual(
      Array(4).fill("constant"),
    );
  });

  // every pass reads tokens through a TokenView, so its calls count the
  // whole pipeline's work, not just the const pass. doubling the lines adds
  // about twice the work of the last doubling when linear, about four times
  // when quadratic
  it.each([["const a = 'x'\n"], ["const a = 1\n"], ["const a = 'x\n"]])(
    "pipeline work grows linearly with lines of %j and no `;`",
    (line) => {
      const run = make_language();
      const [w400, w800, w1600] = [400, 800, 1600].map((n) =>
        pipeline_view_calls(() => run(line.repeat(n))),
      );
      expect((w1600 - w800) / (w800 - w400)).toBeLessThan(2.5);
    },
  );
});

function pipeline_view_calls(work) {
  const proto = Object.getPrototypeOf(make_token_view("", new Uint32Array(0), []));
  const names = Object.getOwnPropertyNames(proto).filter((name) => name !== "constructor");
  const saved = names.map((name) => proto[name]);
  let calls = 0;
  names.forEach((name, i) => {
    proto[name] = function (...args) {
      calls++;
      return saved[i].apply(this, args);
    };
  });
  try {
    work();
  } finally {
    names.forEach((name, i) => {
      proto[name] = saved[i];
    });
  }
  return calls;
}

describe("JavaScript reclassifier — property colon as punctuation", () => {
  function tokens_of(input, options) {
    const result = make_language(options)(input);
    const out = [];
    for (let i = 0; i < result.tokens.length / 3; i++) {
      out.push({
        type: result.token_types[result.tokens[i * 3]],
        value: input.slice(result.tokens[i * 3 + 1], result.tokens[i * 3 + 2]),
        start: result.tokens[i * 3 + 1],
      });
    }
    return out;
  }

  it("object-literal property separator `:` is punctuation", () => {
    const tokens = tokens_of("const o = { foo: 1 };");
    const colon = tokens.find((t) => t.value === ":");
    expect(colon?.type).toBe("punctuation");
  });

  it("ternary `:` is punctuation (separator, not operator)", () => {
    const tokens = tokens_of("const x = a ? b : c;");
    const colon = tokens.find((t) => t.value === ":");
    expect(colon?.type).toBe("punctuation");
  });

  it("TS type annotation `:` is punctuation", () => {
    const tokens = tokens_of("function f(x: number) {}");
    const colons = tokens.filter((t) => t.value === ":");
    expect(colons.length).toBeGreaterThan(0);
    for (const c of colons) {
      expect(c.type).toBe("punctuation");
    }
  });

  it("labeled statement `:` is punctuation", () => {
    const tokens = tokens_of("label: for (;;) { break label; }");
    const colon = tokens.find((t) => t.value === ":");
    expect(colon?.type).toBe("punctuation");
  });

  it("multiple object properties each get punctuation colons", () => {
    const tokens = tokens_of("const o = { a: 1, b: 2 };");
    const colons = tokens.filter((t) => t.value === ":");
    expect(colons).toHaveLength(2);
    for (const c of colons) {
      expect(c.type).toBe("punctuation");
    }
  });
});

describe("JavaScript reclassifier — export * as namespace", () => {
  function tokens_of(input, options) {
    const result = make_language(options)(input);
    const out = [];
    for (let i = 0; i < result.tokens.length / 3; i++) {
      out.push({
        type: result.token_types[result.tokens[i * 3]],
        value: input.slice(result.tokens[i * 3 + 1], result.tokens[i * 3 + 2]),
      });
    }
    return out;
  }
  const pick = (tokens, value) => tokens.find((t) => t.value === value)?.type;

  it("`export * as X from ...` promotes X to namespace", () => {
    const tokens = tokens_of('export * as utils from "./utils";');
    expect(pick(tokens, "utils")).toBe("namespace");
  });

  it("`export * from ...` (no alias) doesn't promote", () => {
    // no binding to tag.
    const tokens = tokens_of('export * from "./utils";');
    // just assert no crash and `export` is still keyword.
    expect(pick(tokens, "export")).toBe("keyword");
  });

  it("fidelity='low' leaves export binding as identifier", () => {
    const tokens = tokens_of('export * as utils from "./utils";', {
      fidelity: "low",
    });
    expect(pick(tokens, "utils")).toBe("identifier");
  });
});

describe("JavaScript regex after a control-statement head", () => {
  const regexes = (src) =>
    enrich(src)
      .filter((t) => t.type === "regex")
      .map((t) => t.value);

  it("a slash after the head of if, while, for and with opens a regex", () => {
    const tokens = enrich("if (x) /foo/.test(y);");
    expect(type_of(tokens, "/foo/")).toBe("regex");
    expect(type_of(tokens, "test")).toBe("function");
    expect(regexes("while (i--) /a/g.exec(s);")).toEqual(["/a/g"]);
    expect(regexes("for (const k of ks) /^_/.test(k);")).toEqual(["/^_/"]);
    expect(regexes("with (o) /re/.test(p);")).toEqual(["/re/"]);
  });

  it("the head is matched through calls and groups", () => {
    expect(regexes("if (f(a, (b)) / 2 > (c + d) / 3) /re/.test(e);")).toEqual(["/re/"]);
    expect(regexes("if (/[)]/.test(a)) /re/.test(b);")).toEqual(["/[)]/", "/re/"]);
  });

  it("a slash after a call or a group still divides", () => {
    expect(regexes("x = f(a) / 2 / b;")).toEqual([]);
    expect(regexes("x = (a) / 2 / b;")).toEqual([]);
    expect(regexes("if (a) (b) / 2 / c;")).toEqual([]);
    expect(regexes("if (a) b = (c) / 2 / d;")).toEqual([]);
  });
});

describe("JavaScript regex after a value", () => {
  const regexes = (src) =>
    enrich(src)
      .filter((t) => t.type === "regex")
      .map((t) => t.value);

  // the regexes each line must read, and no other
  const cases = [
    ['x = "a" / 2 / b;', []],
    ["x = 'a' / 2 / b;", []],
    ["x = `a` / 2 / b;", []],
    ["x = /a/ / 2 / b;", ["/a/"]],
    ["x = /a/g / 2 / b;", ["/a/g"]],
    ['f(a, "b" / 2 / c);', []],
    ["f(/a/ / 2 / b);", ["/a/"]],
    ['x = `${"a" / 2 / b}`;', []],
    ["x = `${/a/ / 2 / b}`;", ["/a/"]],
    ['if ("a" / 2 / b) c;', []],
    ["if (/a/ / 2 / b) c;", ["/a/"]],
    ["x = of / 2 / b;", []],
    ["f(of / 2 / b);", []],
    ["for (const x of /a/g.exec(s)) y;", ["/a/g"]],
    ["for (const of of /a/g.exec(s)) y;", ["/a/g"]],
    ["if (() => { if (a) /b/.test(s); }) /c/.test(s);", ["/b/", "/c/"]],
    ["if (() => { for (const x of /b/g.exec(s)); }) c;", ["/b/g"]],
    ['x = "a"; /b/.test(s);', ["/b/"]],
    ['x = ["a", /b/];', ["/b/"]],
    ['f("a", /b/);', ["/b/"]],
    ["x = a / /b/.source;", ["/b/"]],
    ["x = `${a}` + /b/.source;", ["/b/"]],
    ["x = `${0x1f / 2 / b}`;", []],
    ["x = `${.5 / 2 / b}`;", []],
    ["x = /=/.test(s);", ["/=/"]],
    ["x = a/* c */ / 2 / b;", []],
    ["x = é / 2 / b;", []],
    ["f(((x) => /b/.test(x)), (c - 1) / 2 / d);", ["/b/"]],
    ["if (() => { {} /b/.test(s); }) c;", ["/b/"]],
    ["x = a // c\nfor (const of of /b/g.exec(s)) y;", ["/b/g"]],
    ["f(0x1f / 2 / b);", []],
    ["f(0b1 / 2 / b);", []],
    ["f((/;/.source) / 2);", ["/;/"]],
    ['x = `${() => { x = "a"\n{}\n/b/.test(s); }}`;', ["/b/"]],
    ["x = `${() => { x = a // c\n{}\n/b/.test(s); }}`;", ["/b/"]],
    ["x = `${function () {} / 2 / b}`;", []],
    ["f((() => { if (a) /b/.test(s); }), (c) / 2 / d);", ["/b/"]],
  ];

  it("a slash after a string, template or regex divides", () => {
    expect(cases.map(([src]) => [src, regexes(src)])).toEqual(cases);
  });

  it("of is a name outside a for head", () => {
    expect(type_of(enrich("x = of / 2;"), "of")).toBe("identifier");
    expect(type_of(enrich("for (const x of xs) y;"), "of")).toBe("keyword");
  });

  // the spaces and line breaks of JavaScript outside ascii
  const SPACES = [
    "\u00a0",
    "\ufeff",
    "\u1680",
    "\u2000",
    "\u200a",
    "\u202f",
    "\u205f",
    "\u3000",
    "\u2028",
    "\u2029",
  ];

  it("a space or line break outside ascii is not part of a name", () => {
    const kind = (src, word) => type_of(enrich(src), word);
    const read = (sp) => [
      kind(`${sp}import x from 'y';`, "import"),
      kind(`return${sp}x;`, "return"),
      regexes(`x${sp}=${sp}/a/g.test(s);`),
    ];
    expect(SPACES.map(read)).toEqual(SPACES.map(() => ["keyword", "keyword", ["/a/g"]]));
  });

  it("a tab, vertical tab, form feed or space or line break outside ascii reads as a space between tokens", () => {
    const kind = (src, word) => type_of(enrich(src), word);
    const read = (sp) => [
      kind(`for${sp}(const x of y) {}`, "of"),
      regexes(`for${sp}(x of /a/.x) {}`),
      regexes(`if${sp}(a)${sp}/b/.test(s);`),
      regexes(`while${sp}(a)${sp}/b/.test(s);`),
      regexes(`f(a${sp}, /b/);`),
    ];
    const spaces = ["\t", "\v", "\f", ...SPACES];
    expect(spaces.map(read)).toEqual(
      spaces.map(() => ["keyword", ["/a/"], ["/b/"], ["/b/"], ["/b/"]]),
    );
  });
});

describe("JavaScript keywords and names around a regex", () => {
  const kind = (src, word) => type_of(enrich(src), word);

  // each line, a word in it and the kind that word must read as
  const cases = [
    ["{{while(/x/ / 2)1}}", "while", "keyword"],
    ["{ { while (a) b; } }", "while", "keyword"],
    ["if (a) { { for (;;) b; } }", "for", "keyword"],
    ["f(class { m() {} });\nif (a) { while (b) c; }", "while", "keyword"],
    ["switch (class {}) { case (1): break; }", "case", "keyword"],
    ["x = `${{ a: 1 }.a}`;", "a", "property"],
    ["x = { while(a) {} };", "while", "function"],
    ["f(/a/, async);", "async", "identifier"],
    ["x = async > {};", "async", "identifier"],
    ["x = async / 2;", "async", "identifier"],
    ["x = [async];", "async", "identifier"],
    ["async function f() {}", "async", "keyword"],
    ["const f = async (x) => x;", "async", "keyword"],
    ["const f = async x => x;", "async", "keyword"],
    ["class A { async *g() {} }", "async", "keyword"],
    ["class A { async [k]() {} }", "async", "keyword"],
    ["class A { async #m() {} }", "async", "keyword"],
    ["{ { static(a); } }", "static", "function"],
    ["f(a, static);", "static", "identifier"],
    ["class A { static { } }", "static", "keyword"],
    ["class A { static [k] = 1; }", "static", "keyword"],
    ["class A { static() {} }", "static", "function"],
    ["{}{if(a){}}", "if", "keyword"],
    ["[]\n{if(a){}}", "if", "keyword"],
    ["if (a > /=/.test(s)) b;", "/=/", "regex"],
    ["x = `${a > /=/.test(s)}`;", "/=/", "regex"],
    ["x = `${of /= 2}`;", "/=", "operator"],
    ["if (of /= 2) b;", "/=", "operator"],
    ["f(let);", "let", "identifier"],
    ["x = get.y;", "get", "identifier"],
    ["if (a < of) b;", "of", "identifier"],
    ["let [a] = b;", "let", "keyword"],
    ["for (const x of [1]) y;", "of", "keyword"],
  ];

  it("reads each word by what follows it", () => {
    expect(cases.map(([src, word]) => [src, word, kind(src, word)])).toEqual(cases);
  });
});

describe("JavaScript a slash after an object literal in a control head", () => {
  const regexes = (src) =>
    enrich(src)
      .filter((t) => t.type === "regex")
      .map((t) => t.value);

  // the regexes each line must read, and no other
  const cases = [
    ["if ({ b: c } / d) { x = 1; }", []],
    ["if (a & { b: c } / d) { x = 1; }", []],
    ["while (a & { b: c } /d) { x = 1; }", []],
    ["while (f({ b: 1 } / d)) x = 1;", []],
    ["for (;{ b: c } / d;) {}", []],
    ["if ((a) => ({ b: c }) / d) x = 1;", []],
    ["if (function () {} / 2) x = 1;", []],
    ["if (() => { {} /b/.test(s); }) c;", ["/b/"]],
    ["if (() => { if (a) {} /b/.test(s); }) c;", ["/b/"]],
    ["if (x => { {} /b/.test(s); }) c;", ["/b/"]],
    ["if (() => { if (a) { {} /b/.test(s); } }) c;", ["/b/"]],
  ];

  it("divides after an object, and opens a regex after a block", () => {
    expect(cases.map(([src]) => [src, regexes(src)])).toEqual(cases);
  });
});

describe("JavaScript of before a run of operators", () => {
  const kind = (src, word) => type_of(enrich(src), word);

  // each line, a word in it and the kind that word must read as
  const cases = [
    ["for (const x of !-y) z;", "of", "keyword"],
    ["for (const x of -!y) z;", "of", "keyword"],
    ["for (const x of !~y) z;", "of", "keyword"],
    // what must not change
    ["x = of != 2;", "of", "identifier"],
    ["x = of !== 2;", "of", "identifier"],
  ];

  it("reads each word by what follows it", () => {
    expect(cases.map(([src, word]) => [src, word, kind(src, word)])).toEqual(cases);
  });
});

describe("JavaScript keywords in a static block", () => {
  const kind = (src, word) => type_of(enrich(src), word);

  // each line, a word in it and the kind that word must read as
  const cases = [
    ["class C { static { if (/a/ / 2) b = 1; } }", "if", "keyword"],
    ["class C { static { while (a) b = 1; } }", "while", "keyword"],
    ["class C { static { for (;;) b = 1; } }", "for", "keyword"],
    ["class C { static { if (a) { b = 1; } } }", "if", "keyword"],
    ["class C { static() {} }", "static", "function"],
    ["class C { static if() {} }", "if", "function"],
  ];

  it("reads each word by what follows it", () => {
    expect(cases.map(([src, word]) => [src, word, kind(src, word)])).toEqual(cases);
  });
});

describe("JavaScript comparisons", () => {
  it("angles around a logical operator are comparisons", () => {
    const tokens = enrich("if (a < b && c > (d + 1)) { go(); }");
    expect(type_of(tokens, "a")).toBe("identifier");
    expect(type_of(tokens, "b")).toBe("identifier");
    expect(type_of(tokens, "c")).toBe("identifier");
    expect(type_of(tokens, "<")).toBe("operator");
    expect(type_of(tokens, ">")).toBe("operator");
    expect(type_of(tokens, "go")).toBe("function");
  });
});

describe("may_embed_groups", () => {
  it("is true when a tag and its template are split by dropped characters", () => {
    expect(may_embed_groups("x = html`<b></b>`")).toBe(true);
    expect(may_embed_groups("x = css \n`a {}`")).toBe(true);
    expect(may_embed_groups('x = html"`<b></b>`')).toBe(true);
    expect(may_embed_groups("/** @param a */")).toBe(true);
  });

  it("is false without a doc comment or a tagged template", () => {
    expect(may_embed_groups("const a = `x ${b}`; /* c */ // html")).toBe(false);
    expect(may_embed_groups("styled.div`a {}`")).toBe(false);
  });
});

describe("JavaScript as and satisfies after a line break", () => {
  const kinds = (src, word) =>
    enrich(src)
      .filter((t) => t.value === word)
      .map((t) => (t.type === "keyword" ? "keyword" : "name"));
  const breaks = ["\n", "\r\n", "\u2028", "\u2029", "\n  // c\n", "/* a\n */"];

  it("as and satisfies after a line break are names or types after a finished expression", () => {
    const read = (br) => [
      kinds(`x = y${br}as${br}T / 2;`, "as"),
      kinds(`x = y${br}satisfies${br}T / 2;`, "satisfies"),
      kinds(`x = f()${br}as${br}T;`, "as"),
      kinds(`x = y as unknown${br}as${br}T;`, "as"),
      kinds(`x = y as unknown${br}satisfies${br}T;`, "satisfies"),
    ];
    expect(breaks.map(read)).toEqual(
      breaks.map(() => [["name"], ["name"], ["name"], ["keyword", "name"], ["name"]]),
    );
  });

  it("as and satisfies after a line break stay keywords where they are not operators, or inside brackets", () => {
    const read = (br) => [
      kinds(`import { a${br}as b } from "c";`, "as"),
      kinds(`export { a,${br}b${br}as c };`, "as"),
      kinds(`export { "a"${br}as b };`, "as"),
      kinds(`import *${br}as ns from "c";`, "as"),
      kinds(`f(a${br}as T);`, "as"),
      kinds(`x = [a${br}as T];`, "as"),
    ];
    expect(breaks.map(read)).toEqual(
      breaks.map(() => [
        ["keyword"],
        ["keyword"],
        ["keyword"],
        ["keyword"],
        ["keyword"],
        ["keyword"],
      ]),
    );
  });
});

describe("JavaScript keywords only match whole names", () => {
  const regexes = (src) => {
    const result = language(src);
    const out = [];
    for (let i = 0; i < result.tokens.length; i += 3) {
      if (result.token_types[result.tokens[i]] === "regex")
        out.push(src.slice(result.tokens[i + 1], result.tokens[i + 2]));
    }
    return out;
  };
  // the types of every token reading exactly `word`
  const kinds = (src, word) => {
    const result = language(src);
    const out = [];
    for (let i = 0; i < result.tokens.length; i += 3) {
      if (src.slice(result.tokens[i + 1], result.tokens[i + 2]) === word)
        out.push(result.token_types[result.tokens[i]]);
    }
    return out;
  };
  const NAMES = [
    "elapsed_min",
    "main",
    "xreturn",
    "atypeof",
    "renew",
    "$return",
    "_typeof",
    "éreturn",
    "returné",
    "ϰin",
  ];
  const forms = (n) => [
    `x = ${n} / 2 / b;`,
    `f(${n} / 2 / b);`,
    `f((${n} / 2 / b));`,
    `f((a, ${n} / 2 / b));`,
    `f((a + ${n} / 2 / b));`,
    `if ((${n} / 2 / b)) c;`,
    `x = [(${n} / 2 / b)];`,
  ];

  it("a name holding a keyword's letters is one name, and a slash after it divides", () => {
    const read = (n) => forms(n).map((src) => [src, regexes(src), kinds(src, n)]);
    const want = (n) => forms(n).map((src) => [src, [], ["identifier"]]);
    expect(NAMES.map(read)).toEqual(NAMES.map(want));
  });

  it("the code after a grouped division keeps its colours", () => {
    const src = "h = Math.round((elapsed_min / 60) * 10) / 10;\nfoo(x);\nfunction bar() {}";
    expect(regexes(src)).toEqual([]);
    expect(kinds(src, "foo")).toEqual(["function"]);
    expect(kinds(src, "bar")).toEqual(["function"]);
  });

  it("300 grouped divisions leave the regex after them a regex", () => {
    const src =
      "h = Math.round((elapsed_min / 60) * 10) / 10;\n".repeat(300) + "if (a) /re/.test(s);";
    expect(regexes(src)).toEqual(["/re/"]);
  });
});

describe("JavaScript contextual words as names", () => {
  it("a call of a word that is a keyword only in some places reads like any call", () => {
    const words = ["get", "set", "from", "of", "let", "static"];
    const read = (w) => type_of(enrich(`${w}(a);`), w);
    expect(words.map(read)).toEqual(words.map(() => "function"));
  });

  it("module before a dot is a name, so the object after it is an object", () => {
    expect(type_of(enrich("module.exports = { a: 1 };"), "a")).toBe("property");
  });
});

describe("JavaScript regex or division by what the slash follows", () => {
  const read = (src: string) => {
    const result = language(src);
    const out: { type: string; value: string }[] = [];
    for (let i = 0; i < result.tokens.length; i += 3) {
      const value = src.slice(result.tokens[i + 1], result.tokens[i + 2]);
      out.push({ type: result.token_types[result.tokens[i]], value });
    }
    return out;
  };
  const regexes = (src: string) =>
    read(src)
      .filter((t) => t.type === "regex")
      .map((t) => t.value);
  const kinds = (src: string, word: string) =>
    read(src)
      .filter((t) => t.value === word)
      .map((t) => t.type);
  const check = (cases: [string, string[]][]) =>
    expect(cases.map(([src]) => [src, regexes(src)])).toEqual(cases);

  it("a regex runs on past a semicolon to its closing slash", () => {
    check([
      ["x = s.split(/;/);\ny = 1;", ["/;/"]],
      ["x = /;/;", ["/;/"]],
      ["x = /a;b/.test(s) && /;/g;", ["/a;b/", "/;/g"]],
      ["if (a) /a;b/.test(s);", ["/a;b/"]],
      ["f(/a;b/, c);", ["/a;b/"]],
      ["x = `${/a;b/.source}`;", ["/a;b/"]],
    ]);
  });

  it("a slash after the closing brace of a block opens a regex", () => {
    check([
      ["if (a) {}\n/b/.test(s);", ["/b/"]],
      ["{}\n/b/.test(s);", ["/b/"]],
      ["x = 1;\n{}\n/b/.test(s);", ["/b/"]],
      ["if (a) { x = 1; }\n/b/.test(s);", ["/b/"]],
      ["if (a) {} else {}\n/b/.test(s);", ["/b/"]],
      ["while (a) {}\n/b/.test(s);", ["/b/"]],
      ["for (const x of xs) {}\n/b/.test(s);", ["/b/"]],
      ["do {} while (a)\n/b/.test(s);", ["/b/"]],
      ["switch (a) { case 1: {} }\n/b/.test(s);", ["/b/"]],
      ["try {} catch (e) {}\n/b/.test(s);", ["/b/"]],
      ["try {} catch {}\n/b/.test(s);", ["/b/"]],
      ["try {} finally {}\n/b/.test(s);", ["/b/"]],
      ["if (a) { if (b) {} }\n/b/.test(s);", ["/b/"]],
      ["if (a) { f({ k: 1 }); }\n/b/.test(s);", ["/b/"]],
      ["function g() {}\n/b/.test(s);", ["/b/"]],
      ["class K {}\n/b/.test(s);", ["/b/"]],
      ["x = () => {}\n/b/.test(s);", ["/b/"]],
    ]);
  });

  it("a slash after the closing brace of an object or a function expression divides", () => {
    check([
      ["x = {}\n/ 2 / b;", []],
      ["x = { a: {} } / 2 / b;", []],
      ["x = function () {}\n/ 2 / b;", []],
      ["x = f({ a: 1 }) / 2 / b;", []],
      ["if (a) { x = {} / 2 / b; }", []],
      ["x = [{}] / 2 / b;", []],
    ]);
  });

  it("a control head inside a template hole is followed by a statement", () => {
    check([
      ["x = `${() => { if (a) /b/.test(s) }}`;", ["/b/"]],
      ["x = `${() => { while (a) /b/.test(s) }}`;", ["/b/"]],
      ["x = `${() => { for (const y of a) /b/.test(s) }}`;", ["/b/"]],
      ["x = `${() => { if (f(a) / 2) /b/.test(s) }}`;", ["/b/"]],
      ["x = `${() => { if (a) {} /b/.test(s) }}`;", ["/b/"]],
      ["x = `${() => { if ((a)) /b/.test(s) }}`;", ["/b/"]],
      ["x = `${a.if / 2 / b}`;", []],
    ]);
  });

  it("a slash after do opens a regex, and of used as a name divides", () => {
    check([
      ["do /a/.test(s); while (x)", ["/a/"]],
      ["do\n/a/.test(s);\nwhile (x)", ["/a/"]],
      ["x = `${() => { do /a/.test(s); while (x) }}`;", ["/a/"]],
      ["for (const x of of / 2 / b) {}", []],
      ["for (const of of /a/g.exec(s)) y;", ["/a/g"]],
      ["if ((of / 2 / b)) c;", []],
      ["x = `${() => { for (const x of of / 2 / b) {} }}`;", []],
    ]);
    expect(kinds("for (const x of of / 2) {}", "of")).toEqual(["keyword", "identifier"]);
  });

  it("a line comment ends at every line break", () => {
    check([
      ["a = 1 // note b = /x/.test(s);", ["/x/"]],
      ["a = 1 // note b = /x/.test(s);", ["/x/"]],
      ["a = 1 // note\rb = /x/.test(s);", ["/x/"]],
      ["x = `${a // note + /x/.source}`;", ["/x/"]],
    ]);
    expect(kinds("a = 1 // note if (b) c;", "if")).toEqual(["keyword"]);
  });

  it("a keyword operator after a member name in a group is a keyword", () => {
    const cases: [string, string][] = [
      ["f((a.b in c));", "in"],
      ["f((a.b instanceof c));", "instanceof"],
      ["f((a.b\nin c));", "in"],
      ["f((a?.b in c));", "in"],
      ["f((a.b /* c */ in d));", "in"],
      ["x = [(a.b in c)];", "in"],
    ];
    expect(cases.map(([src, word]) => [src, kinds(src, word)])).toEqual(
      cases.map(([src]) => [src, ["keyword"]]),
    );
  });

  it("a slash after a function or class expression, or an object in call arguments, divides", () => {
    check([
      ["x = () => function () {} / 2 / b;", []],
      ["x = () => class {} / 2 / b;", []],
      ["f({ k: 1 }, {} / 2 / b);", []],
      ["if (let / 2 / b) c;", []],
      ["export default function () {}\n/b/.test(s);", ["/b/"]],
      ["async function g() {}\n/b/.test(s);", ["/b/"]],
      ["export class K extends a.B {}\n/b/.test(s);", ["/b/"]],
      // what must not change
      ["async / 2 / b;", []],
      ["export default a / 2 / b;", []],
      ["switch (a) { default: /b/.test(s); }", ["/b/"]],
    ]);
  });

  it("a word that is a keyword only in some places is a name before a keyword operator or an index", () => {
    const cases: [string, string, string][] = [
      ["x = get in o;", "get", "name"],
      ["x = static instanceof C;", "static", "name"],
      ["x = get[0];", "get", "name"],
      ["f(async[x]);", "async", "name"],
      // what must not change
      ["class A { get [k]() {} }", "get", "keyword"],
      ["class A { static async [k]() {} }", "async", "keyword"],
      ["class A { get in() {} }", "get", "keyword"],
      ["x = { a, get [k]() {} };", "get", "keyword"],
    ];
    const read = (src: string, word: string) =>
      kinds(src, word)[0] === "keyword" ? "keyword" : "name";
    expect(cases.map(([src, word]) => [src, word, read(src, word)])).toEqual(cases);
  });

  it("a brace after catch opens a block", () => {
    expect(kinds("try {} catch { for (;;) {} }", "for")).toEqual(["keyword"]);
    expect(kinds("try {} catch { while (a) {} }", "while")).toEqual(["keyword"]);
  });
});

describe("words get the kind a parser gives them", () => {
  function spans(input: string) {
    const result = language(input);
    const out: { type: string; value: string; start: number; end: number }[] = [];
    for (let i = 0; i < result.tokens.length / 3; i++) {
      const start = result.tokens[i * 3 + 1];
      const end = result.tokens[i * 3 + 2];
      const type = result.token_types[result.tokens[i * 3]];
      out.push({ type, value: input.slice(start, end), start, end });
    }
    return out;
  }

  function word(input: string, value: string, nth = 0) {
    return spans(input).filter((t) => t.value === value)[nth]?.type;
  }

  function span(input: string, text: string) {
    const start = input.indexOf(text);
    const end = start + text.length;
    const types = spans(input)
      .filter((t) => t.start < end && t.end > start && t.value.trim())
      .map((t) => t.type);
    return [...new Set(types)];
  }

  it("a class with no name keeps extends as a keyword and names its base", () => {
    const input = "export default class extends Controller {}";
    expect(word(input, "extends")).toBe("keyword");
    expect(word(input, "Controller")).toBe("class_name");
  });

  it("a class named by a contextual word gets a class name", () => {
    expect(word("if (class of {}) {}", "of")).toBe("class_name");
  });

  it("typeof in a template call argument is a keyword", () => {
    expect(word("`${new of(typeof a)}`", "typeof")).toBe("keyword");
  });

  it("a regex after a block in a function in a template hole is a regex", () => {
    const input = "x = `${() => { if (function () { {}\n/a/.test(s); }) {} }}`";
    expect(span(input, "/a/")).toEqual(["regex"]);
  });

  it("a misread regex in a head leaves the block after the head alone", () => {
    const input = "if (/;/.test(/}/.test(a))) { x /= 2 }";
    expect(word(input, "x")).toBe("identifier");
    expect(word(input, "/=")).toBe("operator");
  });

  it("a regex after a block in a function in a for head is a regex", () => {
    const input = "for (const a of function () { {}\n/a/.test(s); }) {}";
    expect(span(input, "/a/")).toEqual(["regex"]);
  });
});

describe("JavaScript a slash read as division, a brace or a group after it", () => {
  const read = (src: string) => {
    const result = language(src);
    const out: { type: string; value: string }[] = [];
    for (let i = 0; i < result.tokens.length; i += 3) {
      const value = src.slice(result.tokens[i + 1], result.tokens[i + 2]);
      out.push({ type: result.token_types[result.tokens[i]], value });
    }
    return out;
  };
  const regexes = (src: string) =>
    read(src)
      .filter((t) => t.type === "regex")
      .map((t) => t.value);
  const last_kind = (src: string, word: string) =>
    read(src)
      .filter((t) => t.value === word)
      .at(-1)?.type;
  const check = (cases: [string, string[]][]) =>
    expect(cases.map(([src]) => [src, regexes(src)])).toEqual(cases);
  // the text between tokens that is not white space
  const untokenized = (src: string) => {
    const result = language(src);
    const gaps: string[] = [];
    let last = 0;
    for (let i = 0; i < result.tokens.length; i += 3) {
      const gap = src.slice(last, result.tokens[i + 1]);
      if (gap.trim()) gaps.push(gap);
      last = result.tokens[i + 2];
    }
    if (src.slice(last).trim()) gaps.push(src.slice(last));
    return gaps;
  };

  it("a } right after a dividing slash closes no brace, so the slash after it divides", () => {
    const inputs = [
      "x = () => { if (/;/.test((a))) f(b); }\n/}/.test(s);",
      "for (const a of b) switch (/;/) { default: f(); } // c\n/}/.test(s);",
      "while (a) switch ((async (b) => { class C {}\n/}/.test(s); })) {}",
      "x = `${() => { switch (a) { case 1: try {} catch {} /* c */ /}/.test(s); } }}`;",
    ];
    expect(inputs.map((src) => last_kind(src, "test"))).toEqual(inputs.map(() => "function"));
  });

  it("a regex with a semicolon before a closing brace reads whole, and the brace closes", () => {
    check([
      ["if (a) { x = /a;b/}\n/c/.test(s);", ["/a;b/", "/c/"]],
      ["if (f({ k: /a;b/})) /c/.test(s);", ["/a;b/", "/c/"]],
    ]);
  });

  it("a } a call in a head never opened leaves no char without a token", () => {
    expect(untokenized("switch (t(}/x/.test(s))")).toEqual([]);
    expect(untokenized("if (f(a}) / 2) b;")).toEqual([]);
  });

  it("a regex right after the open paren of a group or a call in a head runs past a semicolon", () => {
    check([
      ["if (f((/;/))) /x/.test(s);", ["/;/", "/x/"]],
      ["if (f(/a;b/, c)) /x/.test(s);", ["/a;b/", "/x/"]],
      ["switch ([f((/;/))]) {}", ["/;/"]],
      ["x = `${() => { while (f((/;/))) /x/.test(s); }}`;", ["/;/", "/x/"]],
    ]);
  });

  it("a brace where an expression starts in a template hole is an object, so a slash after it divides", () => {
    check([
      ["x = `${{} / 2}`;\n/y/.test(s);", ["/y/"]],
      ["x = `${a + {} / 2}`;", []],
      ["x = `${f(a, {} / 2)}`;", []],
      ["x = `${[{} / 2]}`;", []],
      ["x = `${() => { if (a) {} /b/.test(s) }}`;", ["/b/"]],
      ["x = `${() => { l: {} /b/.test(s) }}`;", ["/b/"]],
    ]);
  });
});
