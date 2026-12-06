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

describe("SCSS grammar", () => {
  test("verify", () => expect(verify(raw_grammar)).toEqual([]));

  for (const file of fs.readdirSync(test_dir).filter((f) => f.endsWith(".scss"))) {
    it(`tokenizes ${file}`, () => {
      const input = fs.readFileSync(path.join(test_dir, file), "utf8");
      const base = file.slice(0, file.lastIndexOf("."));
      expect(get_tokens(input)).toEqual(snapshots[`../test/${base}.output.js`].test);
    });
  }

  // its own escape states, so loading scss compiles no other grammar and a
  // change to another grammar leaves scss as it is
  it("depends on core alone", () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(test_dir, "..", "package.json"), "utf8"));
    expect(Object.keys(pkg.dependencies)).toEqual(["@twinkleplop/core"]);
  });

  it("renders html through language()", () => {
    expect(language()("$x: 1;")).toContain('<span class="tok variable">$x</span>');
  });
});

describe("declarations and style rules", () => {
  it("reads a name and a colon with space after it as a declaration", () => {
    expect(in_block("color: red;")).toEqual([
      ["property", "color"],
      ["punctuation", ":"],
      ["identifier", "red"],
      ["punctuation", ";"],
    ]);
    expect(of_type(".a { color : red }", "property")).toEqual(["color"]);
    expect(of_type(".a { color:/* c */red }", "property")).toEqual(["color"]);
  });

  // dart-sass's _declarationOrBuffer: an identifier right after the colon
  // leaves it to what ends the statement
  it("reads `name:ident` as a selector before `{` and a declaration before `;` or `}`", () => {
    expect(in_block("a:hover { b: c }").slice(0, 3)).toEqual([
      ["selector", "a"],
      ["selector_pseudo", ":hover"],
      ["punctuation", "{"],
    ]);
    expect(in_block("color:red;")).toEqual([
      ["property", "color"],
      ["punctuation", ":"],
      ["identifier", "red"],
      ["punctuation", ";"],
    ]);
    expect(of_type(".a { color:red }", "property")).toEqual(["color"]);
    expect(of_type(".a { a:not(.b), c:#{$d} { e: f } }", "selector")).toEqual(["a", "c"]);
    expect(of_type(".a { color:#{$c}; }", "property")).toEqual(["color"]);
    expect(of_type(".a { a:-moz-any(b) { c: d } }", "selector")).toEqual(["a", "b"]);
  });

  it("reads `::` as a selector and a colon before a number or sign as a declaration", () => {
    expect(of_type(".a { b::before { c: d } }", "selector_pseudo")).toEqual(["::before"]);
    expect(of_type(".a { margin:-1px; padding:0 }", "property")).toEqual(["margin", "padding"]);
  });

  it("decides past strings, comments and interpolation after the colon", () => {
    expect(of_type('.a { a:b "{" c { d: e } }', "selector")).toEqual(["a", "c"]);
    expect(of_type(".a { content:attr(x) '}'; }", "property")).toEqual(["content"]);
    expect(of_type(".a { a:b /* ; */ c { d: e } }", "selector")).toEqual(["a", "c"]);
    expect(of_type('.a { a:b #{"}"} { d: e } }', "selector")).toEqual(["a"]);
  });

  it("decides a statement that starts with an escape as one that starts with a name", () => {
    expect(in_block("\\31 a: b;")).toEqual([
      ["property", "\\31 a"],
      ["punctuation", ":"],
      ["identifier", "b"],
      ["punctuation", ";"],
    ]);
    expect(of_type(".x { \\31 a { b: c } \\31 a:hover { d: e } }", "property")).toEqual(["b", "d"]);
  });

  // dart-sass reads a url in the value whole (_tryUrlContents), so `//` and
  // `/*` in it decide nothing
  it("decides past a url after the colon", () => {
    expect(in_block("background:url(http://x/a.png) no-repeat;")).toEqual([
      ["property", "background"],
      ["punctuation", ":"],
      ["function", "url"],
      ["punctuation", "("],
      ["string", "http://x/a.png"],
      ["punctuation", ")"],
      ["identifier", "no-repeat"],
      ["punctuation", ";"],
    ]);
    const rule = "a {\n  background:url(http://x/a.png) no-repeat;\n  &:hover { d: e }\n}";
    expect(of_type(rule, "property")).toEqual(["background", "d"]);
    expect(of_type(rule, "selector_pseudo")).toEqual([":hover"]);
    for (const statement of ["b:url(//x);", "b:url(/*x);", "#{a}:url(//x);", "b:#{a}url(//x);"]) {
      expect([statement, of_type(`.a { ${statement} c: d; }`, "comment")]).toEqual([statement, []]);
      expect([statement, of_type(`.a { ${statement} c: d; }`, "property")]).toEqual([
        statement,
        statement.startsWith("b") ? ["b", "c"] : ["c"],
      ]);
    }
    // a url's `{` and `}` end it, as the url state ends it
    expect(of_type(".a { b:url(x{ c: d } }", "selector")).toEqual(["b"]);
    expect(of_type(".a { b:url(x}\n.c { d: e }", "property")).toEqual(["b", "d"]);
  });

  it("reads `url(` in a value as a url only where a name does not hold it", () => {
    // a name before `url(` holds it, so `//` in the call is a comment
    expect(of_type(".a { b:c xurl(//x) { f: g }\n; }", "property")).toEqual(["b"]);
    expect(of_type(".a { b:c $url(//x) { f: g }\n; }", "property")).toEqual(["b"]);
    // a name after `#` holds a `url(` after it, a hex color after a digit does not
    expect(of_type(".a { b:c #abcurl(x) d; }", "string")).toEqual([]);
    expect(of_type(".a { b:c #abcurl(x) d; }", "property")).toEqual(["b"]);
    expect(of_type(".a { b:c #123url(//x) d; }", "comment")).toEqual([]);
    expect(of_type(".a { b:c #123url(//x) d; }", "string")).toEqual(["//x"]);
    // a quote makes a call, so the string in it decides nothing
    expect(of_type('.a { b:c url(d"{") { f: g } }', "property")).toEqual(["f"]);
  });

  it("reads a url in a selector as one string", () => {
    expect(pairs("a:url(//x) { b: c }").slice(0, 6)).toEqual([
      ["selector", "a"],
      ["selector_pseudo", ":"],
      ["function", "url"],
      ["punctuation", "("],
      ["string", "//x"],
      ["punctuation", ")"],
    ]);
    expect(of_type(".a { b:url(//x) { c: d } }", "comment")).toEqual([]);
    expect(of_type(".a { b:url(//x) { c: d } }", "property")).toEqual(["c"]);
  });

  // dart-sass's _lookingAtPotentialPropertyHack: `*`, `.`, `#` or `:` before
  // a name starts a declaration as a name does
  it("reads old property hacks as declarations", () => {
    expect(in_block("*zoom: 1;")).toEqual([
      ["property", "*zoom"],
      ["punctuation", ":"],
      ["number", "1"],
      ["punctuation", ";"],
    ]);
    expect(of_type(".a { *zoom:1; .b: c; #d: e }", "property")).toEqual(["*zoom", ".b", "#d"]);
    expect(of_type(".a { :b: c; }", "comment")).toEqual([]);
    expect(of_type(".a { :b: c; }", "selector_pseudo")).toEqual([]);
    const rules = ".a { .b:hover { } #c:d { } *:e { } * { } :not(.f) { } ::g { } .h, .i { } }";
    expect(of_type(rules, "property")).toEqual([]);
    expect(of_type(rules, "selector_class")).toEqual([".a", ".b", ".f", ".h", ".i"]);
  });

  // every hack's sign styles as part of the name, `:` too, and spaces or a
  // comment after it come before the name, so `:--x` is a hacked name and
  // not a custom property
  it("styles every property hack's sign as the property", () => {
    for (const [input, names] of [
      [".a { :b: c; }", [":b"]],
      [".a { :--x: y; }", [":--x"]],
      [".a { #--x: y; }", ["#--x"]],
      [".a { * b: c; }", ["*", "b"]],
      [".a { :/**/b: c; }", [":", "b"]],
      [".a { #{b}: c; }", []],
    ] as const) {
      expect([input, of_type(input, "property")]).toEqual([input, names]);
      expect([input, of_type(input, "css_variable")]).toEqual([input, []]);
      expect([input, of_type(input, "punctuation")]).toEqual([
        input,
        input.includes("#{") ? ["{", "#{", "}:", ";", "}"] : ["{", ":", ";", "}"],
      ]);
    }
  });

  // the look-ahead passes a comment in an interpolation, as the interpolation
  // state reads it, a `}` in the comment ended the interpolation
  it("decides past a comment in an interpolation", () => {
    for (const [input, properties] of [
      [".x{a:#{/* } */ b} {c:d}}", ["c"]],
      [".x{a:#{b // }\n} {c:d}}", ["c"]],
      [".x{a#{/* } */b}:c; d:e}", ["a", "d"]],
      [".x{a#{b // }\n}:c; d:e}", ["a", "d"]],
    ] as const) {
      expect([input, of_type(input, "property")]).toEqual([input, properties]);
    }
    expect(of_type(".x{--a#{/* } */b}:c; d:e}", "property")).toEqual(["d"]);
    expect(of_type(".x{--a#{/* } */b}:c; d:e}", "css_variable")).toEqual(["--a"]);
  });

  it("decides past a string in an interpolation in a string or a url", () => {
    for (const input of [
      `.r { a:b "#{'}"{'}"; c: d; }`,
      `.r { a:b '#{"}'{"}'; c: d; }`,
      `.r { a:b url(#{url(x)}#{"}{"}); c: d; }`,
      `.r { a:b url(#{url(x)}#{'}{'}); c: d; }`,
    ]) {
      expect([input, of_type(input, "property")]).toEqual([input, ["a", "c"]]);
    }
  });

  it("reads a name that ends the input after its colon as a declaration", () => {
    expect(of_type(".a { color:red", "property")).toEqual(["color"]);
    expect(of_type(".a { div", "selector")).toEqual(["div"]);
  });

  it("reads a name followed by anything but a colon as a selector", () => {
    expect(of_type(".a { div p { } ul > li { } }", "selector")).toEqual(["div", "p", "ul", "li"]);
  });

  it("reads an interpolated name as a property or a selector", () => {
    expect(in_block("margin-#{$side}: 0;")).toEqual([
      ["property", "margin-"],
      ["punctuation", "#{"],
      ["variable", "$side"],
      ["punctuation", "}:"],
      ["number", "0"],
      ["punctuation", ";"],
    ]);
    expect(of_type(".a { #{$p}-top: 1px; }", "property")).toEqual(["-top"]);
    expect(of_type('.a { #{"a"}: 1px; }', "property")).toEqual([]);
    expect(of_type(".a { #{$sel} b { } }", "selector")).toEqual(["b"]);
  });

  it("opens nested properties after a declaration's value", () => {
    expect(of_type(".a { font: { family: x; size: 1px } }", "property")).toEqual([
      "font",
      "family",
      "size",
    ]);
    expect(of_type(".a { font: 12px { weight: bold } }", "property")).toEqual(["font", "weight"]);
  });

  it("reads the top level as style rules, as dart-sass does", () => {
    expect(of_type("a:b; c { }", "selector")).toEqual(["a", "c"]);
    expect(of_type("a:b; c { }", "property")).toEqual([]);
  });

  it("reads variables, module variables and their flags", () => {
    expect(pairs("$x: 1 !default; ns.$y: 2 !global;")).toEqual([
      ["variable", "$x"],
      ["punctuation", ":"],
      ["number", "1"],
      ["keyword", "!default"],
      ["punctuation", ";"],
      ["namespace", "ns"],
      ["punctuation", "."],
      ["variable", "$y"],
      ["punctuation", ":"],
      ["number", "2"],
      ["keyword", "!global"],
      ["punctuation", ";"],
    ]);
    expect(of_type(".a { ns.$y: 2; }", "namespace")).toEqual(["ns"]);
  });

  // a module variable's namespace is a name, a statement with a hack or an
  // interpolation before `.$` started no namespace, and looped when the
  // look-ahead decided one
  it("decides a module variable only after a name", () => {
    for (const statement of ["#a.$b: c;", "*a.$b: c;", "#{a}.$b: c;", "a#{b}.$c: d;"]) {
      expect(of_type(`.x { ${statement} } .y { e: f }`, "property").at(-1)).toBe("e");
    }
  });

  // dart-sass reads a namespace with escapes in it, `\6e s` is `ns`
  it("reads a module variable whose namespace holds an escape", () => {
    for (const [namespace, variable] of [
      ["\\6e s", "$q"],
      ["n\\s", "$r"],
      ["a\\62", "$c"],
      ["-\\61", "$d"],
    ]) {
      const statement = `${namespace}.${variable}: 4;`;
      for (const input of [statement, `.a { ${statement} }`]) {
        expect([input, of_type(input, "namespace"), of_type(input, "variable")]).toEqual([
          input,
          [namespace],
          [variable],
        ]);
      }
    }
  });

  // dart-sass reads `--` and a name as a custom property only when a colon
  // follows it, `::` too, and as a style rule's selector before anything else
  it("reads `--` and a name as a custom property only before a colon", () => {
    const rules = ".x { --a {z:1} --b.c {y:1} --#{d} {w:1} }";
    expect(of_type(rules, "css_variable")).toEqual([]);
    expect(of_type(rules, "property")).toEqual(["z", "y", "w"]);
    const declarations = ".x { --a:hover{z:1}; --b::c{z:1}; --e : f; --g/**/: h }";
    expect(of_type(declarations, "css_variable")).toEqual(["--a", "--b", "--e", "--g"]);
    expect(of_type(declarations, "selector")).toEqual([]);
    expect(of_type("--a { z: 1 }", "css_variable")).toEqual([]);
    expect(of_type("--a { z: 1 }", "selector")).toEqual(["--a"]);
  });

  // Sass keeps a custom property's value as written, but for interpolation
  it("keeps a custom property's value free of variables and silent comments", () => {
    expect(in_block("--x: $y // z;")).toEqual([
      ["css_variable", "--x"],
      ["punctuation", ":"],
      ["identifier", "$y"],
      ["operator", "//"],
      ["identifier", "z"],
      ["punctuation", ";"],
    ]);
    expect(of_type(".a { --x: { a: b; c: d }; e: f }", "property")).toEqual(["a", "c", "e"]);
    expect(of_type(".a { --#{$p}-x: #{$v}; }", "variable")).toEqual(["$p", "$v"]);
  });

  // `$` got no token and the name after it was an identifier, so `$b` looked half styled
  it("reads `$` and a name in a custom property's value as one plain word", () => {
    expect(in_block("--x: $b;")).toEqual([
      ["css_variable", "--x"],
      ["punctuation", ":"],
      ["identifier", "$b"],
      ["punctuation", ";"],
    ]);
    expect(of_type(".a { --x: $b-c, ($d) [$e] { $f } }", "identifier")).toEqual([
      "$b-c",
      "$d",
      "$e",
      "$f",
    ]);
    expect(of_type(".a { --x: $b; }", "variable")).toEqual([]);
  });

  // a `;` in a custom property's braces got no token
  it("styles a `;` in a custom property's braces", () => {
    expect(in_block("--a: {b; c};")).toEqual([
      ["css_variable", "--a"],
      ["punctuation", ":"],
      ["punctuation", "{"],
      ["identifier", "b"],
      ["punctuation", ";"],
      ["identifier", "c"],
      ["punctuation", "};"],
    ]);
  });

  // dart-sass ends a custom property's value at a `;` outside every bracket,
  // a `;` in parens or brackets ended it and read the rest as a selector
  it("keeps a `;` in a custom property's parens or brackets in its value", () => {
    for (const value of ["(b; c)", "[b; c]", "({b; c})", "(b {c}; d)", "[(b; c); d]"]) {
      expect([value, of_type(`x{--a: ${value}; d: e}`, "property")]).toEqual([value, ["d"]]);
      expect([value, of_type(`x{--a: ${value}; d: e}`, "selector")]).toEqual([value, ["x"]]);
    }
    expect(in_block("--a: (b; c);")).toEqual([
      ["css_variable", "--a"],
      ["punctuation", ":"],
      ["punctuation", "("],
      ["identifier", "b"],
      ["punctuation", ";"],
      ["identifier", "c"],
      ["punctuation", ");"],
    ]);
  });
});

