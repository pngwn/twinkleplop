import fs from "node:fs";
import path from "node:path";
import { tokenize as core_tokenize } from "@twinkleplop/core";
import { verify } from "@twinkleplop/core/compile";
import { describe, expect, it, test } from "vitest";
import { grammar, raw_grammar, tokenize } from "./index.js";

const read = tokenize();

const test_dir = path.join(import.meta.dirname, "..", "test");

const input_files = fs
  .readdirSync(test_dir)
  .filter((file) => file.endsWith(".rb"))
  .map((file) => [file, fs.readFileSync(path.join(test_dir, file), "utf-8")]);

const output_modules = import.meta.glob("../test/*.js", {
  eager: true,
}) as Record<string, { test: string }>;

const output_files = Object.entries(output_modules).map((module) => [
  path.basename(module[0]),
  module[1].test,
]);

input_files.sort((a, b) => a[0].localeCompare(b[0]));
output_files.sort((a, b) => a[0].localeCompare(b[0]));

function get_tokens(input: string, result = read(input)) {
  const tokens = [];
  for (let i = 0; i < result.tokens.length / 3; i++) {
    const type = result.token_types[result.tokens[i * 3]];
    const start = result.tokens[i * 3 + 1];
    const end = result.tokens[i * 3 + 2];
    const match = input.substring(start, end);
    tokens.push({ type, start, end, match });
  }
  return tokens;
}

// [type, text] of each token
const raw = (src: string) => get_tokens(src).map(({ type, match }) => [type, match]);

const of_type = (src: string, type: string) =>
  get_tokens(src)
    .filter((token) => token.type === type)
    .map((token) => token.match);

// the type of the token that holds the first `text` in `src`
const type_at = (src: string, text: string, from = 0) => {
  const at = src.indexOf(text, from);
  return get_tokens(src).find((token) => token.start <= at && at < token.end)?.type;
};

describe("Ruby Grammar", () => {
  test("verify", () => {
    expect(verify(raw_grammar)).toEqual([]);
  });

  it("has an output for every fixture", () => {
    expect(output_files.map(([name]) => name)).toEqual(
      input_files.map(([name]) => name.replace(".rb", ".output.js")),
    );
  });

  for (let i = 0; i < input_files.length; i++) {
    const test_name = input_files[i][0].replace(".rb", "");
    it(`should tokenize ${test_name}`, () => {
      expect(get_tokens(input_files[i][1])).toEqual(output_files[i][1]);
    });
  }
});

describe("methods", () => {
  it("names operator, setter, predicate and self methods as functions", () => {
    for (const [src, name] of [
      ["def <=>(o) = 0", "<=>"],
      ["def ==(o); end", "=="],
      ["def [](i) = 0", "[]"],
      ["def []=(i, v); end", "[]="],
      ["def -@; end", "-@"],
      ["def self.+(o) = 1", "+"],
      ["def name=(v); end", "name="],
      ["def empty? = true", "empty?"],
      ["def clear!; end", "clear!"],
      ["def self.build; end", "build"],
      ["def GET; end", "GET"],
    ]) {
      expect([src, of_type(src, "function")]).toEqual([src, [name]]);
    }
  });

  it("reads an endless def's `=` as an operator", () => {
    expect(raw("def a = 1")).toEqual([
      ["keyword", "def"],
      ["function", "a"],
      ["operator", "="],
      ["number", "1"],
    ]);
  });

  it("names a call before `(` as a function, and a name after `.` as an identifier", () => {
    expect(of_type("puts(a.b, c.d())", "function")).toEqual(["puts", "d"]);
    expect(of_type("a.class.end.if", "keyword")).toEqual([]);
  });

  it("reads keyword methods ending in ? or ! as names", () => {
    expect(of_type("next? && rescue!(x)", "keyword")).toEqual([]);
    expect(of_type("defined?(@a)", "keyword")).toEqual(["defined?"]);
  });
});

