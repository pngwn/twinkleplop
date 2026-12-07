import { describe, it, expect, test } from "vitest";
import { verify } from "@twinkleplop/core/compile";
import { raw_grammar, language, tokenize } from "./index.js";
import fs from "node:fs";
import path from "node:path";

const test_dir = path.join(import.meta.dirname, "..", "test");
const snapshots = import.meta.glob("../test/*.output.js", { eager: true }) as Record<
  string,
  { test: { type: string; start: number; end: number; match: string }[] }
>;

const read = tokenize();

function get_tokens(input: string) {
  const result = read(input);
  const tokens = [];
  for (let i = 0; i < result.tokens.length; i += 3) {
    const type = result.token_types[result.tokens[i]];
    const start = result.tokens[i + 1];
    const end = result.tokens[i + 2];
    tokens.push({ type, start, end, match: input.slice(start, end) });
  }
  return tokens;
}
const pairs = (input: string) => get_tokens(input).map((t) => [t.type, t.match]);
const of_type = (input: string, type: string) =>
  get_tokens(input)
    .filter((t) => t.type === type)
    .map((t) => t.match);
// what a block reads `body` as
const in_block = (body: string) => pairs(`.a { ${body} }`).slice(2, -1);

describe("Less grammar", () => {
  test("verify", () => expect(verify(raw_grammar)).toEqual([]));

  for (const file of fs.readdirSync(test_dir).filter((f) => f.endsWith(".less"))) {
    it(`tokenizes ${file}`, () => {
      const input = fs.readFileSync(path.join(test_dir, file), "utf8");
      const base = file.slice(0, file.lastIndexOf("."));
      expect(get_tokens(input)).toEqual(snapshots[`../test/${base}.output.js`].test);
    });
  }

  it("depends on core alone", () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(test_dir, "..", "package.json"), "utf8"));
    expect(Object.keys(pkg.dependencies)).toEqual(["@twinkleplop/core"]);
  });

  it("starts in its first state, which reads the top level", () => {
    expect(Object.keys(raw_grammar.states)[0]).toBe("start");
    expect(pairs("a: b;")).toEqual([
      ["property", "a"],
      ["punctuation", ":"],
      ["identifier", "b"],
      ["punctuation", ";"],
    ]);
  });

  it("renders html through language()", () => {
    expect(language()("@x: 1;")).toContain('<span class="tok variable">@x</span>');
  });
});

