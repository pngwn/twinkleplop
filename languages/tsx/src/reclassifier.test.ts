// TSX runs the TypeScript pipeline over its own grammar, and the two
// grammars do not agree on every token type. the brace-kind rules have to
// match on what the TSX grammar actually emits.

import { describe, expect, it } from "vitest";
import { FRAME_BRACKET_BRACE, reclassify, tokenize as raw_tokenize } from "@twinkleplop/core";
import { ts_frame_track } from "@twinkleplop/typescript";
import { grammar, tokenize as make_language } from "./index.js";

const language = make_language();

function brace_kinds(input: string): string[] {
  const raw = raw_tokenize(input, grammar);
  const out = reclassify([ts_frame_track])(input, raw);
  const frames = out.frames;
  if (frames === undefined) throw new Error("no frame table");
  return frames.frames
    .filter((f) => f.bracket === FRAME_BRACKET_BRACE)
    .map((f) => frames.kind_names[f.kind]);
}

function type_of(input: string, value: string): string | undefined {
  const result = language(input);
  for (let i = 0; i < result.tokens.length / 3; i++) {
    const start = result.tokens[i * 3 + 1];
    const end = result.tokens[i * 3 + 2];
    if (input.slice(start, end) === value) return result.token_types[result.tokens[i * 3]];
  }
  return undefined;
}

describe("TSX stars", () => {
  it("tags the star of `import type * as X` `constant`", () => {
    expect(type_of('import type * as T from "./t";', "*")).toBe("constant");
    expect(type_of('import type * as T from "./t";', "T")).toBe("namespace");
  });

  it("tags a generator method's star `keyword`", () => {
    expect(type_of("class A { *m(): Generator<number> {} }", "*")).toBe("keyword");
  });
});

describe("TSX optional annotations", () => {
  // the TSX grammar splits `x?:` into `?` and `:` too.
  it("promotes the return of a function type on an optional member", () => {
    expect(type_of("interface I { f?: (n: number) => R | void }", "R")).toBe("type");
    expect(type_of("interface I { f?: (n: number) => R }", "R")).toBe("type");
  });

  it("promotes an optional parameter's annotation", () => {
    expect(type_of("function g(props?: Props) {}", "Props")).toBe("type");
  });
});

describe("TSX frame kinds — return types", () => {
  it("a body brace behind a builtin-typed return is a block", () => {
    expect(brace_kinds('function f(u: S["unit"]): string { return ""; }')).toEqual(["block"]);
    expect(brace_kinds("function f(): number { return 1; }")).toEqual(["block"]);
    expect(brace_kinds("function f(): Promise<string> { return p; }")).toEqual(["block"]);
  });

  it("a statement opening such a body is not read as a member", () => {
    const src =
      'function f(u: S["unit"]): string {\n  switch (u) {\n    case "b": {\n      return "x";\n    }\n  }\n}';
    expect(type_of(src, "switch")).toBe("keyword");
    expect(brace_kinds(src)).toEqual(["block", "block", "block"]);
  });
});

describe("TSX parameters — later parameters inside a member body", () => {
  it("an object type's function-typed member", () => {
    const src = "type U = { f: (a: string, b: number) => void };";
    expect(type_of(src, "a")).toBe("parameter");
    expect(type_of(src, "b")).toBe("parameter");
  });

  it("an interface method signature", () => {
    const src = "interface I { f(a: string, b: number): void }";
    expect(type_of(src, "a")).toBe("parameter");
    expect(type_of(src, "b")).toBe("parameter");
  });

  it("an interface member's function type reads its names alike", () => {
    const src = "interface I { g: (c: string, d: number) => void }";
    expect(type_of(src, "d")).not.toBe("property");
    expect(type_of(src, "d")).toBe(type_of(src, "c"));
  });

  it("an object literal's arrow", () => {
    expect(type_of("const o = { f: (a: string, b: number) => a };", "b")).toBe("parameter");
  });
});

describe("TSX tuple labels", () => {
  it("labels are properties and their types stay types", () => {
    const src = "type Pair = [first: string, ...rest: number[]];";
    expect(type_of(src, "first")).toBe("property");
    expect(type_of(src, "rest")).toBe("property");
    expect(type_of(src, "string")).toBe("type");
    expect(type_of(src, "number")).toBe("type");
  });
});

