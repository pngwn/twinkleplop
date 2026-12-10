import fs from "node:fs";
import path from "node:path";
import { tokenize as core_tokenize } from "@twinkleplop/core";
import { verify } from "@twinkleplop/core/compile";
import { describe, expect, it, test } from "vitest";
import { grammar, language, raw_grammar, tokenize } from "./index.js";

const test_dir = path.join(import.meta.dirname, "..", "test");

const input_files = fs
  .readdirSync(test_dir)
  .filter((file) => file.endsWith(".java"))
  .sort()
  .map((file) => [
    file.replace(/\.java$/, ""),
    fs.readFileSync(path.join(test_dir, file), "utf-8"),
  ]);

const output_modules = import.meta.glob("../test/*.output.js", { eager: true }) as Record<
  string,
  { test: unknown }
>;
const outputs = new Map(
  Object.entries(output_modules).map(([file, module]) => [
    path.basename(file).replace(/\.output\.js$/, ""),
    module.test,
  ]),
);

const read = tokenize();

function get_tokens(input: string) {
  const result = read(input);
  const tokens = [];
  for (let i = 0; i < result.tokens.length / 3; i++) {
    const type = result.token_types[result.tokens[i * 3]];
    const start = result.tokens[i * 3 + 1];
    const end = result.tokens[i * 3 + 2];
    tokens.push({ type, start, end, match: input.substring(start, end) });
  }
  return tokens;
}

// [type, text] of each token, whitespace left out
const pairs = (input: string) => get_tokens(input).map(({ type, match }) => [type, match]);
const type_of = (input: string, text: string, nth = 0) =>
  get_tokens(input).filter((t) => t.match === text)[nth]?.type;

describe("Java Grammar", () => {
  test("verify", () => {
    expect(verify(raw_grammar)).toEqual([]);
  });

  for (const [name, input] of input_files) {
    it(`should tokenize ${name}`, () => {
      expect(outputs.has(name)).toBe(true);
      expect(get_tokens(input)).toEqual(outputs.get(name));
    });
  }
});

describe("type arguments", () => {
  it("reads `<` and `>` as punctuation around types", () => {
    expect(pairs("Map<String, List<Integer>> m")).toEqual([
      ["class_name", "Map"],
      ["punctuation", "<"],
      ["class_name", "String"],
      ["punctuation", ","],
      ["class_name", "List"],
      ["punctuation", "<"],
      ["class_name", "Integer"],
      ["punctuation", ">>"],
      ["identifier", "m"],
    ]);
  });

  it("reads comparisons as operators", () => {
    for (const src of [
      "a < b && c > d",
      "a < b || c > d",
      "i < n; i > 0",
      "a < size >> 1",
      "a < b >= c",
      "x < 10 ? y : z > w",
      "a < (b) > c",
    ]) {
      expect([src, type_of(src, "<")]).toEqual([src, "operator"]);
    }
  });

  it("reads wildcards, bounds, arrays, annotations and the diamond", () => {
    for (const src of [
      "List<? extends Number> a",
      "Comparable<? super T> b",
      "<T extends A & B<T>> void f()",
      "Map<int[], String[]> c",
      "List<@NonNull String> d",
      "Outer<A>.Inner<B> e",
      "A<B<C<D<E<F<G<H>>>>>>> deep",
    ]) {
      expect([src, type_of(src, "<")]).toEqual([src, "punctuation"]);
    }
    expect(type_of("new HashMap<> ()", "<>")).toBe("punctuation");
    expect(type_of("Collections.<T>emptyList()", ".<")).toBe("punctuation");
  });

  it("reads a list nested past eight deep, or holding a comment, as operators", () => {
    expect(type_of("A<B<C<D<E<F<G<H<I<J>>>>>>>>> x", "<")).toBe("operator");
    expect(type_of("List</* c */ String> x", "<")).toBe("operator");
  });

  it("reads an unclosed list as an operator and the next line as alone", () => {
    const tail = "int after = 1;";
    const tokens = get_tokens(`Map<String, List<Integer m;\n${tail}`);
    expect(tokens.find((t) => t.match === "<")?.type).toBe("operator");
    const after = tokens.filter((t) => t.start > 27).map(({ type, match }) => [type, match]);
    expect(after).toEqual(pairs(tail));
  });
});

