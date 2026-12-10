import fs from "node:fs";
import path from "node:path";
import { verify } from "@twinkleplop/core/compile";
import { describe, expect, it, test } from "vitest";
import { raw_grammar, tokenize } from "./index.js";

const test_dir = path.join(import.meta.dirname, "..", "test");

const input_files = fs
  .readdirSync(test_dir)
  .filter((file) => file.endsWith(".cs"))
  .sort()
  .map((file) => [file.replace(/\.cs$/, ""), fs.readFileSync(path.join(test_dir, file), "utf-8")]);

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
// the type of each character of `text` at its `nth` place in `input`
const types_at = (input: string, text: string, nth = 0) => {
  let at = -1;
  for (let n = 0; n <= nth; n++) at = input.indexOf(text, at + 1);
  const tokens = get_tokens(input);
  return [...text].map(
    (_, i) => tokens.find((t) => t.start <= at + i && at + i < t.end)?.type ?? null,
  );
};
// the one type that covers all of `text`, or every type it has
const one_type = (input: string, text: string, nth = 0) => {
  const types = new Set(types_at(input, text, nth));
  return types.size === 1 ? [...types][0] : [...types];
};

describe("C# Grammar", () => {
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

describe("contextual keywords", () => {
  it("reads them as keywords where they act as one", () => {
    for (const [src, word, nth = 0] of [
      ["var x = 1;", "var"],
      ["var (a, b) = t;", "var"],
      ["var from = q;", "var"],
      ["foreach (var item in items) { }", "var"],
      ["dynamic d = x;", "dynamic"],
      ["var o = (dynamic)x;", "dynamic"],
      ["List<dynamic> all;", "dynamic"],
      ["nint n = 1;", "nint"],
      ["public async Task Run() { }", "async"],
      ["Func<Task> f = async () => await g();", "async"],
      ["f(async\n  () => 1);", "async"],
      ["var t = await LoadAsync();", "await"],
      ["await foreach (var x in xs) { }", "await"],
      ["await using var s = Open();", "await"],
      ["var a = await\n  Load();", "await"],
      ["public partial class A { }", "partial"],
      ["partial void Hook();", "partial"],
      ["public required string Name { get; init; }", "required"],
      ["scoped ref int r = ref x;", "scoped"],
      ["void F(scoped Span<int> s) { }", "scoped"],
      ["file class Local { }", "file"],
      ["file static class Local { }", "file"],
      ["public record Person(string Name);", "record"],
      ["record struct P(int X);", "record"],
      ["var b = a with { X = 1 };", "with"],
      ["var b = a with\n{ X = 1 };", "with"],
      ["var n = nameof(Foo);", "nameof"],
      ["yield return x;", "yield"],
      ["yield break;", "yield"],
      ["global::System.Console.Write(1);", "global"],
      ["global using System;", "global"],
      ["extern alias Lib;", "alias"],
      ["class A<T> where T : class { }", "where"],
      ["void F<T>() where T : unmanaged { }", "unmanaged"],
      ["void F<T>() where T : notnull { }", "notnull"],
      ["delegate* unmanaged[Cdecl]<int, void> f;", "unmanaged"],
      ["catch (E e) when (e.Code == 1) { }", "when"],
      ["case int n when n > 0:", "when"],
      ["if (x is not null) { }", "not"],
      ["if (x is > 0 and < 10) { }", "and"],
      ["if (x is A or B) { }", "or"],
      ["if (x is null or\n  { Count: 0 }) { }", "or"],
      ["if (x is not\n  null) { }", "not"],
      ["if (x is null and not A) { }", "and"],
      ["int X { get; set; }", "get"],
      ["int X { get; set; }", "set"],
      ["int X { get; private init; }", "init"],
      ["int X { get => _x; set => _x = value; }", "set"],
      ["int X { set { _x = value; } }", "value"],
      ["int X { set => _x = value; }", "value"],
      ["int X { init { _x = value; } }", "value"],
      ["event E Changed { add { h += value; } remove { h -= value; } }", "add"],
      ["event E Changed { add { h += value; } remove { h -= value; } }", "remove"],
      ["int X\n{\n  get\n  {\n    return 1;\n  }\n  set\n  {\n    _x = value;\n  }\n}", "set"],
      ["var q = from c in cs where c > 1 select c;", "from"],
      ["var q = from c in cs where c > 1 select c;", "where"],
      ["var q = from c in cs where c > 1 select c;", "select"],
      ["var q = from Cell c in cs orderby c.Row descending select c;", "orderby"],
      ["var q = from Cell c in cs orderby c.Row descending select c;", "descending"],
      ["var q = from a in xs join b in ys on a.Id equals b.Id into g select g;", "join"],
      ["var q = from a in xs join b in ys on a.Id equals b.Id into g select g;", "on"],
      ["var q = from a in xs join b in ys on a.Id equals b.Id into g select g;", "equals"],
      ["var q = from a in xs join b in ys on a.Id equals b.Id into g select g;", "into"],
      ["var q = from a in xs let n = a.N group a by n;", "let"],
      ["var q = from a in xs let n = a.N group a by n;", "group"],
      ["var q = from a in xs let n = a.N group a by n;", "by"],
      ["var q = from a in xs\n  where a > 1\n  select a;", "select"],
    ] as [string, string, number?][]) {
      expect([src, word, one_type(src, word, nth)]).toEqual([src, word, "keyword"]);
    }
  });

  it("reads them as names where a name stands", () => {
    for (const [src, word, nth = 0] of [
      ["int var = 1;", "var"],
      ["var async = 1;", "async", 0],
      ["var await = 1;", "await"],
      ["var value = 1;", "value"],
      ["x = value;", "value"],
      ["var record = Find();", "record"],
      ["Record record = Find();", "record", 1],
      ["return record;", "record"],
      ["foreach (var record in records) { }", "record"],
      ["if (record is Note n) { }", "record"],
      ["var file = Open(); file.Close();", "file", 1],
      ["foreach (var file in files) { }", "file"],
      ["var get = map.get;", "get"],
      ["var get = map.get;", "get", 1],
      ["x = set; return get;", "set"],
      ["x = set; return get;", "get"],
      ["var init = 1;", "init"],
      ["set.Add(1);", "set"],
      ["int with = 1, when = 2, from = 3;", "with"],
      ["int with = 1, when = 2, from = 3;", "when"],
      ["int with = 1, when = 2, from = 3;", "from"],
      ["var where = 1; var select = 2;", "where"],
      ["var where = 1; var select = 2;", "select"],
      ["bool not = false, and = true, or = false;", "not"],
      ["bool not = false, and = true, or = false;", "and"],
      ["bool not = false, and = true, or = false;", "or"],
      ["var partial = required + scoped;", "partial"],
      ["var partial = required + scoped;", "required"],
      ["var partial = required + scoped;", "scoped"],
      ["var dynamic = nameof + yield;", "dynamic"],
      ["var dynamic = nameof + yield;", "nameof"],
      ["var dynamic = nameof + yield;", "yield"],
      ["x.async.await.value.get.set.record;", "async"],
      ["x.async.await.value.get.set.record;", "await"],
      ["x.async.await.value.get.set.record;", "value"],
      ["x.async.await.value.get.set.record;", "get"],
      ["x.async.await.value.get.set.record;", "record"],
      ["case X when select.Ok:", "select"],
      ["var q = from - 1;", "from"],
      ["var orderby = 1; var descending = 2;", "orderby"],
      ["var orderby = 1; var descending = 2;", "descending"],
      ["var @class = 1;", "@class"],
      ["int X { set => _x = value; }\nint y = value;", "value", 1],
      ["Assert.All(xs, unmanaged => unmanaged.Ok);", "unmanaged"],
    ] as [string, string, number?][]) {
      expect([src, word, one_type(src, word, nth)]).not.toEqual([src, word, "keyword"]);
    }
  });
});

describe("strings", () => {
  it("reads escapes, verbatim quotes and the u8 suffix", () => {
    expect(pairs(String.raw`"a\tb\x41c\u00e9\U0001F600"`)).toEqual([
      ["string", '"a'],
      ["string_escape", "\\t"],
      ["string", "b"],
      ["string_escape", String.raw`\x41c\u00e9\U0001F600`],
      ["string", '"'],
    ]);
    expect(pairs('@"a""b\\"')).toEqual([
      ["string", '@"a'],
      ["string_escape", '""'],
      ["string", 'b\\"'],
    ]);
    expect(pairs('"ab"u8;')).toEqual([
      ["string", '"ab"'],
      ["string", "u8"],
      ["punctuation", ";"],
    ]);
  });

  it("reads holes, their format and alignment, and escaped braces", () => {
    expect(pairs('$"{{a}} {x,5:N2} {(b ? c : d)}"')).toEqual([
      ["string", '$"'],
      ["string_escape", "{{"],
      ["string", "a"],
      ["string_escape", "}}"],
      ["string", " "],
      ["punctuation", "{"],
      ["identifier", "x"],
      ["punctuation", ","],
      ["number", "5"],
      ["punctuation", ":"],
      ["string", "N2"],
      ["punctuation", "}"],
      ["string", " "],
      ["punctuation", "{("],
      ["identifier", "b"],
      ["operator", "?"],
      ["identifier", "c"],
      ["punctuation", ":"],
      ["identifier", "d"],
      ["punctuation", ")}"],
      ["string", '"'],
    ]);
  });

  it("reads nested strings and braces inside a hole", () => {
    const src = '$"a {$"b {c}"} {new { D = "}" }.D} e"';
    expect(one_type(src, '"}"')).toBe("string");
    expect(one_type(src, " e")).toBe("string");
    expect(one_type(src, "D", 0)).toBe("identifier");
  });

  it("reads raw strings with any count of quotes, on one line or many", () => {
    expect(one_type('x = """a "b" c""";', '"""a "b" c"""')).toBe("string");
    expect(one_type('x = """"\n a """ b\n """";', '""""\n a """ b\n """"')).toBe("string");
    expect(one_type('x = """\n a\n """; y = 1;', "y")).toBe("identifier");
  });

  it("opens a raw hole only with as many braces as the string has `$`", () => {
    const src = '$$"""{a} {{b}} {{{c}}}"""';
    expect(one_type(src, "{a}")).toBe("string");
    expect(types_at(src, "{{b}}")).toEqual([
      "punctuation",
      "punctuation",
      "identifier",
      "punctuation",
      "punctuation",
    ]);
    expect(types_at(src, "{{{c}}}")).toEqual([
      "string",
      "punctuation",
      "punctuation",
      "identifier",
      "punctuation",
      "punctuation",
      "string",
    ]);
  });

  it("ends a one-line string, char or hole at the line end", () => {
    for (const src of [
      '"open\nint y = 1;',
      "'o\nint y = 1;",
      '$"open {x\nint y = 1;',
      '$"open {x:N\nint y = 1;',
      '"""open\nint y = 1;',
      '$"{a(b\nint y = 1;',
      '"\\\nint y = 1;',
    ]) {
      expect([src, one_type(src, "int")]).toEqual([src, "keyword"]);
      expect([src, one_type(src, "y")]).toEqual([src, "identifier"]);
    }
  });
});

describe("numbers", () => {
  it("reads every form with its suffix", () => {
    for (const n of [
      "0",
      "1_000",
      "0xFF_FF",
      "0XabL",
      "0b1010",
      "0B1u",
      "10UL",
      "10lu",
      "1.5",
      ".25",
      "1e10",
      "1.5E-3",
      "2d",
      "2.5F",
      "19.99m",
      "1e3f",
    ]) {
      expect([n, pairs(`x = ${n};`)[2]]).toEqual([n, ["number", n]]);
    }
  });

  it("ends a number before a member access or a range", () => {
    expect(pairs("1.ToString()").slice(0, 3)).toEqual([
      ["number", "1"],
      ["punctuation", "."],
      ["function", "ToString"],
    ]);
    expect(pairs("1..5")).toEqual([
      ["number", "1"],
      ["operator", ".."],
      ["number", "5"],
    ]);
  });
});

describe("generics", () => {
  it("reads type arguments as punctuation and comparisons as operators", () => {
    expect(one_type("List<int> x;", "<")).toBe("punctuation");
    expect(one_type("var d = new Dictionary<string, List<int>>();", ">>")).toBe("punctuation");
    expect(one_type("var e = Array.Empty<string>();", "Empty")).toBe("function");
    expect(one_type("Task<int?[]> t;", "?")).toBe("operator");
    expect(one_type("Task<int?[]> t;", "Task")).toBe("class_name");
    expect(one_type("var t = typeof(Dictionary<,>);", "<")).toBe("punctuation");
    expect(one_type("if (a < b && c > d) { }", "<")).toBe("operator");
    expect(one_type("for (int i = 0; i<n; i++) { }", "<")).toBe("operator");
    expect(one_type("var s = (x << 2) > y;", "<<")).toBe("operator");
    expect(one_type("bool b = a<b>1;", "<")).toBe("operator");
    expect(one_type('bool b = a<b>"x";', "<")).toBe("operator");
    expect(one_type("x = a < b ? c : d;", "<")).toBe("operator");
  });

  it("reads names by shape", () => {
    expect(one_type("Foo bar = x;", "Foo")).toBe("class_name");
    expect(one_type("Foo? bar = x;", "Foo")).toBe("class_name");
    expect(one_type("Foo[] bar = x;", "Foo")).toBe("class_name");
    expect(one_type("Foo[,] bar = x;", "Foo")).toBe("class_name");
    expect(one_type("x = new Foo();", "Foo")).toBe("class_name");
    expect(one_type("Foo.Bar();", "Foo")).toBe("identifier");
    expect(one_type("Foo.Bar();", "Bar")).toBe("function");
    expect(one_type("x is Foo f", "Foo")).toBe("class_name");
    expect(one_type("x is Foo", "Foo")).toBe("identifier");
    expect(one_type("a ? b : c", "a")).toBe("identifier");
    expect(one_type("from x in xs select x;", "x")).toBe("identifier");
  });

  it("reads an attribute inside type parameters", () => {
    const src = "void F<[Marked(1)] T>(int[] a) { }";
    expect(one_type(src, "Marked")).toBe("decorator");
    expect(one_type(src, "T")).toBe("class_name");
    expect(one_type(src, "F")).toBe("function");
    const flags = "T Get<[Keep(Kinds.A | Kinds.B)] T>() { }";
    expect(one_type(flags, "Keep")).toBe("decorator");
    expect(one_type(flags, "Get")).toBe("function");
    expect(one_type("if (a < (b | c) > d) { }", "<")).toBe("operator");
  });
});

describe("attributes", () => {
  it("reads attributes where they stand", () => {
    for (const [src, name] of [
      ["[Obsolete]\nclass A { }", "Obsolete"],
      ['[assembly: InternalsVisibleTo("x")]', "InternalsVisibleTo"],
      ['[assembly:\n    InternalsVisibleTo("x")]', "InternalsVisibleTo"],
      ["  [return: NotNull]\n  string F();", "NotNull"],
      ["void F([NotNull] string s) { }", "NotNull"],
      ["void F(int a, [In] int b) { }", "In"],
      ['[A("]"), B] void F() { }', "B"],
      ["[Theory][InlineData(1)] void F() { }", "InlineData"],
      ['[System.Diagnostics.Conditional("DEBUG")] void F() { }', "System.Diagnostics.Conditional"],
      ["[Generic<int>] void F() { }", "Generic"],
      ["class C { [Key, Required(true)] public int Id; }", "Required"],
    ]) {
      expect([src, one_type(src, name)]).toEqual([src, "decorator"]);
    }
    expect(one_type("[assembly: X]", "assembly")).toBe("keyword");
  });

  it("reads type arguments of a generic attribute as types", () => {
    for (const [src, name, args] of [
      ["[A<int>]\nclass C { }", "A", ["int"]],
      ["[A<int>(1)]\nclass C { }", "A", ["int"]],
      ["[N.A<List<int>>]\nclass C { }", "N.A", ["List", "int"]],
      ["[A<int, string>]\nclass C { }", "A", ["int", "string"]],
      ["[assembly: A<int>]", "A", ["int"]],
      ["[Foo<Bar>, Baz]\nclass C { }", "Foo", ["Bar"]],
    ] as const) {
      expect([src, one_type(src, name)]).toEqual([src, "decorator"]);
      for (const arg of args) {
        const type = /^[a-z]/.test(arg) ? "keyword" : "class_name";
        expect([src, arg, one_type(src, arg)]).toEqual([src, arg, type]);
      }
      expect([src, get_tokens(src).filter((t) => t.type === "operator")]).toEqual([src, []]);
    }
    expect(one_type("[Foo<Bar>, Baz]\nclass C { }", "Baz")).toBe("decorator");
  });

  it("reads index initializers, collections and indexers as brackets", () => {
    for (const [src, name] of [
      ["var d = new D\n{\n    [Key.Name] = 1,\n};", "Key"],
      ["int[] xs = [A, B];", "A"],
      ["Use([First, Second]);", "First"],
      ["Use(a, [First.Value]);", "First"],
      ["var c =\n    [Alpha, Beta];", "Alpha"],
      ["x = list[Index];", "Index"],
      ["if (a is [_, _]) { }", "_"],
      ["var d = new D { [Key] = 1 };", "Key"],
    ]) {
      expect([src, one_type(src, name)]).not.toEqual([src, "decorator"]);
    }
  });
});

describe("preprocessor", () => {
  it("reads directives to the line end", () => {
    expect(pairs("#if DEBUG && !(A || B) // c\n#endif")).toEqual([
      ["keyword", "#"],
      ["keyword", "if"],
      ["constant", "DEBUG"],
      ["operator", "&&"],
      ["operator", "!"],
      ["punctuation", "("],
      ["constant", "A"],
      ["operator", "||"],
      ["constant", "B"],
      ["punctuation", ")"],
      ["comment", "// c"],
      ["keyword", "#"],
      ["keyword", "endif"],
    ]);
    expect(one_type("#region Some name\nint x;", "Some")).toBe("string");
    expect(one_type("#pragma warning disable CS0168\nint x;", "disable")).toBe("keyword");
    expect(one_type("#nullable enable\nint x;", "enable")).toBe("keyword");
    expect(one_type('#error a "b\nint x;', "int")).toBe("keyword");
    expect(one_type("  #if A\n  int x;", "int")).toBe("keyword");
  });
});

describe("comments", () => {
  it("reads doc comment tags and leaves plain comments plain", () => {
    const src = '/// <param name="a">The <c>a</c> &lt; b.</param>\nint x;';
    expect(one_type(src, "param")).toBe("tag_name");
    expect(one_type(src, "name")).toBe("attr_name");
    expect(one_type(src, '"a"')).toBe("string");
    expect(one_type(src, " &lt; b.")).toBe("comment");
    expect(one_type(src, "int")).toBe("keyword");
    expect(one_type("//// <b>x</b>", "<b>x</b>")).toBe("comment");
    expect(one_type("/// a < b", "< b")).toBe("comment");
    expect(one_type('/// <see cref="x\nint y;', "int")).toBe("keyword");
  });
});

describe("lambdas", () => {
  it("reads a lone parameter after `(` or `,`", () => {
    expect(one_type("items.Select(x => x * 2);", "x")).toBe("parameter");
    expect(one_type("xs.ToDictionary(k => k.Id, v => v.Name);", "v")).toBe("parameter");
    expect(one_type("var s = x switch { A => 1, B => 2 };", "B")).toBe("identifier");
    expect(one_type("var s = x switch { A => 1, _ => 2 };", "_")).toBe("identifier");
    expect(one_type("public int Count => _n;", "Count")).toBe("identifier");
  });
});

// a construct repeated past the core's 256-level state stack, then code
// that must read as it does alone
describe("stack balance", () => {
  const tail = "\nint after = 1;";
  for (const [name, unit] of [
    ["strings", '"a"; '],
    ["interpolations", '$"{a} {b:N2}"; '],
    ["verbatim interpolations", '$@"{a}"; '],
    ["raw strings", '$$"""{{a}} {b}"""; '],
    ["raw lines", '"""\n  a\n  """; '],
    ["chars", "'\\n'; "],
    ["generics", "Dictionary<string, List<int>> m; "],
    ["generic calls", "F<int>(1); "],
    ["comparisons", "a < b; "],
    ["attributes", "[A(1)]\n"],
    ["generic attributes", "[A<List<int>>(1), B<C>]\n"],
    ["index initializers", "[A] = 1,\n"],
    ["accessors", "int X { get; set { _x = value; } } "],
    ["arrow accessors", "int X { set => _x = value; } "],
    ["queries", "var q = from a in b select a; "],
    ["directives", "#if A\n#endif\n"],
    ["doc comments", '/// <a b="c">d</a>\n'],
    ["numbers", "1.5e3f + 0xFFL + .5; "],
    ["lambdas", "F(x => x, y => y); "],
    ["names", "Foo bar; x.y; "],
    ["contextual keywords", "var x = await a with { }; "],
    ["where clauses", "void F<T>() where T : class, new() { } "],
  ]) {
    it(`reads code after 300 ${name}`, () => {
      const src = unit.repeat(300) + tail;
      expect(pairs(src).slice(-5)).toEqual([
        ["keyword", "int"],
        ["identifier", "after"],
        ["operator", "="],
        ["number", "1"],
        ["punctuation", ";"],
      ]);
    });
  }
});