describe("selectors", () => {
  it("styles the parent selector and the suffix after it", () => {
    expect(pairs("&-item &__el &.a &:hover")).toEqual([
      ["selector", "&"],
      ["selector_class", "-item"],
      ["selector", "&"],
      ["selector_class", "__el"],
      ["selector", "&"],
      ["selector_class", ".a"],
      ["selector", "&"],
      ["selector_pseudo", ":hover"],
    ]);
  });

  it("reads interpolation in the suffix after the parent selector", () => {
    expect(pairs("&-#{$x}-y { }").slice(0, 6)).toEqual([
      ["selector", "&"],
      ["selector_class", "-"],
      ["punctuation", "#{"],
      ["variable", "$x"],
      ["punctuation", "}"],
      ["selector_class", "-y"],
    ]);
  });

  // css-syntax's hex escape takes up to six hex digits and one space after
  // them, so the name goes on after the space
  it("reads a name on past a hex escape and the space after it", () => {
    expect(pairs(".\\31 0 {}")).toEqual([
      ["selector_class", ".\\31 0"],
      ["punctuation", "{}"],
    ]);
    expect(of_type("\\31 0 a {}", "selector")).toEqual(["\\31 0", "a"]);
    expect(of_type("$a: url(\\31 a.png) \\66 oo;", "string")).toEqual(["\\31 a.png"]);
    expect(of_type("$a: url(\\31 a.png) \\66 oo;", "identifier")).toEqual(["\\66 oo"]);
    expect(pairs("$a: 1\\62 x;").slice(2, -1)).toEqual([
      ["number", "1"],
      ["unit", "\\62 x"],
    ]);
  });

  it("styles placeholders as classes and reads @extend's selector", () => {
    expect(pairs("@extend %ph !optional;")).toEqual([
      ["keyword", "@extend"],
      ["selector_class", "%ph"],
      ["keyword", "!optional"],
      ["punctuation", ";"],
    ]);
  });

  it("reads escapes in names", () => {
    expect(of_type(".md\\:flex .w-1\\/2 #a\\.b { }", "selector_class")).toEqual([
      ".md\\:flex",
      ".w-1\\/2",
    ]);
    expect(of_type('.a\\"b { c: "d" }', "string")).toEqual(['"d"']);
  });

  it("reads pseudo-class arguments and attributes", () => {
    expect(pairs('li:not(.a, [b="c"]):nth-child(2n+1)')).toEqual([
      ["selector", "li"],
      ["selector_pseudo", ":not"],
      ["punctuation", "("],
      ["selector_class", ".a"],
      ["punctuation", ","],
      ["punctuation", "["],
      ["attribute", "b"],
      ["operator", "="],
      ["string", '"c"'],
      ["punctuation", "])"],
      ["selector_pseudo", ":nth-child"],
      ["punctuation", "("],
      ["number", "2"],
      ["unit", "n"],
      ["operator", "+"],
      ["number", "1"],
      ["punctuation", ")"],
    ]);
  });

  it("reads interpolation in every part of a selector", () => {
    expect(of_type(".a-#{$b} #c-#{$d}:#{$e} [#{$f}] #{$g} { }", "variable")).toEqual([
      "$b",
      "$d",
      "$e",
      "$f",
      "$g",
    ]);
  });
});