describe("names", () => {
  it("reads names by shape", () => {
    expect(pairs("foo(x); Foo y; MAX_SIZE; T t; URL url; X1 x; _a; $b(")).toEqual([
      ["function", "foo"],
      ["punctuation", "("],
      ["identifier", "x"],
      ["punctuation", ");"],
      ["class_name", "Foo"],
      ["identifier", "y"],
      ["punctuation", ";"],
      ["constant", "MAX_SIZE"],
      ["punctuation", ";"],
      ["class_name", "T"],
      ["identifier", "t"],
      ["punctuation", ";"],
      ["class_name", "URL"],
      ["identifier", "url"],
      ["punctuation", ";"],
      ["class_name", "X1"],
      ["identifier", "x"],
      ["punctuation", ";"],
      ["identifier", "_a"],
      ["punctuation", ";"],
      ["function", "$b"],
      ["punctuation", "("],
    ]);
  });

  it("reads the name after `new` as a class name and after `::` as a function", () => {
    expect(type_of("new URL(s)", "URL")).toBe("class_name");
    expect(type_of("String::valueOf", "valueOf")).toBe("function");
    expect(type_of("ArrayList::new", "new")).toBe("keyword");
  });

  it("reads non-ASCII names as one name", () => {
    expect(pairs("int größe = naïve(ü);")).toEqual([
      ["keyword", "int"],
      ["identifier", "größe"],
      ["operator", "="],
      ["function", "naïve"],
      ["punctuation", "("],
      ["identifier", "ü"],
      ["punctuation", ");"],
    ]);
  });
});

describe("contextual keywords", () => {
  it("reads them as keywords where a name follows", () => {
    for (const [src, word] of [
      ["var x = 1;", "var"],
      ["record Point(int x) {}", "record"],
      ["sealed interface S permits A {}", "sealed"],
      ["sealed interface S permits A {}", "permits"],
      ["non-sealed class C {}", "non-sealed"],
      ["requires transitive java.sql;", "transitive"],
      ["exports a.b to c;", "to"],
      ["provides A with B;", "with"],
      ["open module m {}", "open"],
      ["yield x;", "yield"],
      ["yield -1;", "yield"],
      ['yield "a";', "yield"],
      ["yield\n  switch (x) { default -> 1; };", "yield"],
      ["yield (I) () -> 3;", "yield"],
      ["yield ++a;", "yield"],
      ["yield", "yield"],
    ]) {
      expect([src, type_of(src, word)]).toEqual([src, "keyword"]);
    }
  });

  it("reads them as names elsewhere", () => {
    for (const [src, word] of [
      ["record.value();", "record"],
      ["int var = 1;", "var"],
      ["to instanceof String", "to"],
      ["x = sealed && open;", "sealed"],
      ["Thread.yield();", "yield"],
      ["when(mock.get()).thenReturn(1);", "when"],
      ["obj.record", "record"],
      ["int yield = 1;", "yield"],
      ["int yield, x;", "yield"],
      ["yield[0] = 5;", "yield"],
      ["foo(yield);", "yield"],
      ["yield == 1", "yield"],
      ["yield++;", "yield"],
      ["String[] yield() {}", "yield"],
      ["yield instanceof String", "yield"],
    ]) {
      expect([src, type_of(src, word)]).not.toEqual([src, "keyword"]);
    }
  });

  it("reads `when` as a keyword only in a case label", () => {
    const src = "case Point p when p.x() > 0 -> when(p);";
    expect(type_of(src, "when", 0)).toBe("keyword");
    expect(type_of(src, "when", 1)).toBe("function");
  });

  it("ends a case label at `;`, `{` or `}` when no `->` or `:` comes", () => {
    expect(type_of("case A; when(x);", "when")).toBe("function");
    expect(type_of("case A } when(x);", "when")).toBe("function");
  });
});

describe("literals", () => {
  it("reads every escape", () => {
    const b = "\\";
    const escapes = ["n", "t", "s", '"', "'", b, "0", "7", "12", "377", "u0041", "uuu00e9"];
    for (const e of escapes) {
      const src = `"a${b}${e}z"`;
      expect([e, pairs(src)]).toEqual([
        e,
        [
          ["string", '"a'],
          ["string_escape", b + e],
          ["string", 'z"'],
        ],
      ]);
    }
    // `\400` is `\40` then `0`; `\u12` is a short escape
    expect(type_of(`"${b}400"`, `${b}40`)).toBe("string_escape");
    expect(type_of(`"${b}u12"`, `${b}u12`)).toBe("string_escape");
  });

  it("ends a string or char at the line end", () => {
    expect(pairs('"open\nint x;')).toEqual([
      ["string", '"open'],
      ["keyword", "int"],
      ["identifier", "x"],
      ["punctuation", ";"],
    ]);
    expect(pairs("'x\nint y;")[1]).toEqual(["keyword", "int"]);
    expect(pairs('"a\\\nint y;')[2]).toEqual(["keyword", "int"]);
    expect(pairs('"open\r\nint x;')[1]).toEqual(["keyword", "int"]);
  });

  it('reads a text block to the first `"""`, escapes and line ends inside', () => {
    const src = '"""\n  a "b" ""\\"""\n  c \\\n  d"""; int x;';
    const tokens = pairs(src);
    expect(tokens.slice(-4)).toEqual([
      ["punctuation", ";"],
      ["keyword", "int"],
      ["identifier", "x"],
      ["punctuation", ";"],
    ]);
    expect(tokens.filter(([type]) => type === "string_escape")).toEqual([
      ["string_escape", '\\"'],
      ["string_escape", "\\"],
    ]);
  });

  it("reads every number form as one number", () => {
    for (const n of [
      "0",
      "42",
      "1_000",
      "0777",
      "0_7",
      "1L",
      "0xFF",
      "0X1_aL",
      "0b1010",
      "0B1_0L",
      "1.5",
      "1e3",
      "1.5e-3",
      "2E+10",
      ".5",
      "1.",
      "1e3f",
      "3.14F",
      "2f",
      ".5f",
      "1.f",
      "1d",
      "2.5D",
      "0x1.8p3",
      "0x.8p1",
      "0x1p-2f",
      "0X1P+10d",
    ]) {
      expect([n, pairs(`x = ${n};`)[2]]).toEqual([n, ["number", n]]);
    }
  });
});