describe("TSX casts in expression containers", () => {
  it("a cast in a jsx expression container keeps its type", () => {
    expect(type_of("const el = <p>Count: {count as Foo}</p>;", "Foo")).toBe("type");
  });

  it("an import rename is not a cast", () => {
    expect(type_of('import { a as b } from "m";', "b")).toBe("identifier");
  });
});

describe("TSX `<` after whitespace in a would-be tag", () => {
  it("a defaulted type parameter is not a jsx tag", () => {
    expect(type_of("interface S { new <T = any>(v?: T[]): S; }", "any")).toBe("type");
    expect(type_of("const g = <T = unknown,>(x: T) => x;", "unknown")).toBe("type");
  });

  it("attributes after whitespace still open a tag", () => {
    expect(type_of('const el = <div className="x" />;', "div")).toBe("tag_name");
    expect(type_of("const el = <Foo bar = {1} />;", "bar")).toBe("attr_name");
    expect(type_of("const el = <Foo\n  bar={1}\n/>;", "bar")).toBe("attr_name");
  });
});

describe("TSX comparisons that look like type arguments", () => {
  it("a logical operator between the angles makes them comparisons", () => {
    const src = "if (a < b && c > (d + 1)) { go(); }";
    expect(type_of(src, "a")).toBe("identifier");
    expect(type_of(src, "b")).toBe("identifier");
    expect(type_of(src, "c")).toBe("identifier");
    expect(type_of(src, "<")).toBe("operator");
    expect(type_of(src, ">")).toBe("operator");
  });

  it("holds inside a jsx expression container", () => {
    const src = "const el = <p>{a < b && c > (d) ? x : y}</p>;";
    expect(type_of(src, "a")).toBe("identifier");
    expect(type_of(src, "b")).toBe("identifier");
    expect(type_of(src, "c")).toBe("identifier");
  });

  it("type arguments keep their reading", () => {
    const src = "const r = pick<A | B>(x);";
    expect(type_of(src, "pick")).toBe("function");
    expect(type_of(src, "A")).toBe("type");
    expect(type_of(src, "<")).toBe("punctuation");
  });
});

describe("TSX regex after a control-statement head", () => {
  it("a slash after the head opens a regex", () => {
    expect(type_of("if (x) /foo/.test(y);", "/foo/")).toBe("regex");
    expect(type_of("while (a < b) /re/.test(y);", "/re/")).toBe("regex");
  });

  it("jsx in a call inside the head still reads as jsx", () => {
    const src = "if (seen.has(<Foo a={1} />)) /re/.test(x);";
    expect(type_of(src, "Foo")).toBe("tag_name");
    expect(type_of(src, "a")).toBe("attr_name");
    expect(type_of(src, "/re/")).toBe("regex");
  });

  it("a slash after a call or a group still divides", () => {
    expect(type_of("x = f(a) / 2 / b;", "/")).toBe("operator");
    expect(type_of("if (a) (b) / 2 / c;", "/")).toBe("operator");
  });
});

describe("TSX regex after a value", () => {
  const regexes = (src: string) => {
    const result = language(src);
    const out: string[] = [];
    for (let i = 0; i < result.tokens.length; i += 3) {
      if (result.token_types[result.tokens[i]] === "regex")
        out.push(src.slice(result.tokens[i + 1], result.tokens[i + 2]));
    }
    return out;
  };

  // the regexes each line must read, and no other
  const cases: [string, string[]][] = [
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
    expect(type_of("x = of / 2;", "of")).toBe("identifier");
    expect(type_of("for (const x of xs) y;", "of")).toBe("keyword");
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
    const kind = (src: string, word: string) => type_of(src, word);
    const read = (sp: string) => [
      kind(`${sp}import x from 'y';`, "import"),
      kind(`return${sp}x;`, "return"),
      regexes(`x${sp}=${sp}/a/g.test(s);`),
    ];
    expect(SPACES.map(read)).toEqual(SPACES.map(() => ["keyword", "keyword", ["/a/g"]]));
  });

  it("a tab, vertical tab, form feed or space or line break outside ascii reads as a space between tokens", () => {
    const kind = (src: string, word: string) => type_of(src, word);
    const read = (sp: string) => [
      kind(`for${sp}(const x of y) {}`, "of"),
      regexes(`for${sp}(x of /a/.x) {}`),
      regexes(`if${sp}(a)${sp}/b/.test(s);`),
      regexes(`while${sp}(a)${sp}/b/.test(s);`),
      regexes(`f(a${sp}, /b/);`),
      type_of(`x = <A${sp}b={1} />;`, "b"),
    ];
    const spaces = ["\t", "\v", "\f", ...SPACES];
    expect(spaces.map(read)).toEqual(
      spaces.map(() => ["keyword", ["/a/"], ["/b/"], ["/b/"], ["/b/"], "attr_name"]),
    );
  });
});