describe("declarations and style rules", () => {
  it("reads a name and a colon as a declaration when `;` or `}` ends it first", () => {
    expect(in_block("color: red;")).toEqual([
      ["property", "color"],
      ["punctuation", ":"],
      ["identifier", "red"],
      ["punctuation", ";"],
    ]);
    expect(of_type(".a { color:red }", "property")).toEqual(["color"]);
    expect(of_type(".a { color : red }", "property")).toEqual(["color"]);
    expect(of_type(".a { color /* c */ : red }", "property")).toEqual(["color"]);
    expect(of_type(".a { b:hover; }", "property")).toEqual(["b"]);
  });

  it("reads a name and a colon as a selector when `{` ends it first", () => {
    expect(in_block("a:hover { b: c }").slice(0, 3)).toEqual([
      ["selector", "a"],
      ["selector_pseudo", ":hover"],
      ["punctuation", "{"],
    ]);
    expect(of_type(".a { a:not(.b) .c, d:nth-child(2n+1) { e: f } }", "selector")).toEqual([
      "a",
      "d",
    ]);
  });

  it("reads a declaration at the top level, as less.js does", () => {
    expect(of_type("color: red;\na:hover { b: c }", "property")).toEqual(["color", "b"]);
  });

  it("decides past strings, comments, urls, backticks and interpolation after the colon", () => {
    for (const statement of [
      'a: b "{" c;',
      "a: b '}' c;",
      "a: b /* { */ c;",
      "a: b // {\n c;",
      "a: url(x{y) c;",
      "a: url(//x/y.png) c;",
      "a: `{` c;",
      "a: @{b} c;",
      "a: url(a;b) c;",
    ]) {
      expect([statement, of_type(`.x { ${statement} d: e; }`, "property")]).toEqual([
        statement,
        ["a", "d"],
      ]);
    }
    expect(of_type('.x { a:b "}" c { d: e } }', "selector")).toEqual(["a", "c"]);
  });

  // less.js reads `;` and braces inside brackets as part of the value
  it("decides past brackets, which may hold `;` and braces", () => {
    expect(of_type(".x { a: b(c; d) e; f: g; }", "property")).toEqual(["a", "f"]);
    expect(of_type(".x { a: b({ c: d }); f: g; }", "property")).toEqual(["a", "c", "f"]);
    expect(of_type(".x { a: b((c; d); e) f; g: h; }", "property")).toEqual(["a", "g"]);
    expect(of_type(".x { a:not(b) c { d: e } }", "selector")).toEqual(["a", "b", "c"]);
  });

  it("reads merged values, `+:` and `+_:`", () => {
    expect(in_block("a+: b; c+_: d;")).toEqual([
      ["property", "a"],
      ["operator", "+"],
      ["punctuation", ":"],
      ["identifier", "b"],
      ["punctuation", ";"],
      ["property", "c"],
      ["operator", "+_"],
      ["punctuation", ":"],
      ["identifier", "d"],
      ["punctuation", ";"],
    ]);
  });

  it("reads a name that starts with a digit and a colon as a declaration, as less.js reads map keys", () => {
    expect(of_type("@space: { 0: 0; 1: 0.25rem }", "property")).toEqual(["0", "1"]);
    expect(of_type(".a { 2x: b; }", "property")).toEqual(["2x"]);
    expect(of_type("@keyframes k { 0% { a: b } 50%{ c: d } }", "property")).toEqual(["a", "c"]);
    expect(of_type(".a { 1:hover { b: c } }", "property")).toEqual(["b"]);
  });

  it("reads `*` and a name as an old property hack", () => {
    expect(of_type(".a { *zoom: 1; * b: c; *:hover { } * { } }", "property")).toEqual([
      "*zoom",
      "*",
      "b",
    ]);
  });

  it("reads interpolation in property names and selectors", () => {
    expect(pairs("@{p}: 1;")).toEqual([
      ["punctuation", "@{"],
      ["variable", "p"],
      ["punctuation", "}:"],
      ["number", "1"],
      ["punctuation", ";"],
    ]);
    expect(of_type(".a { b-@{c}: d; ${e}: f; }", "property")).toEqual(["b-"]);
    expect(of_type(".@{a}-b { } #@{c} { } @{d} { }", "variable")).toEqual(["a", "c", "d"]);
    expect(of_type(".@{a}-b { }", "selector_class")).toEqual([".", "-b"]);
  });

  // less.js's ruleProperty reads \w names, so a name past ASCII or with an
  // escape starts a selector
  it("reads a name past ASCII or with an escape as a selector", () => {
    expect(of_type(".a { é: b { } \\31 a: b { } }", "property")).toEqual([]);
    expect(of_type("é { a: b }", "selector")).toEqual(["é"]);
  });

  it("reads a custom property's value to the `;` or `}` outside its braces", () => {
    expect(in_block("--a: { b: c; d }; --e:f { g }")).toEqual([
      ["css_variable", "--a"],
      ["punctuation", ":"],
      ["punctuation", "{"],
      ["property", "b"],
      ["punctuation", ":"],
      ["identifier", "c"],
      ["punctuation", ";"],
      ["identifier", "d"],
      ["punctuation", "};"],
      ["css_variable", "--e"],
      ["punctuation", ":"],
      ["identifier", "f"],
      ["punctuation", "{"],
      ["identifier", "g"],
      ["punctuation", "}"],
    ]);
    expect(of_type(".a { --a: (b; c); d: e; }", "property")).toEqual(["d"]);
    expect(of_type(".a { --a b { } }", "selector")).toEqual(["--a", "b"]);
  });
});

