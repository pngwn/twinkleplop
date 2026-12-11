import fs from "node:fs";
import path from "node:path";
import { verify } from "@twinkleplop/core/compile";
import { describe, expect, it, test } from "vitest";
import { raw_grammar, tokenize } from "./index.js";

const test_dir = path.join(import.meta.dirname, "..", "test");

const input_files = fs
  .readdirSync(test_dir)
  .filter((file) => file.endsWith(".conf"))
  .sort()
  .map((file) => [
    file.replace(/\.conf$/, ""),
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

// the type of each character of `text` at its `nth` place in `input`, null where no token
const types_at = (input: string, text: string, nth = 0) => {
  let at = -1;
  for (let n = 0; n <= nth; n++) at = input.indexOf(text, at + 1);
  if (at < 0) throw new Error(`${JSON.stringify(text)} not in ${JSON.stringify(input)}`);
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

describe("Nginx Grammar", () => {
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

describe("where a word ends", () => {
  // [input, text, type of text]
  const cases: [string, string, string | null | (string | null)[]][] = [
    ["listen 80;", "listen", "keyword"],
    ["a\\ b c;", "a\\ b", "keyword"],
    ["a b\\;c d;", "d", null],
    ["a b\\;c d;", "d;", [null, "punctuation"]],
    ["a b{c;}", "{", "punctuation"],
    ["a b}c;", "b}c", null],
    ["a b#c;", "#c", null],
    ["a #c;\n;", "#c;", "comment"],
    ["a b${c}d;", "${c}", "variable"],
    ["a b$${c};", "${c}", "variable"],
    ["a b\\${c};", "{", "punctuation"],
    ['a b"c" d;', '"c"', null],
    ["a 'b' \"c\";", "'b'", "string"],
    ["loc}x a;", "loc}x", "keyword"],
    ["location;", "location", "keyword"],
    ["iffy (a);", "(a)", null],
    ["map_hash_bucket_size 64;", "64", "number"],
    ["types_hash_max_size 2048;", "types_hash_max_size", "keyword"],
  ];
  for (const [input, text, type] of cases) {
    it(`reads ${JSON.stringify(text)} in ${JSON.stringify(input)} as ${type}`, () => {
      expect(one_type(input, text)).toEqual(type);
    });
  }
});

describe("arguments", () => {
  it("reads numbers with units and on/off only as whole words", () => {
    expect(one_type("a 10m 1.5k 1h30m 300 0.5;", "10m 1.5k 1h30m 300 0.5")).toEqual([
      "number",
      null,
    ]);
    for (const word of ["10mb", "1.2.3", "1e3", "10m}", "on1", "onoff", "of", "o"]) {
      expect([word, one_type(`a ${word} b;`, word)]).toEqual([word, null]);
    }
    expect(one_type("a on;", "on")).toBe("boolean");
    expect(one_type("a off{", "off")).toBe("boolean");
    expect(one_type("a 10", "10")).toBe("number");
    expect(one_type("a on", "on")).toBe("boolean");
  });

  it("reads variables, captures and braces the way nginx's scripts do", () => {
    expect(one_type("a $host;", "$host")).toBe("variable");
    expect(one_type("a $12;", "$1")).toBe("variable");
    expect(one_type("a $12;", "2")).toBe(null);
    expect(one_type("a $0x;", "$0x")).toBe("variable");
    expect(one_type("a ${a}b;", "${a}")).toBe("variable");
    expect(one_type("a ${a}b;", "b")).toBe(null);
    expect(one_type("a $-x;", "$-x")).toBe(null);
    expect(one_type('a "x$a-$b";', "$a")).toBe("variable");
    expect(one_type('a "x$a-$b";', "-")).toBe("string");
    // nginx keeps the backslash of `\$` and still expands the variable after it
    expect(one_type("a \\$x;", "$x")).toBe("variable");
    expect(one_type('a "\\$x";', "$x")).toBe("variable");
    expect(one_type("a \\\\$x;", "$x")).toBe("variable");
  });

  it("marks only the escapes nginx turns into other characters", () => {
    expect(one_type('a "\\"\\t\\n";', '\\"\\t\\n')).toBe("string_escape");
    expect(one_type('a "\\d";', "\\d")).toBe("string");
    expect(one_type("a \\t\\d;", "\\t")).toBe("string_escape");
    expect(one_type("a \\t\\d;", "\\d")).toBe(null);
  });

  it("reads an argument that starts with ~ as a regex", () => {
    expect(one_type("server_name ~^(www\\.)?(?<d>.+)$;", "~")).toBe("operator");
    expect(one_type("server_name ~^(www\\.)?(?<d>.+)$;", "^(www\\.)?(?<d>.+)$")).toBe("regex");
    expect(one_type("proxy_redirect ~*/u(\\d+) /$1;", "/u(\\d+)")).toBe("regex");
  });
});

describe("strings", () => {
  it("runs a closed string over line breaks", () => {
    const src = 'add_header A "a\nb;\nc";\nlisten 80;';
    expect(one_type(src, '"a\nb;\nc"')).toBe("string");
    expect(one_type(src, "listen")).toBe("keyword");
  });

  it("ends a string with no closing quote at its line end", () => {
    const src = 'add_header A "a;\nlisten 80;';
    expect(one_type(src, '"a;')).toBe("string");
    expect(one_type(src, "listen")).toBe(null);
    expect(one_type(src, ";", 1)).toBe("punctuation");
    expect(one_type("a 'x\\'y;\nb;", "b")).toBe(null);
  });

  it("does not count an escaped quote as the closing one", () => {
    const src = 'a "x\\" y";\nb;';
    expect(one_type(src, '"x')).toBe("string");
    expect(one_type(src, ' y"')).toBe("string");
    expect(one_type(src, "b")).toBe("keyword");
  });
});

describe("location", () => {
  const cases: [string, string, string | null][] = [
    ["location = /a {}", "=", "operator"],
    ["location = /a {}", "/a", null],
    ["location =/a {}", "/a", null],
    ["location ^~ /a {}", "^~", "operator"],
    ["location ^~/a {}", "/a", null],
    ["location ~ \\.php$ {}", "\\.php$", "regex"],
    ["location ~*\\.php$ {}", "~*", "operator"],
    ["location ~*\\.php$ {}", "\\.php$", "regex"],
    ['location ~ "a{2}" {}', '"a{2}"', "regex"],
    ["location /$x {}", "/$x", null],
    ["location @named {}", "@named", null],
  ];
  for (const [input, text, type] of cases) {
    it(`reads ${JSON.stringify(text)} in ${JSON.stringify(input)} as ${type}`, () => {
      expect(one_type(input, text)).toBe(type);
    });
  }
});

describe("if", () => {
  it("marks the parentheses of the condition and its operators", () => {
    const src = "if ($a ~* ^/(x|y)) { return 403; }";
    expect(one_type(src, "(")).toBe("punctuation");
    expect(one_type(src, "~*")).toBe("operator");
    expect(one_type(src, "^/(x|y)")).toBe("regex");
    expect(one_type(src, ")", 1)).toBe("punctuation");
    expect(one_type(src, "return")).toBe("keyword");
  });

  it("closes the condition at a ) with only blanks and comments before {", () => {
    expect(one_type("if ($a = b) {}", ")")).toBe("punctuation");
    expect(one_type("if ($a = b){}", ")")).toBe("punctuation");
    expect(one_type("if ($a = b) # c\n {}", ")")).toBe("punctuation");
    expect(one_type('if ($a = "b" ) {}', ")")).toBe("punctuation");
    expect(one_type("if ($a ~ (b) ) {}", "(b)")).toBe("regex");
    expect(one_type("if ($a ~ (b)x) {}", ")x")).toBe("regex");
  });

  it("reads operators only as whole words", () => {
    expect(one_type("if (-f $a) {}", "-f")).toBe("operator");
    expect(one_type("if (!-d $a) {}", "!-d")).toBe("operator");
    expect(one_type("if (-foo) {}", "-foo")).toBe(null);
    expect(one_type("if ($a != b) {}", "!=")).toBe("operator");
    expect(one_type("if ($a !~* b) {}", "!~*")).toBe("operator");
    expect(one_type("if ($a !~* b) {}", "b")).toBe("regex");
    expect(one_type("if ($a = b) {}", "b")).toBe(null);
  });

  it("reads if without a parenthesis as a plain directive", () => {
    expect(one_type("if x;\nb;", "x")).toBe(null);
    expect(one_type("if x;\nb;", "b")).toBe("keyword");
  });
});

describe("map-style bodies", () => {
  it("reads keys, keyword keys and regex keys", () => {
    const src =
      'map $a $b {\n  default 0;\n  default.example.com 1;\n  ~^x\\d 2;\n  "~*y" 3;\n  "z" 4;\n}\nlisten 80;';
    expect(one_type(src, "default")).toBe("keyword");
    expect(one_type(src, "default.example.com")).toBe("property");
    expect(one_type(src, "^x\\d")).toBe("regex");
    expect(one_type(src, '"~*y"')).toBe("regex");
    expect(one_type(src, '"z"')).toBe("string");
    expect(one_type(src, "listen")).toBe("keyword");
  });

  it("reads every map-style block and returns to directives after it", () => {
    for (const head of ["map $a $b", "geo $a", "split_clients $a $b", "charset_map a b", "types"]) {
      const src = `${head} {\n  k v;\n}\nlisten 80;`;
      expect([head, one_type(src, "k")]).toEqual([head, "property"]);
      expect([head, one_type(src, "listen")]).toEqual([head, "keyword"]);
    }
  });
});

describe("Lua blocks", () => {
  it("ends at the brace that balances, not one in a string, comment or long bracket", () => {
    const src =
      "content_by_lua_block {\n t = {\"}\", '}'}\n -- }\n s = [==[ } ]] ]==]\n --[[ }\n ]]\n}\nlisten 80;";
    expect(one_type(src, " t = {")).toBe("raw_lua");
    expect(one_type(src, "}", 6)).toBe("punctuation");
    expect(one_type(src, "listen")).toBe("keyword");
  });

  it("ends a Lua string not closed on its line at the line end", () => {
    const src = 'access_by_lua_block {\n s = "a\n }\nlisten 80;';
    expect(one_type(src, "}")).toBe("punctuation");
    expect(one_type(src, "listen")).toBe("keyword");
  });

  it("reads arguments before the block and only *_by_lua_block names", () => {
    const src = "set_by_lua_block $res { return 1 }\nx_by_lua_blocks { y; }";
    expect(one_type(src, "$res")).toBe("variable");
    expect(one_type(src, " return 1 ")).toBe("raw_lua");
    expect(one_type(src, "y")).toBe("keyword");
  });
});

describe("stack balance", () => {
  it("reads the statement after 300 of each construct", () => {
    const units = [
      "location ~ ^/a(b)$ { if ($a ~ x) { return 403; } }\n",
      "map $a $b { default 1; ~x 2; }\n",
      'content_by_lua_block { local t = {{1}, "}"} }\n',
      'add_header A "$a\\"" always;\n',
      "a 'b\n",
      "a ${b} $1 10m on;\n",
    ];
    for (const unit of units) {
      expect([unit, one_type(unit.repeat(300) + ";\nlisten 80;", "listen")]).toEqual([
        unit,
        "keyword",
      ]);
    }
  });
});

describe("known limits", () => {
  it("keeps 256 braces open inside a Lua block and ends the 257th too early", () => {
    const body = (n: number) =>
      "content_by_lua_block {" + "{".repeat(n) + "}".repeat(n) + " x }\nlisten 80;";
    expect(one_type(body(256), " x ")).toBe("raw_lua");
    expect(one_type(body(256), "listen")).toBe("keyword");
    expect(one_type(body(257), " x ")).not.toBe("raw_lua");
  });
});
