import fs from "node:fs";
import path from "node:path";
import { verify } from "@twinkleplop/core/compile";
import { describe, expect, it, test } from "vitest";
import { raw_grammar, tokenize } from "./index.js";

const test_dir = path.join(import.meta.dirname, "..", "test");

const input_files = fs
  .readdirSync(test_dir)
  .filter((file) => file.endsWith(".swift"))
  .sort()
  .map((file) => [
    file.replace(/\.swift$/, ""),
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

describe("Swift Grammar", () => {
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
    for (const [src, word] of [
      ["open class A {}", "open"],
      ["final class A {}", "final"],
      ["override func f() {}", "override"],
      ["public private(set) var x = 1", "set"],
      ["nonisolated(unsafe) var x = 1", "nonisolated"],
      ["unowned(safe) let x = y", "unowned"],
      ["required convenience init() {}", "convenience"],
      ["lazy var x = 1", "lazy"],
      ["mutating func f() {}", "mutating"],
      ["indirect case a(A)", "indirect"],
      ["prefix operator √", "prefix"],
      ["package func f() {}", "package"],
      ["{ [weak self] in }", "weak"],
      ["func f() -> some View", "some"],
      ["let x: any Error", "any"],
      ["func f(_ x: borrowing Box)", "borrowing"],
      ["consuming func take()", "consuming"],
      ["func f(_ x: sending Box)", "sending"],
      ["func f<each T>(_ v: repeat each T)", "each"],
      ["let x = await load()", "await"],
      ["let x = await .ready", "await"],
      ["let x = consume y", "consume"],
      ["let x = copy y", "copy"],
      ["func f() async throws", "async"],
      ["func f() async -> Int", "async"],
      ["async let x = f()", "async"],
      ["var x: Int { get { 1 } set { } }", "get"],
      ["var x: Int { get { 1 } set { } }", "set"],
      ["var x: Int { get set }", "get"],
      ["var x: Int { get async throws { 1 } }", "get"],
      ["var x = 1 { willSet { } didSet(old) { } }", "willSet"],
      ["var x = 1 { willSet { } didSet(old) { } }", "didSet"],
      ["set(value) { }", "set"],
      ["actor Counter {}", "actor"],
      ['macro m() = #externalMacro(module: "a", type: "b")', "macro"],
    ]) {
      expect([src, type_of(src, word)]).toEqual([src, "keyword"]);
    }
  });

  it("reads them as names where a name stands", () => {
    for (const [src, word] of [
      ["let open = 1", "open"],
      ["file.open()", "open"],
      ["if open { }", "open"],
      ["let some = 1", "some"],
      ["case .some(let x): break", "some"],
      ["f(some: any)", "some"],
      ["f(some: any)", "any"],
      ["let copy = x", "copy"],
      ["return copy\n", "copy"],
      ["copy.append(1)", "copy"],
      ["x = copy + 1", "copy"],
      ['let package = Package(name: "x")', "package"],
      ["let actor = a", "actor"],
      ["Task { actor in }", "actor"],
      ["queue.async { }", "async"],
      ["let async = 1", "async"],
      ["get(path)", "get"],
      ["let get = 1", "get"],
      ["x.set(1)", "set"],
      ["let await = 1", "await"],
      ["f(weak: 1)", "weak"],
      ["xs.map { value in value }", "value"],
      ["case async\n", "async"],
    ]) {
      expect([src, type_of(src, word)]).not.toEqual([src, "keyword"]);
    }
  });

  it("reads reserved words as argument labels before `:`", () => {
    for (const [src, word] of [
      ["query(for: key)", "for"],
      ["f(in: scope, default: 0)", "in"],
      ["f(in: scope, default: 0)", "default"],
      ["func f(for x: Int)", "for"],
      ["} catch: { e in }", "catch"],
      ['"\\(f(as: Int.self))"', "as"],
    ]) {
      expect([src, type_of(src, word)]).toEqual([src, "identifier"]);
    }
    expect(type_of("switch x { default: break }", "default")).toBe("keyword");
  });

  it("keeps `.init`, `.self` and `.Type` keywords and other members names", () => {
    expect(type_of("x = .init()", "init")).toBe("keyword");
    expect(type_of("T.self", "self")).toBe("keyword");
    expect(type_of("let t: T.Type", "Type")).toBe("keyword");
    expect(type_of("x.default", "default")).toBe("identifier");
    expect(type_of("x.for", "for")).toBe("identifier");
  });
});