describe("doc comments", () => {
  it("reads block tags, the `@param` name and the `@throws` type", () => {
    expect(
      pairs("/**\n * @param a the value\n * @throws java.io.IOException if\n */").filter(
        ([type]) => type !== "comment",
      ),
    ).toEqual([
      ["keyword", "@param"],
      ["parameter", "a"],
      ["keyword", "@throws"],
      ["class_name", "java.io.IOException"],
    ]);
  });

  it("reads an `@` mid-line as text and inline tags as keywords", () => {
    const src = "/** mail a@b.c, {@code x} and {@link A#b} */";
    expect(pairs(src).filter(([type]) => type !== "comment")).toEqual([
      ["keyword", "@code"],
      ["keyword", "@link"],
    ]);
  });

  it("ends an inline tag and its braces at `*/`", () => {
    const src = "/** {@code a { b { c { d */ int x;";
    expect(pairs(src).slice(-3)).toEqual([
      ["keyword", "int"],
      ["identifier", "x"],
      ["punctuation", ";"],
    ]);
  });

  it("reads `///` lines as doc comments that end at the line end", () => {
    expect(pairs("/// @param x {@code y\nint z;")).toEqual([
      ["comment", "/// "],
      ["keyword", "@param"],
      ["comment", " "],
      ["parameter", "x"],
      ["comment", " {"],
      ["keyword", "@code"],
      ["comment", " y"],
      ["keyword", "int"],
      ["identifier", "z"],
      ["punctuation", ";"],
    ]);
  });

  it("reads `/**/` as an empty comment, not a doc comment", () => {
    expect(pairs("/**/ int x;")).toEqual([
      ["comment", "/**/"],
      ["keyword", "int"],
      ["identifier", "x"],
      ["punctuation", ";"],
    ]);
  });
});

describe("stack balance", () => {
  // every construct that enters a state, repeated past the 256-frame stack,
  // then a tail that must read as it reads alone
  const units = [
    'String s = "a\\tb\\u0041" + \'c\' + """\n  d\\s\n  """;\n',
    "Map<String, List<Integer>> m = new HashMap<>();\n",
    "x = a < b && c > d;\n",
    "case Foo f when f.x() > 0 -> yield 1;\n",
    "/** @param a {@code b {c}} @throws E */\n",
    "/// @param a {@code b\n",
    "@a.b.C(1) record R(var x) {}\n",
    "x = 1_000L + 0x1.8p3f + .5e-3d + 0b1L;\n",
    "Foo::bar; obj.<T>baz(); new URL(s);\n",
    "Map<A,\n",
    '"open\n',
    "'x\n",
  ];
  const tail = "int after = foo(1);";
  for (const unit of units) {
    it(`reads the tail after 300 of ${JSON.stringify(unit.slice(0, 30))}`, () => {
      const input = unit.repeat(300) + tail;
      const tokens = get_tokens(input);
      const start = input.length - tail.length;
      const after = tokens.filter((t) => t.start >= start).map(({ type, match }) => [type, match]);
      expect(after).toEqual(pairs(tail));
    });
  }
});

describe("rendering", () => {
  it("escapes HTML and keeps every character", () => {
    const html = language()('if (a < b && c > "d") {} // <tag> & more');
    expect(html).toContain("&lt;");
    expect(html).toContain("&amp;&amp;");
    expect(html).not.toMatch(/<(?!\/?(span|pre|code)\b)/);
  });

  it("gives the bare grammar the same tokens", () => {
    const src = "class A<T> { int x = 1; }";
    expect(core_tokenize(src, grammar).tokens).toEqual(read(src).tokens);
  });
});
