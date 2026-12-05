import { describe, it, expect, test } from "vitest";
import { tokenize as core_tokenize } from "@twinkleplop/core";
import { verify } from "@twinkleplop/core/compile";
import { grammar, raw_grammar, language } from "./index.js";
import fs from "node:fs";
import path from "node:path";

const test_dir = path.join(import.meta.dirname, "..", "test");
const snapshots = import.meta.glob("../test/*.output.js", { eager: true }) as Record<
  string,
  { test: { type: string; start: number; end: number; match: string }[] }
>;

function get_tokens(input: string) {
  const result = core_tokenize(input, grammar);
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
// one kind per character, spaces and line ends left out
const kinds = (input: string) => {
  const out = new Array<string>(input.length).fill("-");
  for (const t of get_tokens(input)) for (let i = t.start; i < t.end; i++) out[i] = t.type;
  return out.filter((_, i) => !/\s/.test(input[i]));
};

describe("TLA+ grammar", () => {
  test("verify", () => expect(verify(raw_grammar)).toEqual([]));

  for (const file of fs.readdirSync(test_dir).filter((f) => f.endsWith(".tla"))) {
    it(`tokenizes ${file}`, () => {
      const input = fs.readFileSync(path.join(test_dir, file), "utf8");
      const base = file.slice(0, file.lastIndexOf("."));
      expect(get_tokens(input)).toEqual(snapshots[`../test/${base}.output.js`].test);
    });
  }

  it("renders html through language()", () => {
    expect(language()("Init == x = 1")).toContain('<span class="tok function">Init</span>');
  });
});

describe("modules", () => {
  it("styles the header and footer", () => {
    expect(pairs("---- MODULE Spec ----\nx == 1\n====")).toEqual([
      ["comment", "----"],
      ["keyword", "MODULE"],
      ["namespace", "Spec"],
      ["comment", "----"],
      ["function", "x"],
      ["operator", "=="],
      ["number", "1"],
      ["comment", "===="],
    ]);
  });

  it("leaves text before the header and after the footer plain", () => {
    const input = "IF a THEN b\n---- MODULE M ----\nIF c THEN d\n=====\nIF e THEN f";
    expect(of_type(input, "keyword")).toEqual(["MODULE", "IF", "THEN"]);
    expect(of_type(input, "identifier")).toEqual(["c", "d"]);
  });

  it("closes the innermost module at each footer", () => {
    const input = "---- MODULE A ----\n---- MODULE B ----\nx == 1\n====\ny == 2\n====\nz == 3";
    expect(of_type(input, "namespace")).toEqual(["A", "B"]);
    expect(of_type(input, "function")).toEqual(["x", "y"]);
    expect(of_type(input, "identifier")).toEqual([]);
  });

  it("reads input without a header as a module body", () => {
    expect(of_type("Init == x = 0\n====\nNext == x' = 1", "function")).toEqual(["Init", "Next"]);
  });

  it("styles a run of four or more dashes as a separator", () => {
    expect(pairs("a == 1\n--------\nb == 2")).toEqual([
      ["function", "a"],
      ["operator", "=="],
      ["number", "1"],
      ["comment", "--------"],
      ["function", "b"],
      ["operator", "=="],
      ["number", "2"],
    ]);
  });

  it("finds a header that has no space around MODULE", () => {
    expect(of_type("lead\n----MODULE Tight----\nx == 1", "namespace")).toEqual(["Tight"]);
  });
});

describe("names", () => {
  it("styles definitions and applications as function", () => {
    const input = "Init == 1\nOp(a, b) == a\nf[x \\in S] == x\nUse == Op(1, 2) + f[3]\nU ≜ 1";
    expect(of_type(input, "function")).toEqual(["Init", "Op", "f", "Use", "Op", "U"]);
  });

  it("does not treat a bracket that holds another bracket as a definition", () => {
    expect(of_type("f[x \\in [S -> T]] == 1", "function")).toEqual([]);
  });

  it("styles instances and module references as namespace", () => {
    const input = "I == INSTANCE M WITH x <- y\nv == I!Op(1) /\\ I !Other /\\ I ! No";
    expect(of_type(input, "namespace")).toEqual(["I", "I!", "I", "!"]);
    expect(of_type(input, "function")).toEqual(["v", "Op"]);
  });

  it("styles primed names and the parts of EXCEPT as variable", () => {
    const input = "x' = [f EXCEPT ![1] = @ + 1, !.a = @]";
    expect(of_type(input, "variable")).toEqual(["x'", "!", "@", "!", "@"]);
    expect(of_type("a!!b", "operator")).toEqual(["!!"]);
  });

  it("styles record fields after [ or a comma as property", () => {
    const input = "[a |-> 1, b |-> 2,\n (* c *) c ↦ 3]\n[x \\in S |-> x]";
    expect(of_type(input, "property")).toEqual(["a", "b", "c"]);
  });

  it("styles the parameters and name of operator definitions", () => {
    expect(pairs("a \\oplus b == 1")).toEqual([
      ["parameter", "a"],
      ["function", "\\oplus"],
      ["parameter", "b"],
      ["operator", "=="],
      ["number", "1"],
    ]);
    expect(of_type("x^+ == 1\nf ++ g == 2\na (+) b == 3", "function")).toEqual(["^+", "++", "(+)"]);
    expect(of_type("a \\* b == 1", "parameter")).toEqual([]);
  });

  it("keeps the subscript of WF_ and SF_ a plain name", () => {
    expect(pairs("WF_vars(Next) /\\ SF_<<x>>(A)")).toEqual([
      ["keyword", "WF_"],
      ["identifier", "vars"],
      ["punctuation", "("],
      ["identifier", "Next"],
      ["punctuation", ")"],
      ["operator", "/\\"],
      ["keyword", "SF_"],
      ["punctuation", "<<"],
      ["identifier", "x"],
      ["punctuation", ">>("],
      ["identifier", "A"],
      ["punctuation", ")"],
    ]);
  });

  it("styles keywords only as whole words", () => {
    expect(of_type("INIT == IN /\\ INx /\\ TRUEx /\\ TRUE", "keyword")).toEqual(["IN"]);
    expect(of_type("INIT == IN /\\ INx /\\ TRUEx /\\ TRUE", "boolean")).toEqual(["TRUE"]);
  });

  it("styles proof step names as label", () => {
    const input = "<1>1. x < 2 /\\ y > 1\n  BY <1>1, <2>a\n<*> QED\n<+> x";
    expect(of_type(input, "label")).toEqual(["<1>1", "<1>1", "<2>a", "<*>", "<+>"]);
    expect(of_type(input, "operator")).toEqual(["<", "/\\", ">"]);
  });
});

describe("literals", () => {
  it("reads numbers in every base", () => {
    expect(of_type("0 42 3.14 \\b101 \\B1 \\o17 \\O7 \\h1F \\hff \\HAB", "number")).toEqual([
      "0",
      "42",
      "3.14",
      "\\b101",
      "\\B1",
      "\\o17",
      "\\O7",
      "\\h1F",
      "\\hff",
      "\\HAB",
    ]);
  });

  it("keeps ranges apart from the numbers around them", () => {
    expect(pairs("1..10")).toEqual([
      ["number", "1"],
      ["operator", ".."],
      ["number", "10"],
    ]);
  });

  it("reads a word that starts with digits as a name", () => {
    expect(pairs("1st == 2nd")).toEqual([
      ["function", "1st"],
      ["operator", "=="],
      ["identifier", "2nd"],
    ]);
  });

  it("styles escapes in strings", () => {
    expect(pairs('"a\\"b\\\\c\\n"')).toEqual([
      ["string", '"a'],
      ["string_escape", '\\"'],
      ["string", "b"],
      ["string_escape", "\\\\"],
      ["string", "c"],
      ["string_escape", "\\n"],
      ["string", '"'],
    ]);
  });

  it("ends an unclosed string at the line end", () => {
    for (const eol of ["\n", "\r\n", "\r"]) {
      const input = `a == "open${eol}b == 1`;
      expect(of_type(input, "string")).toEqual(['"open']);
      expect(of_type(input, "function")).toEqual(["a", "b"]);
    }
    expect(of_type('a == "ends in \\\nb == 1', "function")).toEqual(["a", "b"]);
  });
});

describe("comments", () => {
  it("nests block comments", () => {
    expect(of_type("(* a (* b *) c *) x (*) d *) y", "identifier")).toEqual(["x", "y"]);
  });

  it("ends a line comment at every kind of line end", () => {
    for (const eol of ["\n", "\r\n", "\r"]) {
      expect(of_type(`\\* note${eol}x == 1`, "function")).toEqual(["x"]);
    }
  });

  it("keeps comment openers out of strings and strings out of comments", () => {
    expect(of_type('"(* " \\* "no string', "string")).toEqual(['"(* "']);
    expect(of_type('"(* " \\* "no string', "comment")).toEqual(['\\* "no string']);
    expect(of_type('(* " *) x', "identifier")).toEqual(["x"]);
  });

  it("runs an unclosed block comment to the end", () => {
    expect(of_type("(* open\nx == 1", "function")).toEqual([]);
  });
});

describe("operators", () => {
  it("reads ascii operators whole", () => {
    const ops = [
      "/\\",
      "\\/",
      "=>",
      "<=>",
      "=",
      "#",
      "/=",
      "<",
      ">",
      "<=",
      ">=",
      "=<",
      "~",
      "->",
      "|->",
      "<-",
      ":=",
      "::=",
      ":>",
      "@@",
      "..",
      "...",
      "~>",
      "<>",
      "[]",
      "-+->",
      "++",
      "\\o",
      "\\X",
      "\\in",
      "\\notin",
      "\\cup",
      "\\subseteq",
      "\\A",
      "\\E",
      "\\AA",
      "%",
      "^",
      "^+",
      "'",
      "|-",
    ];
    for (const op of ops) {
      const input = `a ${op} b`;
      const middle = get_tokens(input).filter((t) => t.start >= 2 && t.end <= 2 + op.length);
      expect([op, middle.map((t) => t.type)]).toEqual([op, ["operator"]]);
    }
  });

  it("matches unicode forms to their ascii forms", () => {
    const ascii =
      "A == \\A x \\in S : \\E y \\notin T : x /= y /\\ x <= y \\/ ~(x >= y) => <<x, y>> \\in S \\X T";
    const unicode = "A ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T";
    const squash = (k: string[]) => k.filter((v, i) => i === 0 || v !== k[i - 1]);
    expect(squash(kinds(unicode))).toEqual(squash(kinds(ascii)));
  });

  it("styles [A]_v as one operator", () => {
    expect(pairs("[][Next]_vars")).toEqual([
      ["operator", "[][Next"],
      ["operator", "]_vars"],
    ]);
    expect(of_type("[a \\* c ]_v", "comment")).toEqual(["\\* c ]_v"]);
    expect(of_type("[f[x]]_v", "operator")).toEqual([]);
    expect(pairs('[x\' = "a"]_v')).toEqual([
      ["punctuation", "["],
      ["variable", "x'"],
      ["operator", "="],
      ["string", '"a"'],
      ["punctuation", "]"],
      ["identifier", "_v"],
    ]);
  });
});

describe("plus cal", () => {
  it("highlights an algorithm that opens on the comment's first line", () => {
    const input = "(* --algorithm A {\n  lbl: x := 1;\n  if (x > 0) skip;\n} *)\nInit == 1";
    expect(of_type(input, "keyword")).toEqual(["--algorithm", "if", "skip"]);
    expect(of_type(input, "label")).toEqual(["lbl:"]);
    expect(of_type(input, "comment")).toEqual(["(* ", "*)"]);
    expect(of_type(input, "function")).toEqual(["Init"]);
  });

  it("reads --fair algorithm and keeps --fair alone a comment", () => {
    expect(of_type("(*--fair algorithm A\nbegin skip; end algorithm *)", "keyword")).toEqual([
      "--fair",
      "algorithm",
      "begin",
      "skip",
      "end",
      "algorithm",
    ]);
    expect(of_type("(* --fairness *)", "keyword")).toEqual([]);
  });

  it("leaves an algorithm that starts on a later line a comment", () => {
    expect(of_type("(*\n--algorithm A\nbegin skip; end algorithm\n*)", "keyword")).toEqual([]);
  });

  it("ends at the comment's close even inside nested comments", () => {
    const input = "(* --algorithm A\n(* inner *) x := 1;\nend algorithm\n*)\nInit == 1";
    expect(of_type(input, "function")).toEqual(["Init"]);
  });

  it("does not take an assignment for a label", () => {
    expect(of_type("(* --algorithm A\n  x := 1;\n  y:= 2;\n*)", "label")).toEqual([]);
  });
});

describe("line endings", () => {
  const source = fs.readFileSync(path.join(test_dir, "module.tla"), "utf8");
  it("gives every character the same kind with LF, CRLF and CR", () => {
    const lf = kinds(source);
    expect(kinds(source.replace(/\n/g, "\r\n"))).toEqual(lf);
    expect(kinds(source.replace(/\n/g, "\r"))).toEqual(lf);
  });
});

describe("stack balance", () => {
  const units = [
    '"s\\"" ',
    "(* c (* d *) *) ",
    "\\* line\n",
    "f(x) ",
    "[a |-> 1, b |-> <<2>>] ",
    "[f EXCEPT ![1] = @] ",
    "[][A]_v ",
    "x' ",
    "M!Op ",
    "<1>2. ",
    "WF_v(A) ",
    "\\h1F ",
    "1..2 ",
    "a \\oplus b == 1\n",
    "Op == 1\n",
    "---- MODULE N ----\n====\n",
    "(* --algorithm P\n  l: x := 1;\n*)\n",
  ];
  for (const unit of units) {
    it(`tokenizes the tail after 300 of ${JSON.stringify(unit)}`, () => {
      const input = `---- MODULE M ----\n${unit.repeat(300)}\nTail == TRUE\n====\nafter`;
      expect(pairs(input).slice(-4)).toEqual([
        ["function", "Tail"],
        ["operator", "=="],
        ["boolean", "TRUE"],
        ["comment", "===="],
      ]);
    });
  }
});