describe("names", () => {
  it("reads calls, types, closure parameters and `$0`", () => {
    expect(type_of("f(x)", "f")).toBe("function");
    expect(type_of("make<Int>(1)", "make")).toBe("function");
    expect(type_of("Plot(name: x)", "Plot")).toBe("class_name");
    expect(type_of("xs.map { a, b in a }", "a")).toBe("parameter");
    expect(type_of("xs.map { (a: Int) -> Int in a }", "a")).toBe("parameter");
    expect(type_of("xs.map { $0 + 1 }", "$0")).toBe("variable");
    expect(type_of("$value.x", "$value")).toBe("identifier");
    expect(type_of("for x in xs { }", "x")).toBe("identifier");
    expect(type_of("withLock { for x in xs { } }", "x")).toBe("identifier");
  });

  it("reads backtick names, a function before `(`", () => {
    expect(type_of("let `class` = 1", "`class`")).toBe("identifier");
    expect(type_of("`default`(x)", "`default`")).toBe("function");
    expect(type_of("let `a\nb = 1", "b")).toBe("identifier");
  });

  it("reads key paths", () => {
    expect(pairs("\\.a.b")).toEqual([
      ["operator", "\\"],
      ["punctuation", "."],
      ["identifier", "a"],
      ["punctuation", "."],
      ["identifier", "b"],
    ]);
  });
});

describe("generics", () => {
  it("reads `<` after a name as generic arguments when they close", () => {
    expect(type_of("Array<Int>()", "<")).toBe("punctuation");
    expect(type_of("let b: Dictionary<String, Array<Set<Int>>> = [:]", ">>>")).toBe("punctuation");
    expect(type_of("let g = Optional<(Int) -> Void>.none", "->")).toBe("operator");
    expect(type_of("func f<T: P>(_ x: T)", "<")).toBe("punctuation");
  });

  it("reads `<` as an operator otherwise", () => {
    expect(type_of("x < y", "<")).toBe("operator");
    expect(type_of("p<q", "<")).toBe("operator");
    expect(type_of("a<b && c>d", "<")).toBe("operator");
    expect(type_of("m >= o", ">=")).toBe("operator");
  });
});

describe("strings", () => {
  it("reads interpolation, nested strings and escapes", () => {
    const src = '"a \\(f("b \\(c)")) \\u{1F600}"';
    expect(type_of(src, "f")).toBe("function");
    expect(type_of(src, "c")).toBe("identifier");
    expect(type_of(src, "\\u{1F600}")).toBe("string_escape");
    expect(one_type(src, '"', 3)).toBe("string");
  });

  it("reads extended delimiters with any matching number of `#`", () => {
    const src = '##"a "# \\n \\#n \\##n \\##(x) b"## + y';
    expect(type_of(src, "\\##n")).toBe("string_escape");
    expect(one_type(src, "\\#n")).toBe("string");
    expect(type_of(src, "x")).toBe("identifier");
    expect(type_of(src, "y")).toBe("identifier");
    expect(one_type('#"""#; x', '#"""#')).toBe("string");
    expect(type_of('#"""#; x', "x")).toBe("identifier");
  });

  it('reads multi-line strings to `"""` with interpolation across lines', () => {
    const src = 'let s = """\n  a "b" \\(f(\n  x)) c\n  """\nlet y = 1';
    expect(one_type(src, 'a "b"')).toBe("string");
    expect(type_of(src, "x")).toBe("identifier");
    expect(type_of(src, "y")).toBe("identifier");
  });
});

describe("regex literals", () => {
  it("reads `/.../` where the compiler's lexer does", () => {
    for (const [src, text] of [
      ["let r = /\\d+/", "/\\d+/"],
      ["f(/a/, /b/)", "/b/"],
      ["let r = /[(]+/", "/[(]+/"],
      ["let r = /[/]/", "/[/"],
      ["let r = /a\\/b/", "/a\\/b/"],
      ["if x.contains(/[A-Z]/) {", "/[A-Z]/"],
    ]) {
      expect([src, one_type(src, text)]).toEqual([src, "regex"]);
    }
  });

  it("reads `/` as division otherwise", () => {
    for (const src of [
      "let x = a / b / c",
      "let x = a/b/c",
      "let x = (a) / (b)",
      "let x = (y /z) / w",
      "let x = 1 /a /2",
      "x /= 2",
      "let x = 1 // a comment /a/",
    ]) {
      expect([src, get_tokens(src).some((t) => t.type === "regex")]).toEqual([src, false]);
    }
  });

  it("reads `#/.../#` on one line or many", () => {
    expect(one_type("let r = #/a/b/# + x", "#/a/b")).toBe("regex");
    expect(type_of("let r = #/a/b/# + x", "x")).toBe("identifier");
    const lines = "let r = #/\n  a / b # c\n  /#\nlet y = 1";
    expect(one_type(lines, "a / b # c")).toBe("regex");
    expect(type_of(lines, "y")).toBe("identifier");
    expect(one_type("##/a/#b/##", "/#b")).toBe("regex");
  });
});