describe("expressions", () => {
  it("styles functions, module members and map keys", () => {
    expect(pairs("$a: math.div(1px, 2) map.$x (key: 1, 'k': 2);")).toEqual([
      ["variable", "$a"],
      ["punctuation", ":"],
      ["namespace", "math"],
      ["punctuation", "."],
      ["function", "div"],
      ["punctuation", "("],
      ["number", "1"],
      ["unit", "px"],
      ["punctuation", ","],
      ["number", "2"],
      ["punctuation", ")"],
      ["namespace", "map"],
      ["punctuation", "."],
      ["variable", "$x"],
      ["punctuation", "("],
      ["property", "key"],
      ["punctuation", ":"],
      ["number", "1"],
      ["punctuation", ","],
      ["string", "'k'"],
      ["punctuation", ":"],
      ["number", "2"],
      ["punctuation", ");"],
    ]);
  });

  it("reads Sass's literals and operators", () => {
    expect(pairs("$a: true false null and or not == != <= >= % ...;").slice(2, -1)).toEqual([
      ["boolean", "true"],
      ["boolean", "false"],
      ["constant", "null"],
      ["keyword", "and"],
      ["keyword", "or"],
      ["keyword", "not"],
      ["operator", "=="],
      ["operator", "!="],
      ["operator", "<="],
      ["operator", ">="],
      ["operator", "%"],
      ["operator", "..."],
    ]);
  });

  it("reads a keyword with a dash after it as a name", () => {
    expect(of_type(".a { cursor: not-allowed; b: true-ish; }", "identifier")).toEqual([
      "not-allowed",
      "true-ish",
    ]);
  });

  it("reads numbers, units, colors and signs", () => {
    expect(pairs("$a: 1.5em .5 12% 1e3 #fff -1px -$b -moz-x --c 1 - 2;").slice(2, -1)).toEqual([
      ["number", "1.5"],
      ["unit", "em"],
      ["number", ".5"],
      ["number", "12"],
      ["unit", "%"],
      ["number", "1"],
      ["number", "e3"],
      ["number", "#fff"],
      ["number", "-1"],
      ["unit", "px"],
      ["operator", "-"],
      ["variable", "$b"],
      ["identifier", "-moz-x"],
      ["css_variable", "--c"],
      ["number", "1"],
      ["operator", "-"],
      ["number", "2"],
    ]);
  });

  // dart-sass's _hashExpression reads a digit after `#` as a hex color, and a
  // name after it as a color when it is three, four, six or eight hex digits
  // and as an unquoted string else
  it("reads `#` and a name that is no hex color as one name", () => {
    expect(
      pairs("$a: #abcdefx #fffz #ab #fff-x #fffé #a#{b} #fff #abcd #a1b2c3d4 #123x;").slice(2, -1),
    ).toEqual([
      ["identifier", "#abcdefx"],
      ["identifier", "#fffz"],
      ["identifier", "#ab"],
      ["identifier", "#fff-x"],
      ["identifier", "#fffé"],
      ["identifier", "#a"],
      ["punctuation", "#{"],
      ["identifier", "b"],
      ["punctuation", "}"],
      ["number", "#fff"],
      ["number", "#abcd"],
      ["number", "#a1b2c3d4"],
      ["number", "#123"],
      ["identifier", "x"],
    ]);
  });

  // dart-sass's _number reads one point, so a second one starts a number
  it("reads a point after a number's decimals as a new number", () => {
    expect(pairs("$a: .5.5 1.5.5 -.5.5;").slice(2, -1)).toEqual([
      ["number", ".5"],
      ["number", ".5"],
      ["number", "1.5"],
      ["number", ".5"],
      ["number", "-.5"],
      ["number", ".5"],
    ]);
  });

  // a `-` right after a number is subtraction, as the Sass docs read `1-2`
  it("reads a minus after a number and before a digit as an operator", () => {
    expect(pairs("$a: 1-2 1px-.5 10%-3 1 -2;").slice(2, -1)).toEqual([
      ["number", "1"],
      ["operator", "-"],
      ["number", "2"],
      ["number", "1"],
      ["unit", "px"],
      ["operator", "-"],
      ["number", ".5"],
      ["number", "10"],
      ["unit", "%"],
      ["operator", "-"],
      ["number", "3"],
      ["number", "1"],
      ["number", "-2"],
    ]);
    expect(of_type("$a: 1-b 1--c;", "operator")).toEqual([]);
  });

  // dart-sass's _importantExpression allows spaces between `!` and `important`
  it("reads spaces between `!` and its word as part of the flag", () => {
    expect(of_type(".a { b: c ! important; d: e !\nimportant x; }", "keyword")).toEqual([
      "!",
      "important",
      "!",
      "important",
    ]);
    expect(of_type(".a { b: c ! important; d: e !\nimportant x; }", "identifier")).toEqual([
      "c",
      "e",
      "x",
    ]);
  });

  // dart-sass's _importantExpression reads comments as spaces there too
  it("reads comments between `!` and its word as part of the flag", () => {
    const input = ".a { b: c ! /**/ important; }";
    expect(of_type(input, "keyword")).toEqual(["!", "important"]);
    expect(of_type(input, "identifier")).toEqual(["c"]);
    expect(of_type(input, "comment").join("")).toBe("/**/");
    expect(of_type(".a { b: c !// d\nimportant; }", "keyword")).toEqual(["!", "important"]);
  });

  // dart-sass reads a `-` with no space before it after an operand as
  // subtraction, `(2)-1` as `1`
  it("reads a minus after a closing paren or bracket and before a digit as an operator", () => {
    expect(pairs("$a: (2)-1 [2]-.5 (a)-b (2) -1;").slice(2, -1)).toEqual([
      ["punctuation", "("],
      ["number", "2"],
      ["punctuation", ")"],
      ["operator", "-"],
      ["number", "1"],
      ["punctuation", "["],
      ["number", "2"],
      ["punctuation", "]"],
      ["operator", "-"],
      ["number", ".5"],
      ["punctuation", "("],
      ["identifier", "a"],
      ["punctuation", ")"],
      ["identifier", "-b"],
      ["punctuation", "("],
      ["number", "2"],
      ["punctuation", ")"],
      ["number", "-1"],
    ]);
  });

  // dart-sass's _number reads a name after a number as its unit, a `-` too
  // when a name follows it, and a unit's `-` before a digit or `.` ends it
  it("reads a name after a number as its unit", () => {
    expect(pairs("$a: 1-b 1px-b 1px2 1_b 1e3-b 1-b2-c 1px-2 1-b-2;").slice(2, -1)).toEqual([
      ["number", "1"],
      ["unit", "-b"],
      ["number", "1"],
      ["unit", "px-b"],
      ["number", "1"],
      ["unit", "px2"],
      ["number", "1"],
      ["unit", "_b"],
      ["number", "1"],
      ["number", "e3"],
      ["unit", "-b"],
      ["number", "1"],
      ["unit", "-b2-c"],
      ["number", "1"],
      ["unit", "px"],
      ["operator", "-"],
      ["number", "2"],
      ["number", "1"],
      ["unit", "-b"],
      ["operator", "-"],
      ["number", "2"],
    ]);
    // `--` starts no unit, `%` ends one
    expect(pairs("$a: 1--b 1%-b;").slice(2, -1)).toEqual([
      ["number", "1"],
      ["css_variable", "--b"],
      ["number", "1"],
      ["unit", "%"],
      ["identifier", "-b"],
    ]);
  });

  // dart-sass's _unicodeRange
  it("reads a unicode range as one number", () => {
    expect(of_type("a { b: U+0025-00FF, u+4??; }", "number")).toEqual(["U+0025-00FF", "u+4??"]);
    expect(of_type("a { b: au+1; }", "number")).toEqual(["1"]);
  });

  // dart-sass's _tryUrlContents
  it("reads url() with url contents as one string, else as a call", () => {
    expect(pairs("$a: url(data:a;b) url('c') url($d) url(e f);").slice(2)).toEqual([
      ["function", "url"],
      ["punctuation", "("],
      ["string", "data:a;b"],
      ["punctuation", ")"],
      ["function", "url"],
      ["punctuation", "("],
      ["string", "'c'"],
      ["punctuation", ")"],
      ["function", "url"],
      ["punctuation", "("],
      ["variable", "$d"],
      ["punctuation", ")"],
      ["function", "url"],
      ["punctuation", "("],
      ["identifier", "e"],
      ["identifier", "f"],
      ["punctuation", ");"],
    ]);
    expect(of_type("$a: url(#{$b}/c.png);", "string")).toEqual(["/c.png"]);
    // `#` is a url character, as `#{` is interpolation
    expect(of_type("$a: url(a.svg#b) url(#c);", "string")).toEqual(["a.svg#b", "#c"]);
    expect(of_type(".a { b:url(#c) { d: e } }", "property")).toEqual(["d"]);
  });

  // dart-sass reads `url(` in any case, a call to `URL(` read `//` in it as a
  // comment that took the rest of the stylesheet
  it("reads `url(` in any case", () => {
    expect(pairs("$a: URL(data:a;b) uRl(c);").slice(2)).toEqual([
      ["function", "URL"],
      ["punctuation", "("],
      ["string", "data:a;b"],
      ["punctuation", ")"],
      ["function", "uRl"],
      ["punctuation", "("],
      ["string", "c"],
      ["punctuation", ");"],
    ]);
    expect(of_type("x{h: URL(//x);} y{z:1}", "property")).toEqual(["h", "z"]);
    expect(of_type("x{h:URL(//x);} y{z:1}", "property")).toEqual(["h", "z"]);
    expect(of_type("x{h:b Url(//x);} y{z:1}", "property")).toEqual(["h", "z"]);
    expect(of_type(".x { a:Url(#c) { d: e } }", "property")).toEqual(["d"]);
    expect(of_type("$a: url(#{URL(//x)});", "comment")).toEqual([]);
    expect(of_type(".x{a:b url(#{URL(//x)}); c:d}", "property")).toEqual(["a", "c"]);
    expect(of_type(".x{a:b url(#{url(#{URL(x)})}); c:d}", "property")).toEqual(["a", "c"]);
    expect(of_type("a:URL(//x) { b: c }", "comment")).toEqual([]);
  });

  // a url's look-ahead passes a string in its interpolation, so a `}` in the
  // string ends nothing
  it("reads a url whose interpolation holds a string with a brace as a url", () => {
    expect(of_type(`$a: url(#{"}"}/b.png) url(#{'}'}/c.png);`, "string")).toEqual([
      '"}"',
      "/b.png",
      "'}'",
      "/c.png",
    ]);
    expect(of_type('.x { a:url(#{"}"}) {z:1} }', "property")).toEqual(["z"]);
    expect(of_type(".x { a:b;c:url(#{'}'}) {z:1} }", "property")).toEqual(["a", "z"]);
  });

  // _tryUrlContents skips the spaces after `(` before it reads the url
  it("reads a url with spaces after its paren as one string", () => {
    expect(pairs("$a: url( a.png ) url( );").slice(2)).toEqual([
      ["function", "url"],
      ["punctuation", "("],
      ["string", "a.png"],
      ["punctuation", ")"],
      ["function", "url"],
      ["punctuation", "("],
      ["punctuation", ");"],
    ]);
    expect(of_type(".a { b:url( //x) c; d: e }", "comment")).toEqual([]);
    expect(of_type(".a { b:url( //x) c; d: e }", "property")).toEqual(["b", "d"]);
    expect(of_type(".a { b:url( x) { c: d } }", "property")).toEqual(["c"]);
  });

  it("gives a statement's end back from an unclosed paren or bracket", () => {
    expect(of_type(".a { b: c(d; e: f; g: [h }\n.i { }", "property")).toEqual(["b", "e", "g"]);
    expect(of_type(".a { b: c(d }\n.i { }", "selector_class")).toEqual([".a", ".i"]);
  });
});