describe("symbols and keys", () => {
  it("reads plain, quoted and operator symbols", () => {
    for (const symbol of [":a", ':"b c"', ":'d'", ":+", ":[]=", ":@x", ":$1"]) {
      const src = `[${symbol}, b]`;
      const types = get_tokens(src).flatMap(({ type, match }) => [...match].map(() => type));
      expect([symbol, types.slice(1, 1 + symbol.length)]).toEqual([
        symbol,
        [...symbol].map(() => "constant"),
      ]);
    }
  });

  it("makes `name:` keys and quoted keys properties", () => {
    expect(of_type("f(a: 1, \"b c\": 2, 'd': 3, if: 4)", "property")).toEqual([
      "a",
      ":",
      '"b c"',
      ":",
      "'d'",
      ":",
      "if:",
    ]);
  });

  it("does not take `::` or a ternary's `:` for a key", () => {
    expect(of_type("A::B", "property")).toEqual([]);
    expect(of_type("a ? b : c", "property")).toEqual([]);
    expect(of_type("a ? b :c", "property")).toEqual([]);
  });
});

describe("strings", () => {
  it("reads nested interpolation as code", () => {
    expect(raw('"a #{"b #{c} d"} e"')).toEqual([
      ["string", '"a '],
      ["punctuation", "#{"],
      ["string", '"b '],
      ["punctuation", "#{"],
      ["identifier", "c"],
      ["punctuation", "}"],
      ["string", ' d"'],
      ["punctuation", "}"],
      ["string", ' e"'],
    ]);
  });

  it("reads `#@x`, `#@@x` and `#$x` as variables in a string", () => {
    expect(of_type('"#@a #@@b #$c #$1"', "variable")).toEqual(["#@a", "#@@b", "#$c", "#$1"]);
  });

  it("does not interpolate single quotes", () => {
    expect(raw("'a #{b}'")).toEqual([["string", "'a #{b}'"]]);
  });

  it("reads percent literals with any delimiter, nesting brackets", () => {
    for (const src of [
      "%w(a (b) c)",
      "%q{a {b} c}",
      "%Q<a <b> c>",
      "%(a (b) c)",
      "%w|a b|",
      "%x^ls^",
    ]) {
      expect([src, raw(src).map(([type]) => type)]).toEqual([src, ["string"]]);
    }
    expect(raw("%r{a{1}}i")).toEqual([["regex", "%r{a{1}}i"]]);
    expect(raw("%i[a [b] c]; %s!a!")).toEqual([
      ["constant", "%i[a [b] c]"],
      ["punctuation", ";"],
      ["constant", "%s!a!"],
    ]);
  });

  it("interpolates %Q, %W, %I, %r and %x but not %q, %w, %i or %s", () => {
    for (const kind of ["Q", "W", "I", "r", "x", ""]) {
      const src = `%${kind}(#{a})`;
      expect([src, of_type(src, "identifier")]).toEqual([src, ["a"]]);
    }
    for (const kind of ["q", "w", "i", "s"]) {
      const src = `%${kind}(#{a})`;
      expect([src, of_type(src, "identifier")]).toEqual([src, []]);
    }
  });

  it("reads ?-character literals, and ? as a ternary", () => {
    expect(raw("?a ? ?\\n : ?é")).toEqual([
      ["string", "?a"],
      ["operator", "?"],
      ["string", "?"],
      ["string_escape", "\\n"],
      ["punctuation", ":"],
      ["string", "?é"],
    ]);
    expect(of_type("a ? b : c", "string")).toEqual([]);
    expect(of_type("empty? ? 1 : 2", "string")).toEqual([]);
  });
});

