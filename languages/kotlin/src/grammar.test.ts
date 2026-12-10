import fs from "node:fs";
import path from "node:path";
import { verify } from "@twinkleplop/core/compile";
import { describe, expect, it, test } from "vitest";
import { raw_grammar, tokenize } from "./index.js";

const test_dir = path.join(import.meta.dirname, "..", "test");

const input_files = fs
  .readdirSync(test_dir)
  .filter((file) => file.endsWith(".kt") || file.endsWith(".kts"))
  .sort()
  .map((file) => [
    file.replace(/\.kts?$/, ""),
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
// the type of each character of `text` at its `nth` place in `input`
const types_at = (input: string, text: string, nth = 0) => {
  let at = -1;
  for (let n = 0; n <= nth; n++) at = input.indexOf(text, at + 1);
  const tokens = get_tokens(input);
  return [...text].map(
    (_, i) => tokens.find((t) => t.start <= at + i && at + i < t.end)?.type ?? null,
  );
};
const one_type = (input: string, text: string, nth = 0) => {
  const types = new Set(types_at(input, text, nth));
  return types.size === 1 ? [...types][0] : [...types];
};

describe("Kotlin Grammar", () => {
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

describe("soft keywords", () => {
  it("reads modifiers as keywords before a declaration or another modifier", () => {
    for (const [src, word] of [
      ["data class A", "data"],
      ["sealed interface A", "sealed"],
      ["value class A(val x: Int)", "value"],
      ["companion object", "companion"],
      ["private inline fun f()", "inline"],
      ["override suspend fun f()", "override"],
      ["enum class A", "enum"],
      ["open val x = 1", "open"],
      ["lateinit var x: A", "lateinit"],
      ["private /* note */ val x = 1", "private"],
    ]) {
      expect([src, type_of(src, word)]).toEqual([src, "keyword"]);
    }
  });

  it("reads modifiers as names where a name stands", () => {
    for (const [src, word] of [
      ["val data = 1", "data"],
      ["data.size", "data"],
      ["value = x", "value"],
      ["f(open, sealed)", "open"],
      ["return value\nfun f()", "value"],
      ["x.private", "private"],
      ["fun open() = 1", "open"],
    ]) {
      expect([src, type_of(src, word)]).not.toEqual([src, "keyword"]);
    }
  });

  it("reads `by`, `where`, `out`, `vararg` and `suspend` as keywords before what they take", () => {
    for (const [src, word] of [
      ["val x by lazy { 1 }", "by"],
      ["val x by ::y", "by"],
      ["val x by -y", "by"],
      ["class A : B by b", "by"],
      ["fun <T> f() where T : A", "where"],
      ["fun f(vararg xs: Int)", "vararg"],
      ["val f: suspend () -> Unit", "suspend"],
      ["val f: suspend A.() -> Unit", "suspend"],
      ["import a.b", "import"],
    ]) {
      expect([src, type_of(src, word)]).toEqual([src, "keyword"]);
    }
  });

  it("reads `by`, `where`, `out`, `import` and `suspend` as names otherwise", () => {
    for (const [src, word] of [
      ["val by = 1", "by"],
      ["f(by = 13)", "by"],
      ["val where = 1", "where"],
      ["out.println(x)", "out"],
      ["{ acc, out -> acc + out }", "out"],
      ["val import = 1", "import"],
      ["suspend { 1 }", "suspend"],
    ]) {
      expect([src, type_of(src, word)]).not.toEqual([src, "keyword"]);
    }
  });

  it("reads `catch` and `finally` after a `}` and `init` and `constructor` before their body", () => {
    expect(type_of("try { a() } catch (e: E) { }", "catch")).toBe("keyword");
    expect(type_of("try { a() }\ncatch (e: E) { }", "catch")).toBe("keyword");
    expect(type_of("try { a() } finally { b() }", "finally")).toBe("keyword");
    expect(type_of("init {", "init")).toBe("keyword");
    expect(type_of("private constructor(x: Int)", "constructor")).toBe("keyword");
    expect(type_of("x.catch { }", "catch")).toBe("function");
    expect(type_of("fun catch(block: () -> Unit) = 1", "catch")).toBe("function");
    expect(type_of("f { e -> if (e) catch(e) else 1 }", "catch")).toBe("function");
    expect(type_of("}\ncatch<Throwable> { }", "catch")).toBe("function");
    expect(type_of("val init = 1", "init")).toBe("identifier");
  });

  it("reads `get` and `set` as accessors, calls otherwise", () => {
    expect(type_of("val x get() = 1", "get")).toBe("keyword");
    expect(type_of("val x: Int\n  get(): Int { return 1 }", "get")).toBe("keyword");
    expect(type_of("var x = 1\n  set(value) { field = value }", "set")).toBe("keyword");
    expect(type_of("var x = 1\n  private set", "set")).toBe("keyword");
    expect(type_of("var x = 1\n  @Inject set", "set")).toBe("keyword");
    expect(type_of('var x = 1\n  @Deprecated("no") set', "set")).toBe("keyword");
    expect(type_of("map.get(1)", "get")).toBe("function");
    expect(type_of("get(path) { respond() }", "get")).toBe("function");
    expect(type_of('@OptIn(X::class)\nget("/routes") { }', "get")).toBe("function");
    expect(type_of("operator fun get(i: Int): Int = i", "get")).toBe("function");
    expect(type_of("operator fun <T> get(i: Int): T = i", "get")).toBe("function");
    expect(type_of("val get = 1", "get")).toBe("identifier");
  });

  it("reads `field` as a keyword only in an accessor", () => {
    expect(type_of("var x = 1\n  set(v) { field = v }", "field")).toBe("keyword");
    expect(type_of("val x get() = field + 1", "field")).toBe("keyword");
    expect(type_of("val field = 1", "field")).toBe("identifier");
    expect(type_of("val x get() = 1\nval y = field", "field")).toBe("identifier");
    expect(type_of("val y get() = object : A() {}\nval field = 1", "field")).toBe("identifier");
  });

  it("reads `context(...)` before a declaration or a type as a keyword, a call otherwise", () => {
    expect(type_of("context(scope: Scope)\nfun f() = 1", "context")).toBe("keyword");
    expect(type_of("val f: context(A) B.() -> Unit", "context")).toBe("keyword");
    expect(type_of("val f: context(A) () -> Unit", "context")).toBe("keyword");
    expect(type_of("context(a)\nval x = 1", "context")).toBe("keyword");
    expect(type_of("val x = context(a)", "context")).toBe("function");
  });

  it("reads `dynamic` as a keyword in a type", () => {
    expect(type_of("val js: dynamic = null", "dynamic")).toBe("keyword");
    expect(type_of("val m: List<dynamic> = l", "dynamic")).toBe("keyword");
    expect(type_of("val dynamic = 1", "dynamic")).toBe("identifier");
  });

  it("reads words after `.`, `::` and `fun` as names", () => {
    expect(type_of("a.data", "data")).toBe("identifier");
    expect(type_of("a?.by", "by")).toBe("identifier");
    expect(type_of("fun interface A", "interface")).toBe("keyword");
    expect(type_of("fun open() = 1", "open")).toBe("function");
    expect(type_of("A::class", "class")).toBe("keyword");
    expect(type_of("A::get", "get")).toBe("function");
  });
});

describe("strings", () => {
  it("reads short and long templates", () => {
    expect(pairs('"a $b ${c + 1} d"')).toEqual([
      ["string", '"a '],
      ["variable", "$b"],
      ["string", " "],
      ["punctuation", "${"],
      ["identifier", "c"],
      ["operator", "+"],
      ["number", "1"],
      ["punctuation", "}"],
      ["string", ' d"'],
    ]);
  });

  it("reads a `$` that starts no template as text", () => {
    for (const src of ['"$"', '"$5"', '"a $ b"', '"\\$x"', '"""$"""']) {
      expect([src, get_tokens(src).some((t) => t.type === "variable")]).toEqual([src, false]);
    }
  });

  it("follows strings and braces nested in a template", () => {
    const src = '"a ${f("b ${c}") { "}" }} d"';
    expect(get_tokens(src).at(-1)).toMatchObject({ type: "string", match: ' d"' });
    expect(type_of(src, "f")).toBe("function");
  });

  it("reads templates in raw strings, not escapes", () => {
    const src = '"""a $b \\n ${c}"""';
    expect(type_of(src, "$b")).toBe("variable");
    expect(get_tokens(src).some((t) => t.type === "string_escape")).toBe(false);
  });

  it("closes a raw string at the last of three or more quotes", () => {
    expect(pairs('x = """a"""""\ny')).toEqual([
      ["identifier", "x"],
      ["operator", "="],
      ["string", '"""a'],
      ["string", '"""""'],
      ["identifier", "y"],
    ]);
  });

  it("starts a template with exactly as many dollars as the prefix has", () => {
    const src = '$$"a $b $$c $$$d ${e} $${f}"';
    expect(type_of(src, "$$c")).toBe("variable");
    expect(type_of(src, "$$d")).toBe("variable");
    expect(types_at(src, "$b")).toEqual(["string", "string"]);
    expect(types_at(src, "${e}")).toEqual(["string", "string", "string", "string"]);
    expect(type_of(src, "$${")).toBe("punctuation");
    expect(type_of('$$$"""$$x $$$y"""', "$$$y")).toBe("variable");
  });

  it("ends a one-line string and a char at the line end", () => {
    for (const src of ['"abc\nval x = 1', "'a\nval x = 1", '"a\\\nval x = 1']) {
      expect([src, type_of(src, "val")]).toEqual([src, "keyword"]);
    }
  });

  it("reads escapes in strings and chars", () => {
    expect(one_type("'\\u0041'", "\\u0041")).toBe("string_escape");
    expect(one_type('"\\$"', "\\$")).toBe("string_escape");
    expect(one_type("'\\''", "\\'")).toBe("string_escape");
  });
});

describe("numbers", () => {
  it("reads every number form as one number", () => {
    for (const n of [
      "1_000L",
      "0x1F",
      "0XFFuL",
      "0b1010",
      "1u",
      "1UL",
      "1f",
      "1.5e-3f",
      ".5",
      "2E+5",
    ]) {
      expect([n, one_type(`x = ${n}`, n)]).toEqual([n, "number"]);
    }
  });

  it("reads a `.` after a number as a member access or a range", () => {
    expect(pairs("1.toString()")).toEqual([
      ["number", "1"],
      ["punctuation", "."],
      ["function", "toString"],
      ["punctuation", "()"],
    ]);
    expect(type_of("1..2", "..")).toBe("operator");
    expect(type_of("1..<2", "..<")).toBe("operator");
  });
});

describe("comments", () => {
  it("nests block comments", () => {
    expect(one_type("/* a /* b */ c */ x", "/* a /* b */ c */")).toBe("comment");
    expect(type_of("/* a /* b */ c */ x", "x")).toBe("identifier");
  });

  it("reads KDoc tags", () => {
    const src =
      "/**\n * @param name the name\n * @throws IllegalStateException x\n * @return y\n */";
    expect(type_of(src, "@param")).toBe("keyword");
    expect(type_of(src, "name")).toBe("parameter");
    expect(type_of(src, "IllegalStateException")).toBe("class_name");
    expect(type_of(src, "@return")).toBe("keyword");
  });

  it("reads a `#!` line as a comment", () => {
    expect(type_of("#!/usr/bin/env kotlin\nval x = 1", "#!/usr/bin/env kotlin")).toBe("comment");
  });
});

describe("type arguments", () => {
  it("reads `<` and `>` as punctuation around types", () => {
    for (const src of [
      "val m: Map<String, List<Int>> = x",
      "class A<out T : Any>",
      "fun <T> f()",
      "val f: List<(Int) -> Unit> = x",
      "val s: List<*> = x",
      "listOf<Int>()",
      "val n: A<B?>? = null",
      "val d: Box<T & Any> = x",
      "super<A>.f()",
    ]) {
      expect([src, types_at(src, "<")]).toEqual([src, ["punctuation"]]);
    }
  });

  it("reads comparisons as operators", () => {
    for (const src of [
      "a < b && c > d",
      "a < b || c > d",
      "if (a < b) c else d > e",
      "a < b >= c",
      "a < b + 1",
      "when { a < b -> c > d }",
      "x < y?.z",
      "a < b ?: c",
    ]) {
      expect([src, type_of(src, "<")]).toEqual([src, "operator"]);
    }
  });

  it("reads a name before type arguments and a call as a function", () => {
    expect(type_of("listOf<Int>()", "listOf")).toBe("function");
    expect(type_of("get<A> { }", "get")).toBe("function");
    expect(type_of("a<b> c", "a")).toBe("identifier");
  });

  it("reads `in`, `out` and `reified` in type arguments as keywords", () => {
    const src = "fun <reified T> f(a: Array<out T>, b: Sink<in T>)";
    expect(type_of(src, "reified")).toBe("keyword");
    expect(type_of(src, "out")).toBe("keyword");
    expect(type_of(src, "in")).toBe("keyword");
  });

  it("reads a list nested past eight deep, or holding a comment, as operators", () => {
    expect(type_of("A<B<C<D<E<F<G<H<I<J>>>>>>>>> x", "<")).toBe("operator");
    expect(type_of("List</* c */ String> x", "<")).toBe("operator");
  });

  it("reads an unclosed list as an operator and the next line as alone", () => {
    const tail = "val after = 1";
    const head = "val m: Map<String, List<Int = x\n";
    const tokens = get_tokens(head + tail);
    expect(tokens.find((t) => t.match === "<")?.type).toBe("operator");
    const after = tokens
      .filter((t) => t.start >= head.length)
      .map(({ type, match }) => [type, match]);
    expect(after).toEqual(pairs(tail));
  });
});

describe("lambdas, labels and references", () => {
  it("reads lambda parameters before `->`", () => {
    expect(type_of("f { a, b -> a }", "b")).toBe("parameter");
    expect(type_of("f { (k, v) -> k }", "v")).toBe("parameter");
    expect(type_of("f { a: Int -> a }", "Int")).toBe("class_name");
    expect(type_of("f { a.b(c) }", "a")).toBe("identifier");
    expect(type_of("f { insert(body as T.(A<*>) -> Unit) }", "insert")).toBe("function");
    expect(type_of("when (x) { a -> b }", "a")).toBe("identifier");
  });

  it("reads `it` as a builtin", () => {
    expect(type_of("xs.map { it * 2 }", "it")).toBe("builtin");
    expect(type_of("x.it", "it")).toBe("identifier");
  });

  it("reads labels on loops, lambdas and jumps", () => {
    expect(type_of("loop@ for (x in xs) break@loop", "loop@")).toBe("label");
    expect(type_of("loop@ for (x in xs) break@loop", "@loop")).toBe("label");
    expect(type_of("xs.forEach { return@forEach }", "@forEach")).toBe("label");
    expect(type_of("run outer@{ 1 }", "outer@")).toBe("label");
    expect(type_of("this@Outer.x", "@Outer")).toBe("label");
  });

  it("reads annotations, use-site targets and lists", () => {
    expect(type_of('@get:JvmName("x") val a = 1', "@get:JvmName")).toBe("decorator");
    expect(type_of('@file: Suppress("x")', "Suppress")).toBe("decorator");
    expect(type_of('@set:[Inject Named("y")] var y = 1', "Named")).toBe("decorator");
    expect(type_of("@a.b.C fun f()", "@a.b.C")).toBe("decorator");
  });

  it("reads `::` references, `?.`, `?:` and `!!`", () => {
    expect(pairs("A::b ?: c?.d!!")).toEqual([
      ["class_name", "A"],
      ["operator", "::"],
      ["function", "b"],
      ["operator", "?:"],
      ["identifier", "c"],
      ["operator", "?."],
      ["identifier", "d"],
      ["operator", "!!"],
    ]);
  });

  it("reads backtick names, a function before `(`", () => {
    expect(type_of("fun `a test`() {}", "`a test`")).toBe("function");
    expect(type_of("val `in` = 1", "`in`")).toBe("identifier");
    expect(type_of("val `a\nb = 1", "b")).toBe("identifier");
  });
});

describe("half-written input", () => {
  const tail = "val after = 1";
  const cases: Record<string, string> = {
    "an unclosed string": 'val s = "abc\n',
    "an unclosed char": "val c = 'a\n",
    "an unclosed backtick name": "val `a b\n",
    "a string whose template ends at the line end": 'val s = "a ${b}\n',
    "an annotation left open": "@A(\n)\n",
  };
  for (const [name, head] of Object.entries(cases)) {
    it(`reads the line after ${name} as alone`, () => {
      const tokens = get_tokens(head + tail);
      const after = tokens
        .filter((t) => t.start >= head.length)
        .map(({ type, match }) => [type, match]);
      expect(after).toEqual(pairs(tail));
    });
  }

  it("runs an unclosed raw string, template or nested comment to the end, as the compiler does", () => {
    for (const src of ['"""a\nval x = 1', "/* a /* b */\nval x = 1"]) {
      expect([src, one_type(src, "val")]).toEqual([
        src,
        src.startsWith("/") ? "comment" : "string",
      ]);
    }
    expect(type_of('"${a\nval x = 1', "val")).toBe("keyword");
  });
});

describe("stack balance", () => {
  // every construct that enters a state is repeated past the 256 stack
  // slots, then the text after it must read as it reads alone
  const constructs = [
    '"a $b ${c} d" ',
    '"""a ${b}""" ',
    "'c' ",
    "/* a /* b */ */ ",
    "/** @param a */ ",
    "1.5e3f ",
    "0xFFuL ",
    "List<Map<A, B>> ",
    "listOf<Int>() ",
    "a < b ",
    "{ a, b -> a } ",
    "when (x) { 1 -> 2 } ",
    "val x get() = field\n",
    "var x = 1\n private set(v) { field = v }\n",
    "@get:A(1) ",
    "@[A B] ",
    "return@a ",
    "loop@ ",
    "`a b` ",
    "A::b ",
    "a?.b ",
    "data class A ",
    "context(a: A)\nfun f() {}\n",
    "try { } catch (e: E) { } finally { }\n",
    "} ",
  ];
  const tail = "\nval after = 1";
  for (const construct of constructs) {
    it(`stays balanced after 300 of ${JSON.stringify(construct)}`, () => {
      const head = construct.repeat(300);
      const tokens = get_tokens(head + tail);
      const after = tokens
        .filter((t) => t.start >= head.length)
        .map(({ type, match }) => [type, match]);
      expect(after).toEqual(pairs(tail));
    });
  }
});