describe("TSX keywords and names around a regex", () => {
  const kind = (src: string, word: string) => type_of(src, word);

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
    ["if (of! /= 2) b;", "/=", "operator"],
    ["x = `${of! /= 2}`;", "/=", "operator"],
    ["f(let);", "let", "identifier"],
    ["x = get.y;", "get", "identifier"],
    ["if (a < of) b;", "of", "identifier"],
    ["let [a] = b;", "let", "keyword"],
    ["for (const x of [1]) y;", "of", "keyword"],
    ["f(type, a);", "type", "identifier"],
    ["x = declare.y;", "declare", "identifier"],
    ["x = as.y;", "as", "identifier"],
    ["x = a as (b | c);", "as", "keyword"],
    ["import type { A } from 'a';", "type", "keyword"],
    ["x = <div>{a}{{ b: 1 }.b}</div>;", "b", "property"],
    ["for (const x of <A />) y;", "of", "keyword"],
    ["for (const x of <>{a}</>) y;", "of", "keyword"],
    ["f(/a/, module);", "module", "identifier"],
    ["x = module.id / 2;", "module", "identifier"],
    ['declare module "a" {}', "module", "keyword"],
    ["module A {}", "module", "keyword"],
    ["const f = async <T,>(x: T) => x;", "async", "keyword"],
  ];

  it("reads each word by what follows it", () => {
    expect(cases.map(([src, word]) => [src, word, kind(src, word)])).toEqual(cases);
  });
});

describe("TSX contextual keywords before each token they may stand before", () => {
  const kind = (src: string, word: string) => type_of(src, word);

  // each line, a word in it and the kind that word must read as
  const cases = [
    ["const x = y as\n  | A\n  | B;", "as", "keyword"],
    ["const x = y as\n  | A\n  | B;", "B", "type"],
    ["const x = y as | A | B;", "as", "keyword"],
    ["const x = y as & A;", "as", "keyword"],
    ["const x = y as & A;", "A", "type"],
    ["f(y as\n  & A\n  & B);", "as", "keyword"],
    ["let v = x satisfies\n  | A\n  | B;", "satisfies", "keyword"],
    ["let v = x satisfies\n  | A\n  | B;", "B", "type"],
    ["let v = x satisfies & A;", "satisfies", "keyword"],
    ["function f(x: unknown): x is | A | B { return true; }", "is", "keyword"],
    ["function f(x: unknown): x is & A { return true; }", "is", "keyword"],
    ["function f(x: unknown): asserts x is\n  | A\n  | B {}", "is", "keyword"],
    ["type K = keyof -1;", "keyof", "keyword"],
    ["let w: readonly { a: string }[] = [];", "readonly", "keyword"],
    ["type W = readonly -1[];", "readonly", "keyword"],
    ["class C { constructor(readonly ...a: X[]) {} }", "readonly", "keyword"],
    ["class C { constructor(public { a }: X) {} }", "public", "keyword"],
    ["class C { constructor(private ...a: X[]) {} }", "private", "keyword"],
    ["class A { declare [k]: 1; }", "declare", "keyword"],
    ["x = a as (b | c);", "as", "keyword"],
    ["x = y as { a: 1 }[];", "as", "keyword"],
    ["let w: readonly [a: string] = ['a'];", "readonly", "keyword"],
    ["class A { readonly #y = 2; }", "readonly", "keyword"],
    ["x = as + 1;", "as", "identifier"],
    ["x = readonly / 2;", "readonly", "identifier"],
    ["x = declare.y;", "declare", "identifier"],
    ["x = keyof / 2;", "keyof", "identifier"],
  ];

  it("reads each word by what follows it", () => {
    expect(cases.map(([src, word]) => [src, word, kind(src, word)])).toEqual(cases);
  });
});