describe("at-rules", () => {
  it("reads @use and @forward", () => {
    expect(pairs('@use "a" as b with ($c: 1);')).toEqual([
      ["keyword", "@use"],
      ["string", '"a"'],
      ["keyword", "as"],
      ["namespace", "b"],
      ["keyword", "with"],
      ["punctuation", "("],
      ["variable", "$c"],
      ["punctuation", ":"],
      ["number", "1"],
      ["punctuation", ");"],
    ]);
    expect(pairs('@forward "a" as b-* show c, $d;')).toEqual([
      ["keyword", "@forward"],
      ["string", '"a"'],
      ["keyword", "as"],
      ["namespace", "b-"],
      ["operator", "*"],
      ["keyword", "show"],
      ["function", "c"],
      ["punctuation", ","],
      ["variable", "$d"],
      ["punctuation", ";"],
    ]);
    expect(of_type('@use "a" as *;', "operator")).toEqual(["*"]);
  });

  it("reads mixins, includes, content blocks and functions", () => {
    expect(pairs("@include ns.m(1) using ($x) { a: $x; }")).toEqual([
      ["keyword", "@include"],
      ["namespace", "ns"],
      ["punctuation", "."],
      ["function", "m"],
      ["punctuation", "("],
      ["number", "1"],
      ["punctuation", ")"],
      ["keyword", "using"],
      ["punctuation", "("],
      ["variable", "$x"],
      ["punctuation", ")"],
      ["punctuation", "{"],
      ["property", "a"],
      ["punctuation", ":"],
      ["variable", "$x"],
      ["punctuation", ";"],
      ["punctuation", "}"],
    ]);
    expect(of_type("@mixin m($a: 1, $b...) { @content($a); }", "function")).toEqual(["m"]);
    expect(of_type("@function f() { @return 1; }", "keyword")).toEqual(["@function", "@return"]);
    expect(of_type("@include m;", "function")).toEqual(["m"]);
  });

  it("reads control flow", () => {
    expect(of_type("@if $a { } @else if $b { } @else { }", "keyword")).toEqual([
      "@if",
      "@else",
      "if",
      "@else",
    ]);
    expect(
      of_type(
        "@each $k, $v in $m { } @for $i from 1 through 3 { } @for $j from 0 to 2 { }",
        "keyword",
      ),
    ).toEqual(["@each", "in", "@for", "from", "through", "@for", "from", "to"]);
    expect(of_type("@while $i > 0 { .a-#{$i} { b: c } }", "property")).toEqual(["b"]);
    expect(of_type(".a { b: linear-gradient(to right, red, blue); }", "keyword")).toEqual([]);
  });

  it("reads @debug, @warn, @error and @at-root", () => {
    expect(of_type('@debug 1; @warn "a"; @error "b #{$c}";', "keyword")).toEqual([
      "@debug",
      "@warn",
      "@error",
    ]);
    expect(pairs("@at-root (without: media) { }").slice(0, 6)).toEqual([
      ["keyword", "@at-root"],
      ["punctuation", "("],
      ["property", "without"],
      ["punctuation", ":"],
      ["identifier", "media"],
      ["punctuation", ")"],
    ]);
    expect(of_type("@at-root .a { }", "selector_class")).toEqual([".a"]);
  });

  // the suffix after `#{&}` was a plain selector, where after `&` it is a class
  it("styles a suffix after `#{&}` as after `&`", () => {
    expect(pairs(".a { @at-root #{&}__x { } }").slice(3, 8)).toEqual([
      ["punctuation", "#{"],
      ["selector", "&"],
      ["punctuation", "}"],
      ["selector_class", "__x"],
      ["punctuation", "{"],
    ]);
    expect(of_type(".a { #{ & }-b, #{&}.c { } }", "selector_class")).toEqual([".a", "-b", ".c"]);
    expect(of_type(".a { #{& + x}-b { } }", "selector_class")).toEqual([".a"]);
    expect(of_type(".a { #{$p}__x { } }", "selector_class")).toEqual([".a"]);
  });

  it("reads CSS at-rules with Sass expressions in their preludes", () => {
    expect(pairs("@media screen and (min-width: $a + 1px) { }").slice(0, 10)).toEqual([
      ["keyword", "@media"],
      ["keyword", "screen"],
      ["keyword", "and"],
      ["punctuation", "("],
      ["property", "min-width"],
      ["punctuation", ":"],
      ["variable", "$a"],
      ["operator", "+"],
      ["number", "1"],
      ["unit", "px"],
    ]);
    expect(of_type("@media #{$q} { }", "variable")).toEqual(["$q"]);
    expect(of_type("@keyframes spin { from { a: b } 50% { c: d } }", "property")).toEqual([
      "a",
      "c",
    ]);
  });
});

