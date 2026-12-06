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
// what a rule's indented line reads `line` as
const in_rule = (line: string) => pairs(`.a\n  ${line}`).slice(1);
// the type of the token that holds each piece of the input
const type_of = (input: string, piece: string) => {
  const at = input.indexOf(piece);
  return get_tokens(input).find((t) => t.start <= at && at < t.end)?.type;
};

describe("Sass grammar", () => {
  test("verify", () => expect(verify(raw_grammar)).toEqual([]));

  for (const file of fs.readdirSync(test_dir).filter((f) => f.endsWith(".sass"))) {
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

  it("renders html through language()", () => {
    expect(language()("$x: 1")).toContain('<span class="tok variable">$x</span>');
  });
});

describe("lines and indentation", () => {
  it("ends a statement at its line end", () => {
    expect(pairs(".a\n  color: red\n  b: c")).toEqual([
      ["selector_class", ".a"],
      ["property", "color"],
      ["punctuation", ":"],
      ["identifier", "red"],
      ["property", "b"],
      ["punctuation", ":"],
      ["identifier", "c"],
    ]);
    for (const eol of ["\r\n", "\r", "\f"]) {
      expect(of_type(`.a${eol}  color: red${eol}  b: c`, "property")).toEqual(["color", "b"]);
    }
  });

  it("reads the top level as style rules, as dart-sass does", () => {
    expect(pairs("color: red")).toEqual([
      ["selector", "color"],
      ["selector_pseudo", ":"],
      ["selector", "red"],
    ]);
  });

  it("reads a `;` at a statement's end as punctuation", () => {
    expect(in_rule("color: red;")).toEqual([
      ["property", "color"],
      ["punctuation", ":"],
      ["identifier", "red"],
      ["punctuation", ";"],
    ]);
  });

  it("reads tabs as indentation", () => {
    expect(of_type(".a\n\tcolor: red\n\t&:hover\n\t\tb: c", "property")).toEqual(["color", "b"]);
  });

  it("goes on with a selector on the next line after a trailing comma", () => {
    expect(pairs(".a,\n.b,\n\n  .c\n  d: e")).toEqual([
      ["selector_class", ".a"],
      ["punctuation", ","],
      ["selector_class", ".b"],
      ["punctuation", ","],
      ["selector_class", ".c"],
      ["property", "d"],
      ["punctuation", ":"],
      ["identifier", "e"],
    ]);
    expect(of_type(".a, // note\n.b\n  c: d", "selector_class")).toEqual([".a", ".b"]);
    // @extend's selector ends at its line, a comma or not
    expect(of_type(".x\n  @extend .a,\n  b: c", "property")).toEqual(["b"]);
  });

  it("goes on past a line end in parens, brackets and interpolation", () => {
    expect(of_type("$m: (a: 1,\n  b: 2)\n.x\n  c: d", "property")).toEqual(["a", "b", "c"]);
    expect(of_type("$l: [a,\n  b]\n.x\n  c: d", "property")).toEqual(["c"]);
    expect(of_type(".a:not(.b,\n  .c)\n  d: e", "selector_class")).toEqual([".a", ".b", ".c"]);
    expect(of_type(".a\n  b: #{1 +\n    2}\n  c: d", "property")).toEqual(["b", "c"]);
  });

  // a line end ends a statement only where it can end, after an operator
  // the expression goes on, as dart-sass's _expression reads it
  it("goes on with a value after an operator at the line end", () => {
    for (const op of ["+", "-", "*", "/", "%", "==", "and", "or", "not"]) {
      const input = `.a\n  b: 1 ${op}\n    c\n  d: e`;
      expect([op, of_type(input, "property")]).toEqual([op, ["b", "d"]]);
    }
    expect(of_type(".a\n  b: 1, \n  c: d", "property")).toEqual(["b", "c"]);
  });

  it("goes on with a variable's value on the line after its colon", () => {
    expect(pairs("$a:\n  1px\n.b")).toEqual([
      ["variable", "$a"],
      ["punctuation", ":"],
      ["number", "1"],
      ["unit", "px"],
      ["selector_class", ".b"],
    ]);
  });

  it("reads deeper lines after a declaration as nested properties", () => {
    expect(pairs(".a\n  font: 12px\n    family: x")).toEqual([
      ["selector_class", ".a"],
      ["property", "font"],
      ["punctuation", ":"],
      ["number", "12"],
      ["unit", "px"],
      ["property", "family"],
      ["punctuation", ":"],
      ["identifier", "x"],
    ]);
  });
});

describe("comments", () => {
  // dart-sass's _silentComment reads every line indented deeper than the
  // comment's own as part of it, past blank lines
  it("goes on with a silent comment over deeper lines", () => {
    expect(pairs("// a\n  b: c\n\n    d\ne")).toEqual([
      ["comment", "// a"],
      ["comment", "b: c"],
      ["comment", "d"],
      ["selector", "e"],
    ]);
    expect(pairs(".x\n  // a\n   b\n  c: d")).toEqual([
      ["selector_class", ".x"],
      ["comment", "// a"],
      ["comment", "b"],
      ["property", "c"],
      ["punctuation", ":"],
      ["identifier", "d"],
    ]);
  });

  it("ends a comment at a line indented as deep as it or less", () => {
    expect(pairs(".x\n    // a\n  b: c")).toEqual([
      ["selector_class", ".x"],
      ["comment", "// a"],
      ["property", "b"],
      ["punctuation", ":"],
      ["identifier", "c"],
    ]);
    expect(of_type(".x\n  // a\n  b: c", "property")).toEqual(["b"]);
    // a blank line indented deeper does not carry the comment on
    expect(of_type(".x\n  // a\n        \n  b: c", "property")).toEqual(["b"]);
    expect(of_type(".x\n  // a\n   \t \n  b: c", "property")).toEqual(["b"]);
  });

  // the grammar counts 64 columns, and a comment that starts past them ends
  // at its line end, so it never takes in a line of code
  it("counts the comment's depth for every indentation", () => {
    for (let depth = 0; depth <= 70; depth++) {
      for (const next of [depth, depth + 1, depth + 2]) {
        const input = `${" ".repeat(depth)}// a\n\n${" ".repeat(next)}b: c`;
        const goes_on = next > depth && depth < 64;
        const alone = next === 0 ? "selector" : "property";
        expect([depth, next, type_of(input, "b")]).toEqual([
          depth,
          next,
          goes_on ? "comment" : alone,
        ]);
      }
    }
  });

  it("goes on with a loud comment over deeper lines, to `*/`", () => {
    expect(pairs("/* a\n b\n.c")).toEqual([
      ["comment", "/* a"],
      ["comment", "b"],
      ["selector_class", ".c"],
    ]);
    expect(pairs("/* a\n b */\n.c")).toEqual([
      ["comment", "/* a"],
      ["comment", "b "],
      ["comment", "*/"],
      ["selector_class", ".c"],
    ]);
    expect(of_type(".x\n  /* a */ \n  b: c", "property")).toEqual(["b"]);
  });

  // after `*/`, dart-sass's _loudComment skips the spaces, comments and
  // lines indented deeper than the comment, so they read no interpolation
  it("reads the deeper lines after a loud comment's `*/` as comment text", () => {
    for (const input of [
      "/* a */\n  /* #{$x} */\n.b\n  c: d",
      "/* a */\n  // #{$x}\n.b\n  c: d",
      "/* a */\n\n  /* #{$x} */\n.b\n  c: d",
      "/* a */\n  /* b\n #{$x} */\n.b\n  c: d",
      ".q\n  /* a */\n    /* #{$x} */\n  c: d",
    ]) {
      expect([input, of_type(input, "variable")]).toEqual([input, []]);
      expect([input, of_type(input, "property")]).toEqual([input, ["c"]]);
    }
    expect(of_type("/* a */\n/* #{$x} */", "variable")).toEqual(["$x"]);
    expect(of_type(".q\n  /* a */\n  /* #{$x} */\n  c: d", "variable")).toEqual(["$x"]);
  });

  it("reads interpolation in a loud comment", () => {
    expect(pairs("/* a #{$b}\n c */")).toEqual([
      ["comment", "/* a "],
      ["punctuation", "#{"],
      ["variable", "$b"],
      ["punctuation", "}"],
      ["comment", "c "],
      ["comment", "*/"],
    ]);
  });

  // in a statement, a loud comment ends at `*/` and a silent one at its line
  it("reads comments inside a statement as CSS does", () => {
    expect(of_type(".a\n  b: c // d\n    e: f", "comment")).toEqual(["// d"]);
    expect(pairs(".a\n  b: c /* d\n  e */ f\n  g: h").slice(4)).toEqual([
      ["comment", "/* d\n  e "],
      ["comment", "*/"],
      ["identifier", "f"],
      ["property", "g"],
      ["punctuation", ":"],
      ["identifier", "h"],
    ]);
  });

  // a comment inside a statement is no loud comment, dart-sass skips it as
  // space and reads no interpolation in it
  it("reads no interpolation in a comment inside a statement", () => {
    expect(in_rule('b: c /* #{"x */ d')).toEqual([
      ["property", "b"],
      ["punctuation", ":"],
      ["identifier", "c"],
      ["comment", '/* #{"x '],
      ["comment", "*/"],
      ["identifier", "d"],
    ]);
    for (const input of [
      ".a\n  b: c /* #{$x} */ d",
      ".a\n  b: c; /* #{$x} */\n  e: f",
      ".a\n  b: c /* a\n  #{$x} */ d",
      ".a /* #{$x} */\n  b: c",
      "$v: 1 /* #{$x} */",
      ".a\n  +m /* #{$x} */",
      "@media screen /* #{$x} */\n  .a\n    b: c",
      '@use "a" /* #{$x} */',
    ]) {
      expect([input, of_type(input, "variable").includes("$x")]).toEqual([input, false]);
    }
    expect(of_type(".a\n  /* #{$x} */\n  b: c", "variable")).toEqual(["$x"]);
  });
});

describe("declarations and style rules", () => {
  it("reads a name and a colon with space after it as a declaration", () => {
    expect(in_rule("color: red")).toEqual([
      ["property", "color"],
      ["punctuation", ":"],
      ["identifier", "red"],
    ]);
    expect(in_rule("color : red")[0]).toEqual(["property", "color"]);
    expect(in_rule("color:/* c */red")[0]).toEqual(["property", "color"]);
    expect(in_rule("color:1px")[0]).toEqual(["property", "color"]);
    expect(in_rule("color:-1px")[0]).toEqual(["property", "color"]);
  });

  // dart-sass's _declarationOrBuffer: in the indented syntax `foo:bar` is
  // always a selector
  it("reads a name or interpolation right after the colon as a selector", () => {
    expect(in_rule("a:hover")).toEqual([
      ["selector", "a"],
      ["selector_pseudo", ":hover"],
    ]);
    expect(in_rule("a:-moz-x")[0]).toEqual(["selector", "a"]);
    expect(in_rule("a:--x")[0]).toEqual(["selector", "a"]);
    expect(in_rule("a:#{$b}")[0]).toEqual(["selector", "a"]);
    expect(in_rule("a::before")[0]).toEqual(["selector", "a"]);
    expect(in_rule("a :b")[0]).toEqual(["selector", "a"]);
    expect(in_rule("a\\:b")).toEqual([["selector", "a\\:b"]]);
  });

  it("reads a name followed by anything but a colon as a selector", () => {
    expect(in_rule("a b")).toEqual([
      ["selector", "a"],
      ["selector", "b"],
    ]);
    expect(in_rule("a")).toEqual([["selector", "a"]]);
    expect(in_rule("a // b: c")).toEqual([
      ["selector", "a"],
      ["comment", "// b: c"],
    ]);
  });

  it("reads property hacks as declarations", () => {
    expect(in_rule("*zoom: 1")[0]).toEqual(["property", "*zoom"]);
    expect(in_rule("* zoom: 1")[0]).toEqual(["property", "*"]);
    expect(in_rule("#a: 1")[0]).toEqual(["property", "#a"]);
    expect(in_rule(".a: 1")[0]).toEqual(["property", ".a"]);
    expect(in_rule(":a: 1")[0]).toEqual(["property", ":a"]);
    expect(in_rule(".a")).toEqual([["selector_class", ".a"]]);
    expect(in_rule("#a")).toEqual([["selector_id", "#a"]]);
  });

  // dart-sass's _declarationOrBuffer reads `:` before a name as a property
  // hack, as it reads `*`, so the old `:name value` syntax is a selector
  it("reads `:` before a name as a property hack, as dart-sass does", () => {
    expect(in_rule(":color red")).toEqual([
      ["selector_pseudo", ":color"],
      ["selector", "red"],
    ]);
    expect(in_rule(":hover: red")).toEqual([
      ["property", ":hover"],
      ["punctuation", ":"],
      ["identifier", "red"],
    ]);
    expect(in_rule(": a: b")[0]).toEqual(["property", ":"]);
    expect(in_rule(":#{a}: b")[0]).toEqual(["property", ":"]);
    expect(of_type(".a\n  :-webkit-autofill b\n    c: d", "property")).toEqual(["c"]);
    expect(in_rule(":hover a")[0]).toEqual(["selector_pseudo", ":hover"]);
    expect(in_rule(":color")[0]).toEqual(["selector_pseudo", ":color"]);
    expect(in_rule("::before a")[0]).toEqual(["selector_pseudo", "::before"]);
    expect(in_rule(":not(.a) b")[0]).toEqual(["selector_pseudo", ":not"]);
  });

  it("reads `\\` before a statement as a style rule", () => {
    expect(in_rule("\\:color red")).toEqual([
      ["punctuation", "\\"],
      ["selector_pseudo", ":color"],
      ["selector", "red"],
    ]);
    expect(in_rule("\\a: b")[1]).toEqual(["selector", "a"]);
  });

  it("reads an interpolated name as a property or a selector", () => {
    expect(in_rule("#{$a}-b: c")).toEqual([
      ["punctuation", "#{"],
      ["variable", "$a"],
      ["punctuation", "}"],
      ["property", "-b"],
      ["punctuation", ":"],
      ["identifier", "c"],
    ]);
    expect(in_rule("a#{'}'}b: c")[0]).toEqual(["property", "a"]);
    expect(in_rule("#{$a}-b")[3]).toEqual(["selector", "-b"]);
  });

  it("passes an interpolation nested in a name's interpolation", () => {
    expect(of_type(".a\n  #{a#{b}c}: d", "identifier")).toEqual(["a", "b", "c", "d"]);
    expect(of_type(".a\n  #{#{$a} b}: d", "identifier")).toEqual(["b", "d"]);
    expect(type_of(".a\n  x#{a#{b}c}y: d", "x")).toBe("property");
    expect(type_of(".a\n  x#{a#{b}c}y d", "x")).toBe("selector");
  });

  it("reads `--` and a name as a custom property only before a colon", () => {
    expect(in_rule("--a: b $c // d")).toEqual([
      ["css_variable", "--a"],
      ["punctuation", ":"],
      ["identifier", "b"],
      ["identifier", "$c"],
      ["operator", "//"],
      ["identifier", "d"],
    ]);
    expect(in_rule("--a b")[0]).toEqual(["selector", "--a"]);
  });

  it("keeps a custom property's braces, parens and brackets over line ends", () => {
    expect(of_type(".a\n  --b: { c;\n    d }\n  e: f", "property")).toEqual(["e"]);
    expect(of_type(".a\n  --b: (c;\n    d)\n  e: f", "property")).toEqual(["e"]);
  });

  it("reads variables, module variables and their flags", () => {
    expect(pairs("$a: 1 !default !global")).toEqual([
      ["variable", "$a"],
      ["punctuation", ":"],
      ["number", "1"],
      ["keyword", "!default"],
      ["keyword", "!global"],
    ]);
    expect(pairs("ns.$a: 1")).toEqual([
      ["namespace", "ns"],
      ["punctuation", "."],
      ["variable", "$a"],
      ["punctuation", ":"],
      ["number", "1"],
    ]);
    expect(in_rule("ns.$a: 1")[0]).toEqual(["namespace", "ns"]);
  });

  it("reads `!important` over a line end only where `important` follows", () => {
    expect(of_type(".a\n  b: c!\n    important\n  d: e", "keyword")).toEqual(["!", "important"]);
    for (const word of ["IMPORTANT", "Important"]) {
      expect(of_type(`.a\n  b: c!\n    ${word}\n  d: e`, "keyword")).toEqual(["!", word]);
    }
    expect(of_type(".a\n  b: c!\n  d: e", "property")).toEqual(["b", "d"]);
  });

  // dart-sass's _importantExpression skips spaces, line ends and comments
  // after `!`, so a comment that starts a line there is inside the statement
  // and reads no interpolation
  it("reads comment lines between `!` and `important` inside the statement", () => {
    for (const input of [
      '.a\n  b: c !\n    /* #{"x */ important\n  e: f',
      '.a\n  b: c !\n  /* #{"x */ important\n  e: f',
      '.a\n  b: c !\n    /* #{"x */\n    important\n  e: f',
      '.a\n  b: c !\n    // #{"x\n    important\n  e: f',
      '.a\n  b: c !\n    /* a */ // #{"x\n    /* #{"x */ important\n  e: f',
      '.a\n  b: c !\n    /* #{"x\n    */ important\n  e: f',
      '.a\n  b: c ! // #{"x\n    important\n  e: f',
      '.a\n  b: c ! /* #{"x */\n    /* #{"x */ important\n  e: f',
    ]) {
      expect([input, of_type(input, "keyword")]).toEqual([input, ["!", "important"]]);
      expect([input, of_type(input, "property")]).toEqual([input, ["b", "e"]]);
      expect([input, of_type(input, "punctuation")]).toEqual([input, [":", ":"]]);
    }
    // with no `important` after them, the statement ends at the line end
    expect(of_type(".a\n  b: c !\n  /* #{$x} */\n  e: f", "variable")).toEqual(["$x"]);
  });
});

describe("selectors", () => {
  it("styles the parent selector and the suffix after it", () => {
    expect(in_rule("&-x &__y &:hover")).toEqual([
      ["selector", "&"],
      ["selector_class", "-x"],
      ["selector", "&"],
      ["selector_class", "__y"],
      ["selector", "&"],
      ["selector_pseudo", ":hover"],
    ]);
  });

  it("styles placeholders as classes and reads @extend's selector", () => {
    expect(pairs("%p\n  a: b\n.x\n  @extend %p !optional")).toEqual([
      ["selector_class", "%p"],
      ["property", "a"],
      ["punctuation", ":"],
      ["identifier", "b"],
      ["selector_class", ".x"],
      ["keyword", "@extend"],
      ["selector_class", "%p"],
      ["keyword", "!optional"],
    ]);
  });

  it("reads combinators at a statement's start as a selector", () => {
    expect(in_rule("> a")[0]).toEqual(["operator", ">"]);
    expect(in_rule("~ a")[0]).toEqual(["operator", "~"]);
    expect(in_rule("+ a")[0]).toEqual(["operator", "+"]);
  });

  it("reads pseudo-class arguments and attributes", () => {
    expect(in_rule("a:nth-child(2n + 1)[b~='c']")).toEqual([
      ["selector", "a"],
      ["selector_pseudo", ":nth-child"],
      ["punctuation", "("],
      ["number", "2"],
      ["unit", "n"],
      ["operator", "+"],
      ["number", "1"],
      ["punctuation", ")["],
      ["attribute", "b"],
      ["operator", "~="],
      ["string", "'c'"],
      ["punctuation", "]"],
    ]);
  });
});

describe("mixins and includes", () => {
  it("reads `=` as @mixin and `+` before a name as @include", () => {
    expect(pairs("=m($a)\n  b: $a\n.x\n  +m(1)\n  +ns.m")).toEqual([
      ["keyword", "="],
      ["function", "m"],
      ["punctuation", "("],
      ["variable", "$a"],
      ["punctuation", ")"],
      ["property", "b"],
      ["punctuation", ":"],
      ["variable", "$a"],
      ["selector_class", ".x"],
      ["keyword", "+"],
      ["function", "m"],
      ["punctuation", "("],
      ["number", "1"],
      ["punctuation", ")"],
      ["keyword", "+"],
      ["namespace", "ns"],
      ["punctuation", "."],
      ["function", "m"],
    ]);
  });

  // dart-sass's lookingAtIdentifier after `+`
  it("reads `+` before anything but a name as a combinator", () => {
    expect(in_rule("+-a")[0]).toEqual(["keyword", "+"]);
    expect(in_rule("+--a")[0]).toEqual(["keyword", "+"]);
    expect(in_rule("+-1")[0]).toEqual(["operator", "+"]);
    expect(in_rule("+ a")[0]).toEqual(["operator", "+"]);
    expect(in_rule("+#{$a}")[0]).toEqual(["operator", "+"]);
  });

  it("reads includes with arguments and content arguments", () => {
    expect(pairs("@include a.b(1) using ($c)\n  d: $c")).toEqual([
      ["keyword", "@include"],
      ["namespace", "a"],
      ["punctuation", "."],
      ["function", "b"],
      ["punctuation", "("],
      ["number", "1"],
      ["punctuation", ")"],
      ["keyword", "using"],
      ["punctuation", "("],
      ["variable", "$c"],
      ["punctuation", ")"],
      ["property", "d"],
      ["punctuation", ":"],
      ["variable", "$c"],
    ]);
  });
});

describe("at-rules", () => {
  it("reads @use and @forward over the line ends they allow", () => {
    expect(pairs('@use "a" as b with\n  ($c: 1)\n.x')).toEqual([
      ["keyword", "@use"],
      ["string", '"a"'],
      ["keyword", "as"],
      ["namespace", "b"],
      ["keyword", "with"],
      ["punctuation", "("],
      ["variable", "$c"],
      ["punctuation", ":"],
      ["number", "1"],
      ["punctuation", ")"],
      ["selector_class", ".x"],
    ]);
    expect(pairs('@forward "a" as b-* show c,\n  $d')).toEqual([
      ["keyword", "@forward"],
      ["string", '"a"'],
      ["keyword", "as"],
      ["namespace", "b-"],
      ["operator", "*"],
      ["keyword", "show"],
      ["function", "c"],
      ["punctuation", ","],
      ["variable", "$d"],
    ]);
  });

  it("reads control flow, a loop's head over line ends", () => {
    expect(of_type("@each $a,\n  $b in $c\n  .x\n    y: z", "keyword")).toEqual(["@each", "in"]);
    expect(of_type("@for $i from 1\n  through 3\n  .x\n    y: z", "property")).toEqual(["y"]);
    expect(of_type("@if $a\n  b: c\n@else if $d\n  e: f\n@else\n  g: h", "keyword")).toEqual([
      "@if",
      "@else",
      "if",
      "@else",
    ]);
  });

  it("reads @debug, @warn, @error, @return and @at-root", () => {
    expect(of_type('@debug 1\n@warn "a"\n@error b\n=m\n  @return 1', "keyword")).toEqual([
      "@debug",
      "@warn",
      "@error",
      "=",
      "@return",
    ]);
    expect(pairs("@at-root .a\n  b: c")).toEqual([
      ["keyword", "@at-root"],
      ["selector_class", ".a"],
      ["property", "b"],
      ["punctuation", ":"],
      ["identifier", "c"],
    ]);
  });

  it("reads an unquoted @import url as a string", () => {
    expect(pairs('@import foo/bar, "baz"')).toEqual([
      ["keyword", "@import"],
      ["string", "foo/bar"],
      ["punctuation", ","],
      ["string", '"baz"'],
    ]);
  });

  // dart-sass's importArgument reads a media query after a quoted url or a
  // url(), and reads an unquoted url to a comma or the line end
  it("reads an @import's media query after a quoted url", () => {
    expect(pairs('@import "a" screen and (min-width: 1px), print')).toEqual([
      ["keyword", "@import"],
      ["string", '"a"'],
      ["keyword", "screen"],
      ["keyword", "and"],
      ["punctuation", "("],
      ["property", "min-width"],
      ["punctuation", ":"],
      ["number", "1"],
      ["unit", "px"],
      ["punctuation", "),"],
      ["keyword", "print"],
    ]);
    expect(pairs("@import url(a.css) print")).toEqual([
      ["keyword", "@import"],
      ["function", "url"],
      ["punctuation", "("],
      ["string", "a.css"],
      ["punctuation", ")"],
      ["keyword", "print"],
    ]);
    expect(pairs("@import 'a', b c, 'd' e")).toEqual([
      ["keyword", "@import"],
      ["string", "'a'"],
      ["punctuation", ","],
      ["string", "b"],
      ["string", "c"],
      ["punctuation", ","],
      ["string", "'d'"],
      ["keyword", "e"],
    ]);
  });

  it("reads CSS at-rules with Sass expressions in their preludes", () => {
    expect(pairs("@media screen and (min-width: $a + 1px)\n  .b\n    c: d").slice(0, 10)).toEqual([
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
  });
});

describe("expressions", () => {
  it("styles functions, module members and map keys", () => {
    expect(pairs("$a: math.div(1px, map.$b) (c: 1)").slice(2)).toEqual([
      ["namespace", "math"],
      ["punctuation", "."],
      ["function", "div"],
      ["punctuation", "("],
      ["number", "1"],
      ["unit", "px"],
      ["punctuation", ","],
      ["namespace", "map"],
      ["punctuation", "."],
      ["variable", "$b"],
      ["punctuation", ")"],
      ["punctuation", "("],
      ["property", "c"],
      ["punctuation", ":"],
      ["number", "1"],
      ["punctuation", ")"],
    ]);
  });

  it("reads numbers, units, colors and signs", () => {
    expect(pairs("$a: 1px-2px -$b #fff #ab 10%").slice(2)).toEqual([
      ["number", "1"],
      ["unit", "px"],
      ["operator", "-"],
      ["number", "2"],
      ["unit", "px"],
      ["operator", "-"],
      ["variable", "$b"],
      ["number", "#fff"],
      ["identifier", "#ab"],
      ["number", "10"],
      ["unit", "%"],
    ]);
  });

  it("reads url() with url contents as one string, else as a call", () => {
    expect(pairs("$a: url(//x.com/a?b) url($c)").slice(2)).toEqual([
      ["function", "url"],
      ["punctuation", "("],
      ["string", "//x.com/a?b"],
      ["punctuation", ")"],
      ["function", "url"],
      ["punctuation", "("],
      ["variable", "$c"],
      ["punctuation", ")"],
    ]);
  });

  it("ends a string at its line end", () => {
    expect(of_type('.a\n  b: "c\n  d: e', "property")).toEqual(["b", "d"]);
  });
});

describe("as scss reads them", () => {
  // `$` got no token and the name after it was an identifier, so `$b` looked half styled
  it("reads `$` and a name in a custom property's value as one plain word", () => {
    expect(pairs(".a\n  --x: $b\n").slice(1)).toEqual([
      ["css_variable", "--x"],
      ["punctuation", ":"],
      ["identifier", "$b"],
    ]);
    expect(of_type(".a\n  --x: $b\n", "variable")).toEqual([]);
  });

  // the suffix after `#{&}` was a plain selector, where after `&` it is a class
  it("styles a suffix after `#{&}` as after `&`", () => {
    expect(pairs(".a\n  @at-root #{&}__x\n    b: c\n").slice(2, 6)).toEqual([
      ["punctuation", "#{"],
      ["selector", "&"],
      ["punctuation", "}"],
      ["selector_class", "__x"],
    ]);
    expect(of_type(".a\n  #{$p}__x\n    b: c\n", "selector_class")).toEqual([".a"]);
  });
});