describe("TSX a slash after an object literal in a control head", () => {
  const regexes = (src: string) => {
    const result = language(src);
    const out: string[] = [];
    for (let i = 0; i < result.tokens.length; i += 3) {
      if (result.token_types[result.tokens[i]] === "regex")
        out.push(src.slice(result.tokens[i + 1], result.tokens[i + 2]));
    }
    return out;
  };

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

describe("TSX of before a run of operators", () => {
  const kind = (src: string, word: string) => type_of(src, word);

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

describe("TSX keywords in a static block", () => {
  const kind = (src: string, word: string) => type_of(src, word);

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

describe("TSX element type arguments", () => {
  function tokens_of(input: string): string[] {
    const result = language(input);
    const out: string[] = [];
    for (let i = 0; i < result.tokens.length / 3; i++) {
      const type = result.token_types[result.tokens[i * 3]];
      out.push(`${type}:${input.slice(result.tokens[i * 3 + 1], result.tokens[i * 3 + 2])}`);
    }
    return out;
  }

  it("reads a self-closing element's type arguments as types", () => {
    expect(tokens_of("<Select<Item> value={selected} />\nconst after = 1;")).toEqual([
      "punctuation:<",
      "tag_name:Select",
      "punctuation:<",
      "type:Item",
      "punctuation:>",
      "attr_name:value",
      "operator:=",
      "punctuation:{",
      "identifier:selected",
      "punctuation:}",
      "punctuation:/>",
      "keyword:const",
      "constant:after",
      "operator:=",
      "number:1",
      "punctuation:;",
    ]);
  });

  it("closes an element with children after its type arguments", () => {
    expect(tokens_of("const a = <List<string> items={xs}>hi</List>; let b = 2")).toEqual([
      "keyword:const",
      "constant:a",
      "operator:=",
      "punctuation:<",
      "tag_name:List",
      "punctuation:<",
      "type:string",
      "punctuation:>",
      "attr_name:items",
      "operator:=",
      "punctuation:{",
      "identifier:xs",
      "punctuation:}>",
      "punctuation:</",
      "tag_name:List",
      "punctuation:>;",
      "keyword:let",
      "identifier:b",
      "operator:=",
      "number:2",
    ]);
  });

  it("reads several and nested type arguments as types", () => {
    const multi = "<Table<Row, Key> rows={rows} />";
    expect(type_of(multi, "Row")).toBe("type");
    expect(type_of(multi, "Key")).toBe("type");
    expect(type_of(multi, "rows")).toBe("attr_name");
    const nested = "<Grid<Map<K, V>>>{cells}</Grid>";
    expect(type_of(nested, "Map")).toBe("type");
    expect(type_of(nested, "V")).toBe("type");
    expect(type_of(nested, ">>")).toBe("punctuation");
    expect(type_of(nested, "cells")).toBe("identifier");
  });

  it("matches the type arguments of a generic call", () => {
    const args = '<{ name: string; save: () => void }, "a" | "b", T[]>';
    const element = tokens_of(`<Form${args} />`).slice(2, -1);
    const call = tokens_of(`use${args}()`).slice(1, -1);
    expect(element).toEqual(call);
  });
});

describe("TSX as and satisfies after a line break", () => {
  const kinds = (src: string, word: string) => {
    const r = language(src);
    const out: string[] = [];
    for (let i = 0; i < r.tokens.length / 3; i++)
      if (src.slice(r.tokens[i * 3 + 1], r.tokens[i * 3 + 2]) === word)
        out.push(r.token_types[r.tokens[i * 3]] === "keyword" ? "keyword" : "name");
    return out;
  };
  const breaks = ["\n", "\r\n", "\u2028", "\u2029", "\n  // c\n", "/* a\n */"];

  it("as and satisfies after a line break are names or types after a finished expression", () => {
    const read = (br: string) => [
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
    const read = (br: string) => [
      kinds(`import { a${br}as b } from "c";`, "as"),
      kinds(`export { a,${br}b${br}as c };`, "as"),
      kinds(`export { "a"${br}as b };`, "as"),
      kinds(`import *${br}as ns from "c";`, "as"),
      kinds(`f(a${br}as T);`, "as"),
      kinds(`f(a${br}satisfies T);`, "satisfies"),
      kinds(`x = [a${br}as T];`, "as"),
      kinds(`import { type a${br}as b } from "c";`, "as"),
      kinds(`export { type a${br}as b };`, "as"),
      kinds(`export${br}as namespace Foo;`, "as"),
      kinds(`type M<T> = { [K in keyof T${br}as K]: T[K] };`, "as"),
      kinds(`type M<T> = { [K in keyof T${br}satisfies K]: T[K] };`, "satisfies"),
    ];
    expect(breaks.map(read)).toEqual(
      breaks.map(() => [
        ["keyword"],
        ["keyword"],
        ["keyword"],
        ["keyword"],
        ["keyword"],
        ["keyword"],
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

describe("TSX keywords only match whole names", () => {
  const regexes = (src: string) => {
    const result = language(src);
    const out: string[] = [];
    for (let i = 0; i < result.tokens.length; i += 3) {
      if (result.token_types[result.tokens[i]] === "regex")
        out.push(src.slice(result.tokens[i + 1], result.tokens[i + 2]));
    }
    return out;
  };
  // the types of every token reading exactly `word`
  const kinds = (src: string, word: string) => {
    const result = language(src);
    const out: string[] = [];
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
  const forms = (n: string) => [
    `x = ${n} / 2 / b;`,
    `f(${n} / 2 / b);`,
    `f((${n} / 2 / b));`,
    `f((a, ${n} / 2 / b));`,
    `f((a + ${n} / 2 / b));`,
    `if ((${n} / 2 / b)) c;`,
    `x = [(${n} / 2 / b)];`,
  ];

  it("a name holding a keyword's letters is one name, and a slash after it divides", () => {
    const read = (n: string) => forms(n).map((src) => [src, regexes(src), kinds(src, n)]);
    const want = (n: string) => forms(n).map((src) => [src, [], ["identifier"]]);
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

describe("TSX tag names holding a keyword", () => {
  it("a tag name ending in extends is a tag, not a type parameter list", () => {
    expect(type_of("const a = <Aextends />;", "Aextends")).toBe("tag_name");
    expect(type_of("const a = <Aextends x={1} />;", "<")).toBe("punctuation");
    expect(type_of("const f = <T extends X>(a: T) => a;", "<")).toBe("operator");
  });
});

describe("TSX type as a name", () => {
  const typed = (src: string) => {
    const result = language(src);
    const out: string[] = [];
    for (let i = 0; i < result.tokens.length; i += 3) {
      if (result.token_types[result.tokens[i]] === "type")
        out.push(src.slice(result.tokens[i + 1], result.tokens[i + 2]));
    }
    return out;
  };

  it("a name called type arms no alias, so the right side of its = is not a type", () => {
    const cases = ["const type = result.x;", "type = foo.bar;", "let type = foo;"];
    expect(cases.map((src) => [src, typed(src)])).toEqual(cases.map((src) => [src, []]));
    expect(typed("type A = B | C;")).toEqual(["A", "B", "C"]);
  });

  it("a call of a word that is a keyword only in some places reads like any call", () => {
    const words = ["get", "from", "of", "type"];
    expect(words.map((w) => type_of(`${w}(a);`, w))).toEqual(words.map(() => "function"));
  });
});

describe("TSX regex or division by what the slash follows", () => {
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
      ["x = type as T;", "type", "name"],
      ["for (const type of xs) {}", "type", "name"],
      ["type as = A;", "type", "keyword"],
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

  it("a class with no name keeps implements as a keyword and names what it implements", () => {
    const input = "export default class implements Foo {}";
    expect(word(input, "implements")).toBe("keyword");
    expect(word(input, "Foo")).toBe("class_name");
  });

  it("enum after a case label is a keyword and names the enum", () => {
    const input = "switch (a) { case 1: enum satisfies {} }";
    expect(word(input, "enum")).toBe("keyword");
    expect(word(input, "satisfies")).toBe("identifier");
  });

  it("type after a case label starts a type alias", () => {
    const input = "switch (a) { case 1: type as<T> = T; }";
    expect(word(input, "type")).toBe("keyword");
    expect(word(input, "T", 1)).toBe("type");
  });

  it("let used as a name before as is a name", () => {
    expect(word("f((a.y2 in let as T))", "let")).toBe("identifier");
  });

  it("a type alias in a block names a type", () => {
    expect(word("{ type A = string }", "A")).toBe("type");
  });
});

describe("TSX a slash read as division, a brace or a group after it", () => {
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
  it("a method in the object type a function declaration returns is a function", () => {
    const input =
      "declare function f(c: C): {\n  get(): T;\n  release(node: T): void;\n};\nfunction g(): { start(): any } {}";
    expect([last_kind(input, "release"), last_kind(input, "start")]).toEqual([
      "function",
      "function",
    ]);
  });
});