describe("heredocs", () => {
  it("reads the body after the opener's line, up to the line with the id", () => {
    expect(raw("x = <<~A.strip\n  b #{c}\nA\nd")).toEqual([
      ["identifier", "x"],
      ["operator", "="],
      ["string", "<<~A"],
      ["punctuation", "."],
      ["identifier", "strip"],
      ["string", "  b "],
      ["punctuation", "#{"],
      ["identifier", "c"],
      ["punctuation", "}"],
      ["string", "\n"],
      ["string", "A"],
      ["identifier", "d"],
    ]);
  });

  it("reads several bodies on one line, one after another", () => {
    expect(raw("f(<<A, <<-'B')\na\nA\n#{b}\n  B\nc")).toEqual([
      ["function", "f"],
      ["punctuation", "("],
      ["string", "<<A"],
      ["punctuation", ","],
      ["string", "<<-'B'"],
      ["punctuation", ")"],
      ["string", "a\n"],
      ["string", "A"],
      ["string", "#{b}\n"],
      ["string", "B"],
      ["identifier", "c"],
    ]);
  });

  it("needs the id alone at the start of a line for `<<`, indented for `<<-` and `<<~`", () => {
    expect(type_at("<<A\n  A\nA\nb", "b")).toBe("identifier");
    expect(type_at("<<A\n  A\nA\nb", "  A")).toBe("string");
    expect(type_at("<<-A\n  A\nb", "b")).toBe("identifier");
  });

  it("goes on inside braces and interpolation after the body", () => {
    expect(raw('{ a: <<~B }\nb\nB\nc = "#{<<~D}"\nd\nD\ne')).toEqual([
      ["punctuation", "{"],
      ["property", "a"],
      ["property", ":"],
      ["string", "<<~B"],
      ["punctuation", "}"],
      ["string", "b\n"],
      ["string", "B"],
      ["identifier", "c"],
      ["operator", "="],
      ["string", '"'],
      ["punctuation", "#{"],
      ["string", "<<~D"],
      ["punctuation", "}"],
      ["string", '"'],
      ["string", "d\n"],
      ["string", "D"],
      ["identifier", "e"],
    ]);
    expect(type_at("[{\n  a: <<~B\n  b\n  B\n}]\nc", "c", 20)).toBe("identifier");
  });

  it("reads `<<` with no id, and `class << self`, as an operator", () => {
    expect(of_type("a << b\nb", "operator")).toEqual(["<<"]);
    expect(of_type("class << self; end", "operator")).toEqual(["<<"]);
    expect(of_type("1 <<2", "operator")).toEqual(["<<"]);
  });

  it("leaves the bodies out of the grammar alone, which reads only the opener", () => {
    const src = "x = <<~A\n#{b}\nA\n";
    const types = get_tokens(src, core_tokenize(src, grammar)).map(({ type }) => type);
    expect(types.slice(0, 3)).toEqual(["identifier", "operator", "heredoc_open"]);
  });
});

describe("regex and division", () => {
  it("reads `/` after a value as division", () => {
    for (const src of [
      "a / b / c",
      "a/b/c",
      "1 / 2 / 3",
      "f() / 2 / 3",
      "a[0] / 2 / 3",
      "@a / 2 / 3",
    ]) {
      expect([src, of_type(src, "regex")]).toEqual([src, []]);
    }
  });

  it("reads `/` where a value starts as a regex", () => {
    for (const [src, regex] of [
      ["x = /a b/", "/a b/"],
      ["puts /a b/", "/a b/"],
      ["f(/a/i)", "/a/i"],
      ["a =~ /b/", "/b/"],
      ["when /b/ then", "/b/"],
      ["a ? /b/ : c", "/b/"],
      ["split /,\\s*/", "/,\\s*/"],
    ]) {
      expect([src, of_type(src, "regex")]).toEqual([src, [regex]]);
    }
  });

  it("reads `%` after a value as modulo and before one as a literal", () => {
    expect(of_type("a % 3", "operator")).toEqual(["%"]);
    expect(of_type('"%d" % 3', "operator")).toEqual(["%"]);
    expect(of_type("puts %w[a]", "string")).toEqual(["%w[a]"]);
  });
});