describe("numbers", () => {
  it("reads every kind of literal as one number", () => {
    for (const n of [
      "1_000_000",
      "3.14",
      "1e10",
      "2.5E-3",
      "0xFF",
      "0x1p3",
      "0x1.8p-2",
      "0o17",
      "0b1010_0101",
    ]) {
      expect([n, pairs(`x = ${n}`).at(-1)]).toEqual([n, ["number", n]]);
    }
  });

  it("ends a number at a `.` that starts a member or range", () => {
    expect(pairs("0xFF.description").map(([t]) => t)).toEqual([
      "number",
      "punctuation",
      "identifier",
    ]);
    expect(pairs("1..<2")).toEqual([
      ["number", "1"],
      ["operator", "..<"],
      ["number", "2"],
    ]);
    expect(type_of("pair.0", "0")).toBe("number");
  });
});

describe("comments", () => {
  it("nests block comments and reads doc callouts", () => {
    expect(one_type("/* a /* b */ c */ x", "/* a /* b */ c */")).toBe("comment");
    expect(type_of("/* a /* b */ c */ x", "x")).toBe("identifier");
    const doc =
      "/// - Parameter count: how many\n/// - Returns: a value\n///   - item: one\nlet x = 1";
    expect(type_of(doc, "Parameter")).toBe("keyword");
    expect(type_of(doc, "count")).toBe("parameter");
    expect(type_of(doc, "Returns")).toBe("keyword");
    expect(type_of(doc, "item")).toBe("parameter");
    expect(type_of(doc, "x")).toBe("identifier");
    const block = "/**\n * - Parameter x: a /* b */ c\n */\nlet y = 1";
    expect(type_of(block, "x")).toBe("parameter");
    expect(type_of(block, "y")).toBe("identifier");
  });
});

describe("half-written input", () => {
  const tail = "let after = 1";
  const cases: Record<string, string> = {
    "an unclosed string": 'let s = "abc\n',
    "an unclosed extended string": 'let s = ##"abc"#\n',
    "a string whose interpolation ends at the line end": 'let s = "a \\(f(b\n',
    "an unclosed backtick name": "let `a b\n",
    "an unclosed regex": "let r = #/abc\n",
    "a bare slash without a close": "let r = (/abc\n",
    "an unclosed generic list": "let a = Array<Int\n",
    "an attribute left open": "@available(iOS 13,\n",
    "an unclosed line doc": "/// - Parameter\n",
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

  it("runs an unclosed block comment, multi-line string or regex to the end, as the compiler does", () => {
    for (const [src, type] of [
      ["/* a /* b */\nlet x = 1", "comment"],
      ['"""\na\nlet x = 1', "string"],
      ["#/\na\nlet x = 1", "regex"],
    ]) {
      expect([src, one_type(src, "let")]).toEqual([src, type]);
    }
  });

  it("ends a closure look-ahead that reaches the end of the input (fuzz seed 570 looped forever)", () => {
    for (const src of ["{...a", "{ a", "{ a, b", "f {", "{ [weak self"]) {
      const text = get_tokens(src)
        .map((t) => t.match)
        .join("");
      expect([src, text]).toEqual([src, src.replace(/ /g, "")]);
    }
  });
});

describe("stack balance", () => {
  // every construct that enters a state is repeated past the 256 stack
  // slots, then the text after it must read as it reads alone
  const constructs = [
    '"a \\(b) \\(c(d)) e" ',
    '"""\na \\(b)\n""" ',
    '#"a \\#(b)"# ',
    '##"""\na\n"""## ',
    "/* a /* b */ */ ",
    "/** - Parameter a: b */ ",
    "/// - Returns: a\n",
    "#/a/b/# ",
    "f(/a+/) ",
    "1.5e3 + 0x1.8p2 ",
    "Array<Dictionary<A, B>>() ",
    "make<Int>(1) ",
    "a < b ",
    "{ a, b in a } ",
    "{ [weak self] x in } ",
    "f(for: x) ",
    "var x: Int { get { 1 } set(v) { } }\n",
    "@available(iOS 13, *) ",
    "#if os(iOS)\n#endif\n",
    "`a b` ",
    "a?.b ",
    "final class A {} ",
    "await f() ",
    "some View ",
    "$0.a ",
  ];
  const tail = "\nlet after = 1";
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