describe("comments and strings", () => {
  it("ends a silent comment at the line end", () => {
    expect(pairs("// a\r\n$b: 1;").slice(0, 2)).toEqual([
      ["comment", "// a"],
      ["variable", "$b"],
    ]);
  });

  // a loud comment is copied to the CSS, so Sass evaluates interpolation in it
  it("reads interpolation in a loud comment, and ends it at the comment's end", () => {
    expect(pairs("/* a #{$b} c */")).toEqual([
      ["comment", "/* a "],
      ["punctuation", "#{"],
      ["variable", "$b"],
      ["punctuation", "}"],
      ["comment", " c "],
      ["comment", "*/"],
    ]);
    expect(of_type("/* #{(a */ .b { }", "selector_class")).toEqual([".b"]);
    expect(of_type(".a { b: c; /* #{$x} */ d: e; }", "variable")).toEqual(["$x"]);
    expect(of_type(".a { /* #{$x} */ }", "variable")).toEqual(["$x"]);
  });

  // a comment in a statement is no loud comment, dart-sass skips it as space
  // and reads no interpolation in it
  it("reads no interpolation in a comment inside a statement", () => {
    expect(in_block('b: c /* #{"x */ d; e: f;')).toEqual([
      ["property", "b"],
      ["punctuation", ":"],
      ["identifier", "c"],
      ["comment", '/* #{"x '],
      ["comment", "*/"],
      ["identifier", "d"],
      ["punctuation", ";"],
      ["property", "e"],
      ["punctuation", ":"],
      ["identifier", "f"],
      ["punctuation", ";"],
    ]);
    for (const input of [
      ".a { b: c /* #{$x} */ d; }",
      ".a { --b: c /* #{$x} */ d; }",
      ".a { b /* #{$x} */ : c; }",
      ".a { b: c ! /* #{$x} */ important; }",
      ".a { b: #{c /* #{$x} */ d}; }",
      '.a { b: "c#{d /* #{$x} */ e}"; }',
      ".a { @include m(c /* #{$x} */ d); }",
      "$m: (a: b /* #{$x} */ c);",
      "$v /* #{$x} */ : 1;",
      ".a /* #{$x} */ .b { }",
      "[a /* #{$x} */ ] { }",
      "@media screen /* #{$x} */ { }",
      "@if true /* #{$x} */ { }",
      '@use "a" /* #{$x} */ ;',
      "@at-root /* #{$x} */ .b { }",
    ]) {
      expect([input, of_type(input, "variable").includes("$x")]).toEqual([input, false]);
      expect([input, of_type(input, "comment").join("")]).toEqual([input, "/* #{$x} */"]);
    }
    expect(of_type('.a /* #{"x */ .b { e: f; }', "property")).toEqual(["e"]);
    expect(of_type('@media screen /* #{"x */ { .a { e: f; } }', "property")).toEqual(["e"]);
  });

  // dart-sass's scanElse skips comments as space after an `@if` block to look
  // for `@else`, so a comment there is no loud comment when `@else` follows
  it("reads no interpolation in a comment between an `@if` block and `@else`", () => {
    expect(in_block('@if $x { b: c; } /* #{"x */ @else { b: d; }')).toEqual([
      ["keyword", "@if"],
      ["variable", "$x"],
      ["punctuation", "{"],
      ["property", "b"],
      ["punctuation", ":"],
      ["identifier", "c"],
      ["punctuation", ";"],
      ["punctuation", "}"],
      ["comment", '/* #{"x '],
      ["comment", "*/"],
      ["keyword", "@else"],
      ["punctuation", "{"],
      ["property", "b"],
      ["punctuation", ":"],
      ["identifier", "d"],
      ["punctuation", ";"],
      ["punctuation", "}"],
    ]);
    for (const input of [
      ".a { @if $x { b: c; } /* #{$x} */ @else { b: d; } }",
      ".a { @if $x { b: c; } /* #{$x} */ @else{ b: d; } }",
      ".a { @if $x { b: c; } /* #{$x} */ @else/**/{ b: d; } }",
      ".a { @if $x { b: c; } /* #{$x} */ @else if $y { b: d; } }",
      ".a { @if $x { b: c; } /* #{$x} */ @elseif $y { b: d; } }",
      ".a { @if $x { b: c; } @else if $y { b: e; } /* #{$x} */ @else { b: d; } }",
      ".a { @if $x { b: c; } @elseif $y { b: e; } /* #{$x} */ @else { b: d; } }",
      ".a { @if $x { b: c; } /* #{$x} */ // e\n /* f */ @else { b: d; } }",
      "@if $x { .b { c: d } } /* #{$x} */ @else { .b { c: e } }",
      "@function f($x) { @if $x { @return 1; } /* #{$x} */ @else { @return 2; } }",
    ]) {
      expect([input, of_type(input, "comment").join("").includes("/* #{$x} */")]).toEqual([
        input,
        true,
      ]);
    }
    // a comment with no `@else` after it, as a whole word, starts a statement
    for (const input of [
      ".a { @if $x { b: c; } /* #{$y} */ }",
      ".a { @if $x { b: c; } /* #{$y} */ .e { f: g; } }",
      ".a { @if $x { b: c; } /* a */ /* #{$y} */ /* b */ }",
      ".a { @if $x { b: c; } /* #{$y} */ @elseifa { b: d; } }",
      ".a { @if $x { b: c; } /* #{$y} */ @ELSE { b: d; } }",
      ".a { @if $x { b: c; } /* #{$y} */ @elsea { b: d; } }",
      ".a { @if $x { b: c; } /* #{$y} */ @else-a { b: d; } }",
      ".a { @if $x { b: c; } /* #{$y} */ @else\\61 { b: d; } }",
      ".a { @if $x { b: c; } @else { b: e; } /* #{$y} */ }",
      ".a { @while $x { b: c; } /* #{$y} */ }",
      "@if $x { .b { c: d } } /* #{$y} */",
    ]) {
      expect([input, of_type(input, "variable").includes("$y")]).toEqual([input, true]);
    }
    expect(
      of_type('.a { @if $x { b: c; } /* #{"x */ @else { b: d; } }\n.e { f: g; }', "property"),
    ).toEqual(["b", "b", "f"]);
  });

  it("reads interpolation and CSS escapes in strings, and ends them at the line end", () => {
    expect(pairs('$a: "b#{$c}\\"\\41 d";')).toEqual([
      ["variable", "$a"],
      ["punctuation", ":"],
      ["string", '"b'],
      ["punctuation", "#{"],
      ["variable", "$c"],
      ["punctuation", "}"],
      ["string_escape", '\\"\\41 '],
      ["string", 'd"'],
      ["punctuation", ";"],
    ]);
    // a hex escape takes six digits at most and one space after them
    expect(of_type('$a: "\\1234567 \\41\tb\\\nc\\\\";', "string_escape")).toEqual([
      "\\123456",
      "\\41\t",
      "\\\n",
      "\\\\",
    ]);
    expect(pairs("$a: 'b\n$c: 1;").slice(2)).toEqual([
      ["string", "'b"],
      ["variable", "$c"],
      ["punctuation", ":"],
      ["number", "1"],
      ["punctuation", ";"],
    ]);
  });
});