describe("variables", () => {
  it("reads `@name:` as a variable, its value a detached ruleset when `{` follows", () => {
    expect(pairs("@a: 1px;")).toEqual([
      ["variable", "@a"],
      ["punctuation", ":"],
      ["number", "1"],
      ["unit", "px"],
      ["punctuation", ";"],
    ]);
    expect(pairs("@r: { a: b }").map(([t]) => t)).toEqual([
      "variable",
      "punctuation",
      "punctuation",
      "property",
      "punctuation",
      "identifier",
      "punctuation",
    ]);
    // less.js reads no comment between a variable's name and its colon
    expect(of_type("@a /* c */: 1; @b : 2;", "variable")).toEqual(["@b"]);
    expect(of_type("@a /* c */: 1; @b : 2;", "keyword")).toEqual(["@a"]);
  });

  it("reads `@name: ... {` as an at-rule, as less.js reads `@page :first`", () => {
    expect(pairs("@page :first { a: b }").slice(0, 4)).toEqual([
      ["keyword", "@page"],
      ["punctuation", ":"],
      ["keyword", "first"],
      ["punctuation", "{"],
    ]);
  });

  it("reads `@name()` and `@name[key]` as calls", () => {
    expect(in_block("@r(); @m[k];")).toEqual([
      ["variable", "@r"],
      ["punctuation", "();"],
      ["variable", "@m"],
      ["punctuation", "["],
      ["property", "k"],
      ["punctuation", "];"],
    ]);
  });

  it("reads `@@name`, `$prop` and map lookups in values", () => {
    expect(in_block("a: @@b $c @d[e][@f] @g[@@h];").map(([t]) => t)).toEqual([
      "property",
      "punctuation",
      "variable",
      "variable",
      "variable",
      "punctuation",
      "property",
      "punctuation",
      "variable",
      "punctuation",
      "variable",
      "punctuation",
      "variable",
      "punctuation",
    ]);
  });

  it("reads interpolation in strings and urls", () => {
    expect(in_block('a: "x@{b}y" url(@{c}/d.png) url("@{e}");')).toEqual([
      ["property", "a"],
      ["punctuation", ":"],
      ["string", '"x'],
      ["punctuation", "@{"],
      ["variable", "b"],
      ["punctuation", "}"],
      ["string", 'y"'],
      ["function", "url"],
      ["punctuation", "("],
      ["punctuation", "@{"],
      ["variable", "c"],
      ["punctuation", "}"],
      ["string", "/d.png"],
      ["punctuation", ")"],
      ["function", "url"],
      ["punctuation", "("],
      ["string", '"'],
      ["punctuation", "@{"],
      ["variable", "e"],
      ["punctuation", "}"],
      ["string", '"'],
      ["punctuation", ");"],
    ]);
  });

  it("reads `@import` and `@plugin` options as keywords", () => {
    expect(pairs('@import (reference, optional) "a.less";')).toEqual([
      ["keyword", "@import"],
      ["punctuation", "("],
      ["keyword", "reference"],
      ["punctuation", ","],
      ["keyword", "optional"],
      ["punctuation", ")"],
      ["string", '"a.less"'],
      ["punctuation", ";"],
    ]);
    expect(of_type('@plugin (x) "p"; @importer: 1; @import: 2;', "variable")).toEqual([
      "@importer",
      "@import",
    ]);
  });
});

describe("mixins", () => {
  it("reads a mixin call, with namespaces, arguments and !important", () => {
    expect(in_block("#ns > .m(1; @a: 2) !important;")).toEqual([
      ["namespace", "#ns"],
      ["operator", ">"],
      ["function", ".m"],
      ["punctuation", "("],
      ["number", "1"],
      ["punctuation", ";"],
      ["variable", "@a"],
      ["punctuation", ":"],
      ["number", "2"],
      ["punctuation", ")"],
      ["keyword", "!important"],
      ["punctuation", ";"],
    ]);
    expect(of_type(".a { #ns.m(); .b .c; .d }", "namespace")).toEqual(["#ns", ".b"]);
    expect(of_type(".a { #ns.m(); .b .c; .d }", "function")).toEqual([".m", ".c", ".d"]);
  });

  it("reads a mixin definition with params, `...` and a guard", () => {
    expect(pairs(".m(@a; @b: 2; @rest...) when (iscolor(@a)) { }").map(([t]) => t)).toEqual([
      "function",
      "punctuation",
      "variable",
      "punctuation",
      "variable",
      "punctuation",
      "number",
      "punctuation",
      "variable",
      "operator",
      "punctuation",
      "keyword",
      "punctuation",
      "function",
      "punctuation",
      "variable",
      "punctuation",
      "punctuation",
      "punctuation",
    ]);
    expect(of_type(".m (@a) { }", "function")).toEqual([".m"]);
  });

  it("tells a definition from a call past `;`, braces and strings in the args", () => {
    expect(of_type(".a { .m(1; 2) { b: c } }", "property")).toEqual(["b"]);
    expect(of_type(".a { .m({ b: c }); .d { e: f } }", "selector_class")).toEqual([".a", ".d"]);
    expect(of_type('.a { .m("{"); e: f; }', "property")).toEqual(["e"]);
    expect(of_type(".a { .m(/* { */); e: f; }", "property")).toEqual(["e"]);
  });

  it("reads guards with `and`, `not`, commas, comparisons and default()", () => {
    expect(of_type(".m() when not (@a >= 1) and (default()), (@b =< 2) { }", "keyword")).toEqual([
      "when",
      "not",
      "and",
    ]);
    expect(of_type(".m() when (@a >= 1) { }", "operator")).toEqual([">="]);
    expect(of_type(".a when (@mode = dark) { }", "selector_class")).toEqual([".a"]);
  });

  it("reads `:extend` with `all` and an extend rule", () => {
    expect(in_block("&:extend(.b all);")).toEqual([
      ["selector", "&"],
      ["selector_pseudo", ":extend"],
      ["punctuation", "("],
      ["selector_class", ".b"],
      ["keyword", "all"],
      ["punctuation", ");"],
    ]);
  });

  it("reads mixin calls and lookups in a value", () => {
    expect(in_block("a: .m()[@r] #ns.n()[b];").map(([t]) => t)).toEqual([
      "property",
      "punctuation",
      "function",
      "punctuation",
      "variable",
      "punctuation",
      "namespace",
      "function",
      "punctuation",
      "property",
      "punctuation",
    ]);
  });
});