describe("numbers and variables", () => {
  it("reads every number form", () => {
    for (const src of [
      "1_000",
      "0x1F",
      "0b10",
      "0o17",
      "017",
      "0d9",
      "1.5",
      "1e10",
      "1.5e-3",
      "3r",
      "1.5r",
      "2i",
      "3ri",
    ]) {
      expect([src, raw(src).map(([type]) => type)]).toEqual([src, raw(src).map(() => "number")]);
      expect([
        src,
        raw(src)
          .map(([, text]) => text)
          .join(""),
      ]).toEqual([src, src]);
    }
    expect(raw("1..10")).toEqual([
      ["number", "1"],
      ["operator", ".."],
      ["number", "10"],
    ]);
  });

  it("reads globals, instance and class variables", () => {
    expect(of_type("$1 $~ $! @@a @b $stdout $-w", "variable")).toEqual([
      "$1",
      "$~",
      "$!",
      "@@a",
      "@b",
      "$stdout",
      "$-w",
    ]);
  });

  it("reads constants and `::`", () => {
    expect(raw("A::B.c::D")).toEqual([
      ["constant", "A"],
      ["punctuation", "::"],
      ["constant", "B"],
      ["punctuation", "."],
      ["identifier", "c"],
      ["punctuation", "::"],
      ["constant", "D"],
    ]);
  });
});

describe("blocks and patterns", () => {
  it("reads block parameters in do and brace blocks", () => {
    expect(of_type("a.each do |b, (c, d), *e, f: 1, &g| end", "parameter")).toEqual([
      "b",
      "c",
      "d",
      "e",
      "f",
      "g",
    ]);
    expect(of_type("a.map { |x| x }", "parameter")).toEqual(["x"]);
  });

  it("reads safe navigation as punctuation", () => {
    expect(raw("a&.b")).toEqual([
      ["identifier", "a"],
      ["punctuation", "&."],
      ["identifier", "b"],
    ]);
  });

  it("reads `in` and `=>` patterns", () => {
    expect(raw("case a\nin {b:} then b\nend\nc => [d]")).toEqual([
      ["keyword", "case"],
      ["identifier", "a"],
      ["keyword", "in"],
      ["punctuation", "{"],
      ["property", "b"],
      ["property", ":"],
      ["punctuation", "}"],
      ["keyword", "then"],
      ["identifier", "b"],
      ["keyword", "end"],
      ["identifier", "c"],
      ["operator", "=>"],
      ["punctuation", "["],
      ["identifier", "d"],
      ["punctuation", "]"],
    ]);
  });
});

describe("comments and data", () => {
  it("reads =begin to =end at the start of lines as a comment", () => {
    expect(of_type("a\n=begin x\nb\n=end y\nc", "identifier")).toEqual(["a", "c"]);
    expect(of_type("a =begin", "comment")).toEqual([]);
  });

  it("reads everything after __END__ as data", () => {
    expect(of_type('a\n__END__\ndef "b', "keyword")).toEqual(["__END__"]);
    expect(of_type("a = __END__", "keyword")).toEqual([]);
  });
});

describe("unfinished input", () => {
  // an input cut off at its end keeps its color to the end of the input
  it("reads an unclosed string, heredoc, percent literal or interpolation to the end", () => {
    for (const [src, type] of [
      ['"a #{b', "identifier"],
      ['"a #{b} c', "string"],
      ["<<~A\nb c", "string"],
      ["<<~A\n#{b", "identifier"],
      ["%w(a (b c", "string"],
      ['"#{ f { |x| y', "identifier"],
      ["/a b", "regex"],
      [":'a b", "constant"],
      ["`a b", "string"],
      ["=begin\na b", "comment"],
    ]) {
      const tokens = get_tokens(src);
      const last = tokens[tokens.length - 1];
      expect([src, last.end, last.type]).toEqual([src, src.length, type]);
    }
  });

  it("does not throw on a stack deeper than the grammar holds", () => {
    for (const unit of ["{", "#{", '"#{', "(", "[", "{ |a| ", "%w(", "%q("]) {
      const src = unit.repeat(400) + "a";
      expect(() => read(src)).not.toThrow();
      expect(get_tokens(src).every(({ start, end }) => start < end && end <= src.length)).toBe(
        true,
      );
    }
  });
});
