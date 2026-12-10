import fs from "node:fs";
import path from "node:path";
import { verify } from "@twinkleplop/core/compile";
import { describe, expect, it, test } from "vitest";
import { raw_grammar, tokenize } from "./index.js";

const test_dir = path.join(import.meta.dirname, "..", "test");

const input_files = fs
  .readdirSync(test_dir)
  .filter((file) => file.endsWith(".mk"))
  .sort()
  .map((file) => [file.replace(/\.mk$/, ""), fs.readFileSync(path.join(test_dir, file), "utf-8")]);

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

describe("Make Grammar", () => {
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

describe("what a line is", () => {
  // [line, text, type of text]
  const cases: [string, string, string | null][] = [
    ["CC = gcc", "CC", "variable"],
    ["CC=gcc", "CC", "variable"],
    ["a;b = c", "a;b", "variable"],
    ["$(x)_y := 1", "_y", "variable"],
    ["$(a $(b) c) = 1", " c", "variable"],
    ["a\\:= b", "a\\", "variable"],
    ["export = 1", "export", "variable"],
    ["include = 1", "include", "variable"],
    ["ifeq := 1", "ifeq", "variable"],
    ["define = 1", "define", "variable"],
    ["export define = 1", "define", "variable"],
    ["override export X = 1", "export", "keyword"],
    ["override export = 1", "export", "variable"],
    ["all: a", "all", "function"],
    ["a b c: d", "b", "function"],
    ["$(addprefix $(D)/, a b): c", "a b", null],
    ["a;b: c", "a;b", null],
    ["a\\:b = c", "b", null],
    ["a b = c", "a", null],
    ["foo bar", "foo", null],
    ["$(eval $(call f,a b))", "a b", null],
    ["include-dir: x", "include-dir", "function"],
    ["else.o: x", "else.o", "function"],
    ["ifeq(a,b)", "ifeq", null],
    ["export A B", "B", "variable"],
    ["export A B: c", "B:", "variable"],
    ["override a b: c", "override", "function"],
    ["private", "private", null],
    [".PHONY: a", ".PHONY", "builtin"],
    [".PHONY.x: a", ".PHONY.x", "function"],
    ["a: .WAIT b", ".WAIT", "builtin"],
    ["a: b.WAIT", ".WAIT", null],
  ];
  for (const [line, text, type] of cases) {
    it(`reads ${JSON.stringify(text)} in ${JSON.stringify(line)} as ${type}`, () => {
      expect(one_type(line, text)).toBe(type);
    });
  }
});

describe("rules", () => {
  it("reads target-specific variables after the colon", () => {
    expect(one_type("a: X = 1", "X")).toBe("variable");
    expect(one_type("a: export X := 1", "export")).toBe("keyword");
    expect(one_type("a: export = 1", "export")).toBe("variable");
    expect(one_type("a: export b c", "export")).toBe(null);
    expect(one_type("a: X;Y = 1", "X")).toBe(null);
    expect(one_type("a: X;Y = 1", ";")).toBe("operator");
    expect(one_type("%.o: %.c", "%", 1)).toBe("constant");
  });

  it("ends a rule's recipes at the first line that is not a recipe, comment or conditional", () => {
    const src = "a: b\n# c\n\n\tr1\nifdef X\n\tr2\nendif\n  # d\n\tr3\nV = 1\n\tW = 2\n";
    expect(one_type(src, "r1")).toBe(null);
    expect(one_type(src, "\tr2", 0)).toBe(null);
    expect(one_type(src, "r3")).toBe(null);
    expect(one_type(src, "V")).toBe("variable");
    expect(one_type(src, "W")).toBe("variable");
    expect(one_type("a:\n\tX = 1", "X")).toBe(null);
    expect(one_type("a:\n\tifeq (a,b)", "ifeq")).toBe(null);
  });

  it("marks recipe prefixes and leaves a recipe's # to the shell", () => {
    const src = "a:\n\t@-+echo $@ # x\n";
    expect(one_type(src, "@-+")).toBe("operator");
    expect(one_type(src, "# x")).toBe(null);
    expect(one_type(src, "$@")).toBe("variable");
  });

  it("goes on with a recipe after a continuation and drops the prefix after it", () => {
    const src = "a:\n\techo a \\\n\tX = 1\nB = 2";
    expect(one_type(src, "X")).toBe(null);
    expect(one_type(src, "B")).toBe("variable");
  });
});

describe("recipe prefix", () => {
  it("follows .RECIPEPREFIX set to > and back to a tab", () => {
    const src = ".RECIPEPREFIX = >\na:\n> echo 1\n\tX = 1\n.RECIPEPREFIX =\nb:\n\techo 2\n> c\n";
    expect(one_type(src, ">", 1)).toBe("operator");
    expect(one_type(src, "X")).toBe("variable");
    expect(one_type(src, "echo 2")).toBe(null);
    expect(one_type(src, "c")).toBe(null);
  });

  it("follows += and ?= only while the prefix is unset", () => {
    expect(one_type(".RECIPEPREFIX += >\na:\n> x = 1", "x")).toBe(null);
    expect(one_type(".RECIPEPREFIX ?= >\na:\n> x = 1", "x")).toBe(null);
    expect(one_type(".RECIPEPREFIX = >\n.RECIPEPREFIX += |\na:\n> x = 1", "x")).toBe(null);
  });

  it("keeps the prefix when the value is a reference", () => {
    expect(one_type(".RECIPEPREFIX = $(P)\na:\n\tx = 1", "x")).toBe(null);
  });
});

describe("references", () => {
  it("marks function names only before a blank", () => {
    expect(one_type("x = $(info hi)", "info")).toBe("builtin");
    expect(one_type("x = $(info)", "info")).toBe("variable");
    expect(one_type("x = $(infox y)", "infox y")).toBe("variable");
    expect(one_type("x = $(words $(y))", "words")).toBe("builtin");
    expect(one_type("x = $(word 1,$(y))", "word")).toBe("builtin");
  });

  it("splits arguments at commas only up to the function's last argument", () => {
    expect(one_type("x = $(subst a,b,c,d)", ",", 2)).toBe(null);
    expect(one_type("x = $(subst a,b,c,d)", ",", 1)).toBe("punctuation");
    expect(one_type("x = $(shell a,b)", ",")).toBe(null);
    expect(one_type("x = $(call f,a,b,c,d)", ",", 3)).toBe("punctuation");
  });

  it("reads parentheses and nested references inside a call", () => {
    const src = "x = $(shell (a) $(b)) c\ny = 1";
    expect(one_type(src, "(a)")).toEqual(["punctuation", null]);
    expect(one_type(src, ") c")).toEqual(["variable", null]);
    expect(one_type(src, "y")).toBe("variable");
  });

  it("reads substitution references", () => {
    expect(one_type("x = $(y:%.c=%.o)", "=", 1)).toBe("operator");
    expect(one_type("x = $(y:%.c=%.o)", "%")).toBe("constant");
  });

  it("reads $$ as an escape and $X as a reference", () => {
    expect(one_type("a:\n\techo $$x $@ $(@D)", "$$")).toBe("string_escape");
    expect(one_type("a:\n\techo $$x $@ $(@D)", "$@")).toBe("variable");
  });
});

describe("conditionals", () => {
  it("reads both forms of ifeq and chains of else", () => {
    const src = "ifeq ($(a),b)\nelse ifneq \"c\" 'd'\nelse ifdef v\nelse\nendif";
    expect(one_type(src, "ifneq")).toBe("keyword");
    expect(one_type(src, '"c"')).toBe("string");
    expect(one_type(src, "'d'")).toBe("string");
    expect(one_type(src, "v")).toBe("variable");
    expect(one_type(src, "endif")).toBe("keyword");
  });
});

describe("define", () => {
  it("reads a body as text up to the endef that closes it", () => {
    const src = "define a\ndefine b\nx # y\nendef\n\tendef\nendef#z\nendef\nc = 1";
    expect(one_type(src, "x # y")).toBe(null);
    expect(one_type(src, "\tendef")).toBe(null);
    expect(one_type(src, "endef#z")).toBe(null);
    expect(one_type(src, "endef", 3)).toBe("keyword");
    expect(one_type(src, "c")).toBe("variable");
  });

  it("does not end at an endef that a continuation joins to the line before", () => {
    const src = "define a\nx \\\nendef\nendef\nc = 1";
    expect(one_type(src, "endef")).toBe(null);
    expect(one_type(src, "c")).toBe("variable");
  });
});

describe("comments", () => {
  it("runs a comment on over a continuation and keeps \\# out of comments", () => {
    const src = "# a \\\nb\nx = a\\#b # c\n";
    expect(one_type(src, "\\\nb")).toBe("comment");
    expect(one_type(src, "\\#")).toBe("string_escape");
    expect(one_type(src, "# c")).toBe("comment");
  });
});

describe("stack balance", () => {
  it("reads the line after 300 nested defines and 300 unclosed references", () => {
    const defines = "define a\n".repeat(300) + "endef\n".repeat(300) + "x = 1";
    expect(one_type(defines, "x")).toBe("variable");
    const refs = "y = " + "$(".repeat(100) + "\n".repeat(1) + "x = 1\n";
    expect(one_type(refs.repeat(5), "x", 4)).toBe("variable");
  });
});

describe("known limits", () => {
  it("reads the rest of a line as one reference past 16 nested references", () => {
    const deep = "$(a ".repeat(17) + ")".repeat(17);
    expect(one_type(`x = ${deep} y\nz: w\n`, " y")).toBe("variable");
    expect(one_type(`x = ${deep} y\nz: w\n`, "z")).toBe("function");
    expect(one_type(`${deep}: w\n`, ": w")).toBe("variable");
  });

  it("keeps 257 nested defines open and ends the 258th too early", () => {
    const body = (n: number) => "define a\n".repeat(n) + "endef\n".repeat(n - 1) + "x: y\n";
    expect(one_type(body(257), "x")).toBe(null);
    expect(one_type(body(258), "x")).toBe("function");
  });
});