describe("selectors", () => {
  it("styles `&` and a suffix after it", () => {
    expect(pairs("&-a, &__b, & + &, &:hover { }").slice(0, 4)).toEqual([
      ["selector", "&"],
      ["selector_class", "-a"],
      ["punctuation", ","],
      ["selector", "&"],
    ]);
  });

  it("reads `when` only as a whole word", () => {
    for (const word of ["whenx", "when-x", "when_x", "whené", "when\\61"]) {
      expect([word, of_type(`a ${word} { }`, "keyword")]).toEqual([word, []]);
    }
    expect(of_type("a when (b) { }", "keyword")).toEqual(["when"]);
  });

  it("reads `all` only as a whole word in :extend", () => {
    expect(of_type(".a:extend(.b allx, .c all-y, .d all) { }", "keyword")).toEqual(["all"]);
  });
});

describe("values", () => {
  it("reads `and`, `or`, `not`, `true` and `false` only as whole words", () => {
    for (const word of ["and", "or", "not", "true", "false"]) {
      for (const suffix of ["x", "-x", "_x", "é", "1", "\\78"]) {
        const text = word + suffix;
        expect([text, of_type(`.a { b: ${text}; }`, "identifier")]).toEqual([text, [text]]);
      }
    }
    expect(of_type(".a { b: true false; }", "boolean")).toEqual(["true", "false"]);
    expect(of_type(".a { b: not(c) and d or e; }", "keyword")).toEqual(["not", "and", "or"]);
  });

  it("reads units after numbers and `-` after an operand as subtraction", () => {
    expect(in_block("a: 1-2 10px-2 @b -1 @c - 1 (1)-2 -.5em;")).toEqual([
      ["property", "a"],
      ["punctuation", ":"],
      ["number", "1"],
      ["operator", "-"],
      ["number", "2"],
      ["number", "10"],
      ["unit", "px"],
      ["operator", "-"],
      ["number", "2"],
      ["variable", "@b"],
      ["number", "-1"],
      ["variable", "@c"],
      ["operator", "-"],
      ["number", "1"],
      ["punctuation", "("],
      ["number", "1"],
      ["punctuation", ")"],
      ["operator", "-"],
      ["number", "2"],
      ["number", "-.5"],
      ["unit", "em"],
      ["punctuation", ";"],
    ]);
    expect(of_type(".a { b: -@c -d --e; }", "operator")).toEqual(["-"]);
    expect(of_type(".a { b: 50% 1.5e; }", "unit")).toEqual(["%", "e"]);
  });

  it("reads `#` and 3, 4, 6 or 8 hex digits as a color, else a name", () => {
    expect(
      of_type(".a { b: #fff #ffff #ffffff #ffffff80 #f #fffff #fffg #fff.c; }", "number"),
    ).toEqual(["#fff", "#ffff", "#ffffff", "#ffffff80"]);
  });

  it("reads functions, `%()`, `e()`, `~` escapes and backticks", () => {
    expect(in_block('a: e(%("%d", 1)) ~"b" ~`c`;')).toEqual([
      ["property", "a"],
      ["punctuation", ":"],
      ["function", "e"],
      ["punctuation", "("],
      ["function", "%"],
      ["punctuation", "("],
      ["string", '"%d"'],
      ["punctuation", ","],
      ["number", "1"],
      ["punctuation", "))"],
      ["operator", "~"],
      ["string", '"b"'],
      ["operator", "~"],
      ["string", "`c`"],
      ["punctuation", ";"],
    ]);
    expect(of_type(".a { b: 5 % 2; }", "operator")).toEqual(["%"]);
  });

  it("reads lowercase `url(` as a url and any other case as a call", () => {
    expect(of_type(".a { b: url(//x); c: URL(d); }", "string")).toEqual(["//x"]);
    expect(of_type(".a { b: url(//x); c: URL(d); }", "function")).toEqual(["url", "URL"]);
    // a name before `url(` holds it
    expect(of_type(".a { b: xurl(//x); }", "comment")).toEqual(["//x); }"]);
  });

  it("reads strings across lines, `\\` escaping any character", () => {
    expect(in_block('a: "b\nc\\"d";')).toEqual([
      ["property", "a"],
      ["punctuation", ":"],
      ["string", '"b\nc'],
      ["string_escape", '\\"'],
      ["string", 'd"'],
      ["punctuation", ";"],
    ]);
  });

  it("reads a name right before `(` as a call, as less.js reads `each()`", () => {
    expect(of_type("each(@l, { a: b });", "function")).toEqual(["each"]);
    expect(of_type(".x { each(@l, { a: b }); }", "selector")).toEqual([]);
    expect(of_type(".x { each(@l, { a: b }); }", "property")).toEqual(["a"]);
  });

  it("ends an unclosed `(` in a selector or a prelude at its block", () => {
    expect(of_type(".a:not( { b: c }\n.d { e: f }", "selector_class")).toEqual([".a", ".d"]);
    expect(of_type("@media (x { a{b:c} }\n.d{e:f}", "selector_class")).toEqual([".d"]);
    expect(of_type("& ( { b: c }\n.d { e: f }", "selector_class")).toEqual([".d"]);
  });

  it("ends a declaration at a `}` after an unclosed `(`", () => {
    expect(of_type(".x { b: f(\n}\n.y { c: d }", "property")).toEqual(["b", "c"]);
    expect(of_type(".x { b: f(\n}\n.y { c: d }", "selector_pseudo")).toEqual([]);
  });

  it("reads `~` before a string in an attribute selector", () => {
    const input = '[class^=~"x"] {}';
    const at = input.indexOf("~");
    const covering = get_tokens(input).find((t) => t.start <= at && at < t.end);
    expect(covering?.type).toBe("operator");
  });

  it("reads an old IE `progid:` filter as one call, as less.js does", () => {
    const filter = ".a { filter: progid:DXImageTransform.Microsoft.gradient(enabled=false); }";
    expect(of_type(filter, "function")).toEqual(["progid:DXImageTransform.Microsoft.gradient"]);
  });

  it("reads a class in an at-rule's brackets as a class", () => {
    expect(of_type("@scope (.a) to (.b) { c { d: e } }", "selector_class")).toEqual([".a", ".b"]);
  });

  it("reads `#name` before `.`, `>` or `(` in a value as a mixin call", () => {
    const value = ".a { b: #ns.m()[@w]; c: #ns > .n(); d: #abc.o(); e: #p(); f: #fff; g: #q; }";
    expect(of_type(value, "namespace")).toEqual(["#ns", "#ns", "#abc"]);
    expect(of_type(value, "function")).toEqual([".m", ".n", ".o", "#p"]);
    expect(of_type(value, "number")).toEqual(["#fff"]);
    expect(of_type(value, "identifier")).toEqual(["#q"]);
  });

  it("reads names joined by spaces or `>` before `(` in a value as one mixin call, as less.js reads them", () => {
    const value =
      ".a { b: #ns .m(); c: #ns  #n2 .o(); d: .p .q(); e: .r > .s(); f: #ab .t(); g: #ns>.u(); h: .v.w(); i: #ab(); j: #abc .x(); k: #fff .5em; }";
    expect(of_type(value, "namespace")).toEqual([
      "#ns",
      "#ns",
      "#n2",
      ".p",
      ".r",
      "#ab",
      "#ns",
      ".v",
    ]);
    expect(of_type(value, "function")).toEqual([
      ".m",
      ".o",
      ".q",
      ".s",
      ".t",
      ".u",
      ".w",
      "#ab",
      ".x",
    ]);
    expect(of_type(value, "number")).toEqual(["#abc", "#fff", ".5"]);
  });

  it("ends a variable's name at its lookup or call, so a url after one is a url", () => {
    const value = ".a { b: @m[k]url(x.png); c: @r()-d; }";
    expect(of_type(value, "variable")).toEqual(["@m", "@r"]);
    expect(of_type(value, "function")).toEqual(["url"]);
  });

  it("ends a `//` comment at a line feed only", () => {
    expect(of_type("// a\rb\nc {}", "comment")).toEqual(["// a\rb"]);
  });
});
