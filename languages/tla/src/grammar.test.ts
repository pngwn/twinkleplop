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

// the docs and the lab read input through tokenize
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

  // annotations count lines in the text tokenize hands on, so the text before the
  // header keeps its line ends
  it("keeps the line numbers of text before the header for annotations", () => {
    const input = "p1\np2\np3\n---- MODULE M ----\na == 1\nb == 2\nc == 3 \\* [!mark :5]\n====\n";
    const line_of = (text: string) => {
      let line = 0;
      const mark = {
        verbs: ["mark"],
        handle: ({ range }: { range: { start: number } }) => {
          line = text.slice(0, range.start).split("\n").length;
        },
      };
      tokenize({ annotation: { plugins: [mark] } })(text);
      return line;
    };
    expect(line_of(input)).toBe(5);
    expect(line_of(input.replaceAll("\n", "\r\n"))).toBe(5);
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

  // BEGIN_MODULE ends at MODULE, so SANY reads `MODULEFoo` as MODULE and the name Foo
  it("reads a name right after MODULE, as SANY does", () => {
    expect(pairs("---- MODULEFoo ----\nx == 1\n====")).toEqual([
      ["comment", "----"],
      ["keyword", "MODULE"],
      ["namespace", "Foo"],
      ["comment", "----"],
      ["function", "x"],
      ["operator", "=="],
      ["number", "1"],
      ["comment", "===="],
    ]);
    expect(of_type("lead x\n----MODULES ----\ny == 1\n====", "namespace")).toEqual(["S"]);
    expect(of_type("lead x\n----MODULES ----\ny == 1\n====", "identifier")).toEqual([]);
    const nested = "---- MODULE A ----\n---- MODULEB ----\n====\n====";
    expect(of_type(nested, "namespace")).toEqual(["A", "B"]);
  });

  it("reads each module of a monolith file, and the text between them stays plain", () => {
    const input =
      "---- MODULE A ----\nx == 1\n====\nIF a\n---- CONFIG A ----\nINIT Init\n====\n---- MODULE B ----\ny == 2\n====";
    expect(of_type(input, "namespace")).toEqual(["A", "B"]);
    expect(of_type(input, "keyword")).toEqual(["MODULE", "MODULE"]);
    expect(of_type(input, "function")).toEqual(["x", "y"]);
    expect(of_type(input, "identifier")).toEqual([]);
  });

  it("ends the header at its dashes, so an operator after them is code", () => {
    expect(pairs("---- MODULE A ---- -> x")).toEqual([
      ["comment", "----"],
      ["keyword", "MODULE"],
      ["namespace", "A"],
      ["comment", "----"],
      ["operator", "->"],
      ["identifier", "x"],
    ]);
    expect(of_type("lead\n---- MODULE B ------ - y", "operator")).toEqual(["-"]);
  });

  it("reads the module name and the dashes after it past comments, as SANY skips them", () => {
    const input = "---- MODULE (* c *) A \\* d\n ---- -> x == 1\n====";
    expect(of_type(input, "namespace")).toEqual(["A"]);
    expect(of_type(input, "operator")).toEqual(["->", "=="]);
    expect(of_type(input, "function")).toEqual(["x"]);
    expect(of_type(input, "identifier")).toEqual([]);
    expect(of_type("x\n---- MODULE\n(* (* c *) *)\n\\* d\nB ----\n====", "namespace")).toEqual([
      "B",
    ]);
  });

  it("reads the module name on a line after MODULE, as SANY skips line ends", () => {
    expect(of_type("---- MODULE\nFoo ----\nx == 1\n====", "namespace")).toEqual(["Foo"]);
    expect(of_type("lead\n---- MODULE\r\n\n  Bar ----\n====", "namespace")).toEqual(["Bar"]);
    expect(of_type("---- MODULE\nFoo ----\nx == 1\n====", "function")).toEqual(["x"]);
  });

  it("finds a header only where four dashes, spaces and MODULE follow each other", () => {
    expect(of_type("---- ---- MODULE A ----\nx == 1\n====", "namespace")).toEqual(["A"]);
    expect(of_type("lead ---- --- MODULE A ----\nx == 1\n====", "namespace")).toEqual([]);
    expect(of_type("lead ---- --- MODULE A ----\nx == 1\n====", "function")).toEqual(["x"]);
  });

  it("allows only spaces between the dashes and MODULE", () => {
    expect(of_type("----\tMODULE A ----\nx == 1", "namespace")).toEqual([]);
    const input = "----\tMODULE A ----\n---- MODULE B ----\nx == 1\n====";
    expect(of_type(input, "namespace")).toEqual(["B"]);
    expect(of_type(input, "keyword")).toEqual(["MODULE"]);
    expect(of_type("---- MODULE A ----\n----\tMODULE B ----\n====", "namespace")).toEqual(["A"]);
  });
});

describe("names", () => {
  it("styles definitions and applications as function", () => {
    const input = "Init == 1\nOp(a, b) == a\nf[x \\in S] == x\nUse == Op(1, 2) + f[3]\nU ≜ 1";
    expect(of_type(input, "function")).toEqual(["Init", "Op", "f", "Use", "Op", "U"]);
  });

  it("reads [] in a function definition's brackets as the box operator", () => {
    expect(of_type("f[x [] S] == 1\ng[x □ S] == 1", "function")).toEqual(["f", "g"]);
  });

  it("reads a function definition's brackets over several lines, as its parentheses", () => {
    for (const end of ["\n", "\r\n", "\r"]) {
      const input = `f[x \\in S,${end} y \\in T] == x${end}g(x,${end} y) == x`;
      expect([input, of_type(input, "function")]).toEqual([input, ["f", "g"]]);
    }
  });

  it("does not treat a bracket that holds another bracket as a definition", () => {
    expect(of_type("f[x \\in [S -> T]] == 1", "function")).toEqual([]);
  });

  it("styles instances and module references as namespace", () => {
    const input = "I == INSTANCE M WITH x <- y\nv == I!Op(1) /\\ I !Other /\\ I ! No";
    expect(of_type(input, "namespace")).toEqual(["I", "M", "I!", "I", "!", "I", "!"]);
    expect(of_type(input, "function")).toEqual(["v", "Op"]);
  });

  // `!` and a number select a subexpression (StructOp in SANY's BangExt), so
  // the name before them names an operator, not a module
  it("keeps the name before ! and a number plain", () => {
    expect(pairs("Op!1")).toEqual([
      ["identifier", "Op"],
      ["punctuation", "!"],
      ["number", "1"],
    ]);
    const input = "Op!2!1 /\\ Op !1 /\\ M!1st /\\ WF_v!1(A) /\\ WF_N!x(A)";
    expect(of_type(input, "namespace")).toEqual(["M!", "N!"]);
    expect(of_type(input, "identifier")).toEqual(["Op", "Op", "1st", "v", "A", "x", "A"]);
  });

  // SANY's IdPrefixElement is a name, its arguments, then `!`, so `I(x)!Op`
  // names an instance with arguments, and `F(x)!1` selects a subexpression
  it("styles a name with arguments before ! and a name as namespace", () => {
    const input = "v == I(x)!Op /\\ J(a, (b)) (* c *) !Op /\\ F(x)!1 /\\ G(x)!_1 /\\ f(x) !! y";
    expect(of_type(input, "namespace")).toEqual(["I", "!", "J", "!"]);
    expect(of_type(input, "function")).toEqual(["v", "F", "G", "f"]);
  });

  // SANY's NoOpExtension reads a name, its arguments, `!` and the next name as
  // tokens, so line ends and comments may come between any two of them
  it("styles the name before ! and a name, and the !, as namespace in every shape", () => {
    const shapes = [
      "M!Op",
      "M !Op",
      "M\n!Op",
      "M (* c *) !Op",
      "M \\* c\n!Op",
      "M ! Op",
      "M! Op",
      "M!\nOp",
      "M! (* c *) Op",
      "M!\n1st",
      "I(x)!Op",
      "I(x) ! Op",
      "I(x)\n!Op",
      "I(x)! (* c *) Op",
    ];
    for (const input of shapes) {
      const bang = input.indexOf("!");
      expect([input, get_tokens(input).find((t) => t.start === 0)?.type]).toEqual([
        input,
        "namespace",
      ]);
      expect([input, get_tokens(input).find((t) => t.start <= bang && bang < t.end)?.type]).toEqual(
        [input, "namespace"],
      );
    }
    for (const input of ["WF_N ! x(A)", "WF_N\n!x(A)", "WF_N! (* c *) x(A)"]) {
      expect([input, of_type(input, "namespace").join("")]).toEqual([input, "N!"]);
    }
    for (const input of [
      "(* --algorithm a {\nx := M ! Op;\n} *)",
      "(* --algorithm a {\nx := I(y)\n!Op;\n} *)",
    ]) {
      expect([input, of_type(input, "namespace").join("")]).toEqual([
        input,
        input.includes("I(") ? "I!" : "M!",
      ]);
    }
  });

  // a selector or an EXCEPT path is no name, so the ! before it stays punctuation
  it("keeps ! punctuation where no name follows it, past spaces and comments", () => {
    for (const input of [
      "Op ! 1",
      "Op! (* c *) 1",
      "M!\n_1",
      "F(x) ! 2",
      "[f EXCEPT ! [1] = 2]",
      "x ! (* c *) .a",
      "a!!b",
    ]) {
      expect([input, of_type(input, "namespace")]).toEqual([input, []]);
    }
    expect(of_type("Op ! 1 ! 2", "punctuation")).toEqual(["!", "!"]);
  });

  it("styles the module names after EXTENDS and INSTANCE as namespace", () => {
    const extend = "EXTENDS Naturals, TLC,\n  Sequences (* c *) , Bags \\* d\nVARIABLES x";
    expect(of_type(extend, "namespace")).toEqual(["Naturals", "TLC", "Sequences", "Bags"]);
    expect(of_type(extend, "identifier")).toEqual(["x"]);
    expect(of_type("LOCAL INSTANCE Naturals\nINSTANCE M WITH a <- b", "namespace")).toEqual([
      "Naturals",
      "M",
    ]);
    const parameterized = "I(x) == INSTANCE M WITH a <- x\nJ ≜ INSTANCE N";
    expect(of_type(parameterized, "namespace")).toEqual(["I", "M", "J", "N"]);
    expect(of_type(parameterized, "function")).toEqual([]);
  });

  // SANY reads `Id(params) == INSTANCE M` as the same module definition as `Id == INSTANCE M`
  it("styles the name of a parameterized instance as namespace", () => {
    const input =
      "I(x, y) ≜\n  (* c *) INSTANCE M\nJ(F(_, _), -. _) == INSTANCE N\nK(x) == x\nL(x) /\\ f(a(b(c)))";
    expect(of_type(input, "namespace")).toEqual(["I", "M", "J", "N"]);
    expect(of_type(input, "function")).toEqual(["F", "K", "L", "f", "a", "b"]);
  });

  // SANY reads nothing after the module's ====
  it("reads the parameters of a name no further than the module's footer", () => {
    for (const head of ["", "---- MODULE A ----\n"]) {
      for (const params of ["f(x\n====\n)", "f((x)\n====\n)", "f(x, (\n====\n))"]) {
        for (const tail of [" == INSTANCE M", " :: x", " ≜ INSTANCE M"]) {
          const input = head + params + tail;
          expect([input, of_type(input, "function")]).toEqual([input, ["f"]]);
        }
      }
    }
  });

  it("reads a bracket after a name no further than the module's footer", () => {
    for (const head of ["", "---- MODULE A ----\n"]) {
      const input = `${head}f[x ==== ] == 1`;
      expect([input, of_type(input, "function")]).toEqual([input, []]);
    }
  });

  it("styles the name before ≜ INSTANCE as namespace, as before == INSTANCE", () => {
    expect(of_type("M ≜ INSTANCE N", "namespace")).toEqual(["M", "N"]);
    expect(of_type("M == INSTANCE N", "namespace")).toEqual(["M", "N"]);
    expect(of_type("M ≜ N", "function")).toEqual(["M"]);
  });

  it("finds INSTANCE after line ends and comments", () => {
    const input =
      "Mapping ==\n  INSTANCE M\nA == (* c *) \\* d\n INSTANCE M\nB ≜\r\n(* e *) (* f *)\rINSTANCE M\nC ==\n  x";
    expect(of_type(input, "namespace")).toEqual(["Mapping", "M", "A", "M", "B", "M"]);
    expect(of_type(input, "function")).toEqual(["C"]);
  });

  // a look-ahead passes comments one deep (see the grammar's limitations), what
  // matters past that is that the nest stays a comment and the text after it reads
  it("looks for INSTANCE past a comment, and reads on after a nest of any depth", () => {
    const nest = (n: number) => `${"(* ".repeat(n)}x${" *)".repeat(n)}`;
    expect(of_type(`A == ${nest(1)} INSTANCE M`, "namespace")).toEqual(["A", "M"]);
    for (const depth of [2, 200]) {
      const input = `A == ${nest(depth)} INSTANCE M\nB == 1`;
      expect(of_type(input, "comment").join("")).toBe(nest(depth));
      expect(of_type(input, "namespace").at(-1)).toBe("M");
      expect(of_type(input, "function").at(-1)).toBe("B");
    }
    // past a fixed state stack the first `*)` ends the comment (see the
    // limitations), a stack that grows closes it as it opened, either way B reads
    expect(of_type(`A == ${nest(300)} INSTANCE M\nB == 1`, "function").at(-1)).toBe("B");
  });

  // SANY skips comments between any two tokens, a definition's too
  it("reads a definition past comments before ==", () => {
    const parts = (input: string) =>
      get_tokens(input)
        .filter((t) => ["parameter", "function", "namespace"].includes(t.type))
        .map((t) => [t.type, t.match]);
    expect(parts("f (* c *) == 1\ng \\* d\n  ≜ 2\nh(* e *)(x) == x")).toEqual([
      ["function", "f"],
      ["function", "g"],
      ["function", "h"],
    ]);
    expect(parts("a \\oplus (* c *) b == a\na (* d *) ⊕ b \\* e\n == a")).toEqual([
      ["parameter", "a"],
      ["function", "\\oplus"],
      ["parameter", "b"],
      ["parameter", "a"],
      ["function", "⊕"],
      ["parameter", "b"],
    ]);
    expect(parts("f[x \\in S] (* c *) == x\nx^+ (* d *) == x\n-. (* e *) a (* f *) == a")).toEqual([
      ["function", "f"],
      ["parameter", "x"],
      ["function", "^+"],
      ["function", "-."],
      ["parameter", "a"],
    ]);
    expect(parts("I(x) (* c *) == INSTANCE M\nN (* d *) !Op")).toEqual([
      ["namespace", "I"],
      ["namespace", "M"],
      ["namespace", "N"],
      ["namespace", "!"],
    ]);
    expect(parts("f (* c *) + g /\\ h \\* d\n x /\\ a \\oplus (* e *) b")).toEqual([]);
  });

  // TLA+2 labels, a `::` always follows a label (tla+.jj, COLONCOLON)
  it("styles the name before :: as label, with or without parameters", () => {
    const input = "Inv == P0:: x > 0 /\\ L(a, b) :: a\nT == <<a, L1 ∷ b>> /\\ M (* c *) :: c";
    expect(of_type(input, "label")).toEqual(["P0", "L", "L1", "M"]);
    expect(of_type(input, "function")).toEqual(["Inv", "T"]);
  });

  it("takes ::= for an operator, not a label, with or without parameters", () => {
    const input = "x ::= a /\\ f(y) ::= b /\\ g(y) (* c *) ::= c";
    expect(of_type(input, "label")).toEqual([]);
    expect(of_type(input, "function")).toEqual(["f", "g"]);
    expect(of_type(input, "operator")).toContain("::=");
  });

  it("reads an operator definition across line ends", () => {
    const parts = (input: string) =>
      get_tokens(input)
        .filter((t) => ["parameter", "function"].includes(t.type))
        .map((t) => [t.type, t.match]);
    const infix = [
      ["parameter", "a"],
      ["function", "\\oplus"],
      ["parameter", "b"],
    ];
    expect(parts("a \\oplus\n b == 1")).toEqual(infix);
    expect(parts("a\r\n\\oplus b\r== 1")).toEqual(infix);
    expect(parts("-.\n a == 1")).toEqual([
      ["function", "-."],
      ["parameter", "a"],
    ]);
    expect(parts("a ^+\n == 1")).toEqual([
      ["parameter", "a"],
      ["function", "^+"],
    ]);
    expect(parts("x == a\n+ b\nNext == 1")).toEqual([
      ["function", "x"],
      ["function", "Next"],
    ]);
  });

  it("styles primed names and @ as variable, and the ! of an EXCEPT path as punctuation", () => {
    const input = "x' = [f EXCEPT ![1] = @ + 1, !.a = @]";
    expect(of_type(input, "variable")).toEqual(["x'", "@", "@"]);
    expect(of_type(input, "punctuation")).toEqual(["[", "![", "]", ",", "!.", "]"]);
    expect(of_type("a!!b", "operator")).toEqual(["!!"]);
  });

  it("styles record fields after [ or a comma as property", () => {
    const input = "[a |-> 1, b |-> 2,\n (* c *) c ↦ 3]\n[x \\in S |-> x]";
    expect(of_type(input, "property")).toEqual(["a", "b", "c"]);
  });

  it("styles the fields of a record set as property", () => {
    expect(of_type("[a : S, b: T,\n c :{1}]", "property")).toEqual(["a", "b", "c"]);
    expect(of_type("[a :: S] /\\ [a := 1] /\\ [a :> 1]", "property")).toEqual([]);
  });

  it("keeps the names bound by a quantifier, PICK and LAMBDA plain", () => {
    const input = "\\A x, y : P /\\ \\E a, b : Q /\\ ∀ c, d : R /\\ \\AA u, v : S";
    expect(of_type(input, "property")).toEqual([]);
    expect(of_type("<1>1. PICK x, y : P\nF == LAMBDA a, b : a", "property")).toEqual([]);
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

  it("styles prefix and postfix operator definitions", () => {
    expect(pairs("-. a == 0 - a")).toEqual([
      ["function", "-."],
      ["parameter", "a"],
      ["operator", "=="],
      ["number", "0"],
      ["operator", "-"],
      ["identifier", "a"],
    ]);
    expect(of_type("a ^* == 1\nb⁺ ≜ 2\nc ^# == 3", "function")).toEqual(["^*", "⁺", "^#"]);
    expect(of_type("a ^* == 1\nb⁺ ≜ 2\nc ^# == 3", "parameter")).toEqual(["a", "b", "c"]);
  });

  it("reads an operator definition only as word, operator, word, ==", () => {
    const inputs = [
      "\\A x \\in S : LET y == x IN y",
      "IF a = b THEN LET c == 1 IN c ELSE 0",
      "x = LET y == 1 IN y",
      "ASSUME NEW x \\in S PROVE LET y == x IN y",
      "a + b c == 1",
    ];
    for (const input of inputs) expect([input, of_type(input, "parameter")]).toEqual([input, []]);
  });

  it("reads only the operators a module can define as infix definitions", () => {
    const builtin = [
      "=",
      "/=",
      "#",
      "/\\",
      "\\/",
      "=>",
      "<=>",
      "\\equiv",
      "\\in",
      "\\notin",
      "\\subseteq",
      "\\cup",
      "\\cap",
      "\\union",
      "\\intersect",
      "\\",
      "\\X",
      "\\times",
      "~>",
      "-+->",
      "\\cdot",
      ":",
      ".",
      "∈",
      "∪",
      "≠",
      "∧",
      "⇒",
      "⋅",
      "⇸",
      "↝",
      "∉",
      "⊆",
      "×",
      "≡",
      "⇔",
    ];
    for (const op of builtin) {
      expect([op, of_type(`a ${op} b == 1`, "parameter")]).toEqual([op, []]);
    }
    const definable = [
      "+",
      "-",
      "*",
      "/",
      "^",
      "<",
      ">",
      "<=",
      "=<",
      ">=",
      "..",
      "...",
      "|",
      "||",
      "&",
      "&&",
      "$",
      "$$",
      "??",
      "%",
      "%%",
      "##",
      "++",
      "--",
      "**",
      "//",
      "^^",
      "@@",
      "!!",
      "|-",
      "|=",
      "-|",
      "=|",
      "<:",
      ":>",
      ":=",
      "::=",
      "(+)",
      "(-)",
      "(.)",
      "(/)",
      "(\\X)",
      "\\oplus",
      "\\o",
      "\\circ",
      "\\leq",
      "\\geq",
      "\\prec",
      "\\sqsubseteq",
      "\\supseteq",
      "\\subset",
      "\\wr",
      "\\star",
      "\\div",
      "⊕",
      "∘",
      "≤",
      "≥",
      "≺",
      "⊑",
      "⊇",
      "⊂",
      "≀",
      "⋆",
      "÷",
      "‥",
      "…",
      "‼",
      "⁇",
      "‖",
      "⊢",
      "⊨",
      "⊣",
      "⫤",
      "≔",
      "⩴",
      "⪯",
      "⪰",
    ];
    for (const op of definable) {
      expect([op, pairs(`a ${op} b == 1`).slice(0, 3)]).toEqual([
        op,
        [
          ["parameter", "a"],
          ["function", op],
          ["parameter", "b"],
        ],
      ]);
    }
    expect(of_type("a \\ox b == 1\na \\inx b == 1", "parameter")).toEqual([]);
  });

  it("styles a unicode infix definition as its ascii form", () => {
    expect(pairs("a ⊕ b ≜ 1")).toEqual([
      ["parameter", "a"],
      ["function", "⊕"],
      ["parameter", "b"],
      ["operator", "≜"],
      ["number", "1"],
    ]);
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

  // SANY's FairnessExpr reads `M!v(A)` as the subscript `M!v`, an instance's
  // name, and the action `A`, so `v` is a plain name as in `WF_v(A)`
  it("keeps the name after an instance prefix in the subscript of WF_ a plain name", () => {
    const shapes = [
      "WF_M!v(A)",
      "SF_M!N!v(A)",
      "WF_M ! v(A)",
      "WF_M\n!\nv(A)",
      "WF_M (* c *) ! (* d *) v (A)",
      "WF_M \\* c\n! v(A)",
      "(* --algorithm a {\nx := WF_M ! v(A);\n} *)",
    ];
    for (const input of shapes) {
      expect([input, of_type(input, "function")]).toEqual([input, []]);
      expect([input, of_type(input, "identifier").slice(-2)]).toEqual([input, ["v", "A"]]);
    }
    expect(of_type("SF_M!N!v(A)", "namespace").join("")).toBe("M!N!");
  });

  it("styles BOOLEAN and STRING as built-in constants", () => {
    expect(of_type("S == BOOLEAN \\X STRING \\X BOOLEANS", "constant")).toEqual([
      "BOOLEAN",
      "STRING",
    ]);
  });

  it("styles every reserved word SANY reads as keyword", () => {
    const words = [
      "ACTION",
      "ACTIONS",
      "TEMPORAL",
      "TEMPORALS",
      "MODULE",
      "LOCAL",
      "ONLY",
      "LAMBDA",
    ];
    expect(of_type(words.join(" "), "keyword")).toEqual(words);
  });

  it("styles keywords only as whole words", () => {
    expect(of_type("INIT == IN /\\ INx /\\ TRUEx /\\ TRUE", "keyword")).toEqual(["IN"]);
    expect(of_type("INIT == IN /\\ INx /\\ TRUEx /\\ TRUE", "boolean")).toEqual(["TRUE"]);
  });

  it("styles proof step names as label", () => {
    const input = "<1>1. x < 2 /\\ y > 1\n  BY <1>1, <2>a\n<*> QED\n<+> x";
    expect(of_type(input, "label")).toEqual(["<1>1.", "<1>1", "<2>a", "<*>", "<+>"]);
    expect(of_type(input, "operator")).toEqual(["<", "/\\", ">"]);
  });

  it("keeps the dots after a proof step in its name, as SANY does", () => {
    const input = "<1>1. QED <1>. QED <2>3.. x <*>. x <+>a. x <1>*. x <1>-. x <3>a_b. x";
    expect(of_type(input, "label")).toEqual([
      "<1>1.",
      "<1>.",
      "<2>3..",
      "<*>.",
      "<+>a.",
      "<1>*.",
      "<1>-.",
      "<3>a_b.",
    ]);
    expect(of_type("<*>a_b. x <+>c_d x", "label")).toEqual(["<*>a_b.", "<+>c"]);
    expect(of_type("<*>a_b. x <+>c_d x", "identifier")).toEqual(["x", "_d", "x"]);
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

  it("reads no name without a letter after PICK, a quantifier, EXTENDS or INSTANCE", () => {
    const bound = "x == PICK 12, a1, _b, 1_c : 1..2\ny == \\A 1..2 : TRUE";
    expect(of_type(bound, "identifier")).toEqual(["a1", "_b", "1_c"]);
    expect(of_type(bound, "number")).toEqual(["12", "1", "2", "1", "2"]);
    const mods = "EXTENDS 1_a, _1\nINSTANCE 12\nINSTANCE _1a WITH";
    expect(of_type(mods, "namespace")).toEqual(["1_a", "_1a"]);
    expect(of_type(mods, "number")).toEqual(["1", "12"]);
  });

  it("reads a name only where a letter is, as SANY's identifiers need one", () => {
    expect(pairs("1_2")).toEqual([
      ["number", "1"],
      ["punctuation", "_"],
      ["number", "2"],
    ]);
    expect(pairs("x == _2")).toEqual([
      ["function", "x"],
      ["operator", "=="],
      ["punctuation", "_"],
      ["number", "2"],
    ]);
    expect(of_type("1_a 12_3b _a __b a_", "identifier")).toEqual([
      "1_a",
      "12_3b",
      "_a",
      "__b",
      "a_",
    ]);
    expect(of_type("1_2 _3 __", "identifier")).toEqual([]);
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

  it("styles only the escapes SANY reads", () => {
    const input = '"\\nA\\tB\\rC\\fD\\\\E\\"F \\q\\a\\b\\0\\\'"';
    expect(of_type(input, "string_escape")).toEqual(["\\n", "\\t", "\\r", "\\f", "\\\\", '\\"']);
    expect(of_type('"\\q" x', "string")).toEqual(['"\\q"']);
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

  it("reads ]_ and >>_ as operators, and the action and subscript as code", () => {
    expect(pairs("[][Next]_vars")).toEqual([
      ["operator", "[]"],
      ["punctuation", "["],
      ["identifier", "Next"],
      ["operator", "]_"],
      ["identifier", "vars"],
    ]);
    expect(pairs("[][Next]_<<x, y>>")).toEqual([
      ["operator", "[]"],
      ["punctuation", "["],
      ["identifier", "Next"],
      ["operator", "]_"],
      ["punctuation", "<<"],
      ["identifier", "x"],
      ["punctuation", ","],
      ["identifier", "y"],
      ["punctuation", ">>"],
    ]);
    expect(pairs("<><<A>>_v")).toEqual([
      ["operator", "<>"],
      ["punctuation", "<<"],
      ["identifier", "A"],
      ["operator", ">>_"],
      ["identifier", "v"],
    ]);
    expect(kinds("◇⟨A⟩_v")).toEqual([
      "operator",
      "punctuation",
      "identifier",
      "operator",
      "operator",
      "identifier",
    ]);
    expect(of_type("[a \\* c ]_v", "comment")).toEqual(["\\* c ]_v"]);
    expect(pairs('[x\' = "a"]_v').slice(-2)).toEqual([
      ["operator", "]_"],
      ["identifier", "v"],
    ]);
  });
});

describe("plus cal", () => {
  it("highlights an algorithm that opens on the comment's first line", () => {
    const input = "(* --algorithm A {\n  lbl: x := 1;\n  if (x > 0) skip;\n} *)\nInit == 1";
    expect(of_type(input, "keyword")).toEqual(["--algorithm", "if", "skip"]);
    expect(of_type(input, "label")).toEqual(["lbl:"]);
    expect(of_type(input, "comment")).toEqual(["(* ", " ", "*)"]);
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

  it("finds an algorithm anywhere in a comment, as the translator does", () => {
    const c = "(*****\n--algorithm A {\n l: x := 1;\n} *)\nInit == 1";
    expect(of_type(c, "keyword")).toEqual(["--algorithm"]);
    expect(of_type(c, "label")).toEqual(["l:"]);
    expect(of_type(c, "function")).toEqual(["Init"]);
    const p =
      "(* The algorithm.\n   --fair\n   algorithm B\n variables x = 0;\n begin a: skip;\n end algorithm *)";
    expect(of_type(p, "keyword")).toEqual([
      "--fair",
      "algorithm",
      "variables",
      "begin",
      "skip",
      "end",
      "algorithm",
    ]);
    expect(of_type(p, "label")).toEqual(["a:"]);
    expect(of_type("(* x (* y --algorithm C\nbegin l: skip; *) z *) w", "label")).toEqual(["l:"]);
    expect(of_type("(* x (* y --algorithm C\nbegin l: skip; *) z *) w", "identifier")).toEqual([
      "C",
      "w",
    ]);
    expect(of_type("(* --fairly algorithm *)", "keyword")).toEqual([]);
  });

  it("ends at the comment's close even inside nested comments", () => {
    const input = "(* --algorithm A\n(* inner *) x := 1;\nend algorithm\n*)\nInit == 1";
    expect(of_type(input, "function")).toEqual(["Init"]);
  });

  it("ends a P-syntax algorithm at end algorithm, the rest is comment", () => {
    const input = "(* --algorithm A\nbegin l: skip;\nend algorithm;\n****** x + y *)\nInit == 1";
    expect(of_type(input, "operator")).toEqual(["=="]);
    expect(of_type(input, "identifier")).toEqual(["A"]);
    expect(of_type(input, "function")).toEqual(["Init"]);
  });

  it("ends a C-syntax algorithm at its closing brace, the rest is comment", () => {
    const input = "(* --algorithm A {\n { l: x := {1}; }\n}\n*****)\nInit == 1";
    expect(of_type(input, "operator")).toEqual([":=", "=="]);
    expect(of_type(input, "label")).toEqual(["l:"]);
    expect(of_type(input, "function")).toEqual(["Init"]);
  });

  it("closes the comment inside braces the algorithm left open", () => {
    expect(of_type("(* --algorithm A {\n { l: x := {1, *)\nInit == 1", "function")).toEqual([
      "Init",
    ]);
  });

  it("closes the comment at *) inside a string or a line comment", () => {
    const p = '(* --algorithm A begin l: print "*)"; end algorithm *)\nx == 1';
    expect(of_type(p, "function")).toEqual(["x"]);
    expect(of_type(p, "keyword")).toEqual(["--algorithm", "begin", "print"]);
    const c = "(* --algorithm A {\n { l: skip; \\* note *)\nInit == 1";
    expect(of_type(c, "function")).toEqual(["Init"]);
    expect(of_type(c, "comment")).toEqual(["(* ", "\\* note ", "*)"]);
  });

  it("closes the comment at *) and \\*) where a bound name, a field or a module name can start", () => {
    // in an open algorithm `====` reads as two `==`, after its comment as the footer
    const places = [
      "x := [ ",
      "x := [a |-> 1, ",
      "x := y, ",
      "<<1, ",
      "f[ ",
      "x := \\E ",
      "x := \\E y ",
      "x := \\A y, ",
      "x := PICK ",
      "x := LAMBDA y ",
      "EXTENDS ",
      "EXTENDS A ",
      "EXTENDS A, ",
      "INSTANCE ",
    ];
    for (const head of ["(* --algorithm A {\n", "(* --algorithm A\nbegin "]) {
      for (const place of places) {
        for (const close of ["*)", "\\*)"]) {
          const input = `${head}${place}${close}\n====`;
          expect([input, of_type(input, "comment").at(-1)]).toEqual([input, "===="]);
        }
      }
    }
  });

  it("closes the comment at the *) after ^ and after what would be a proof step, as PlusCal has no step names", () => {
    for (const head of ["(* --algorithm A {\n", "(* --algorithm A\nbegin "]) {
      for (const place of [
        "x := 1^",
        "x := R ^",
        "x := <1>",
        "x := <1>2",
        "x := <*>",
        "x := <+>",
      ]) {
        const input = `${head}${place}*)\n====`;
        expect([input, of_type(input, "comment").slice(-2)]).toEqual([input, ["*)", "===="]]);
      }
    }
    expect(of_type("(* --algorithm A { x := R^* + <1>2 } *)", "operator")).toEqual([
      ":=",
      "^*",
      "+",
      "<",
      ">",
    ]);
  });

  it("closes the comment at *) in every state an algorithm reaches that reads a *", () => {
    // a state that only follows a look-ahead reads text that look-ahead read,
    // and every look-ahead in an algorithm stops at the comment's close
    const after_look_ahead = new Set(["pluscal_infix_definition", "pluscal_postfix_definition"]);
    const states = raw_grammar.states;
    const reached = new Set<string>();
    const queue = ["pluscal_head", "pluscal_fair"];
    while (queue.length) {
      const name = queue.pop()!;
      // past the algorithm, the comment reads as any other
      if (reached.has(name) || name === "block_comment") continue;
      reached.add(name);
      const state = states[name];
      if (state.fallback) queue.push(state.fallback);
      for (const rule of state.rules) if (rule.state) queue.push(rule.state);
    }
    const patterns = (rule: { match?: unknown }) =>
      typeof rule.match === "string" ? [rule.match] : Array.isArray(rule.match) ? rule.match : [];
    const misses = [];
    for (const name of reached) {
      const state = states[name];
      if (state.mode === "probe" || after_look_ahead.has(name)) continue;
      const all = new Set(state.rules.flatMap(patterns));
      for (const rule of state.rules) {
        // a pop, or a move to a look-ahead, reads on from where the rule matched
        const target = rule.state ? states[rule.state] : undefined;
        const stays = !rule.token && (target ? target.mode === "probe" : rule.exit);
        for (const pattern of patterns(rule)) {
          if (pattern === "*)" || pattern === "\\*)") continue;
          if (pattern.includes("*)")) {
            if (!stays) misses.push([name, pattern]);
            // `(*)` opens a comment, as SANY reads it
          } else if (pattern.endsWith("*") && pattern !== "(*" && !all.has(`${pattern})`)) {
            misses.push([name, pattern]);
          }
        }
        // a rule that reads any character needs the close before it
        if (
          !rule.match &&
          !rule.range &&
          rule.token &&
          !rule.state &&
          !rule.exit &&
          !all.has("*)")
        ) {
          misses.push([name, "any"]);
        }
      }
    }
    expect(reached.size).toBeGreaterThan(100);
    expect(misses).toEqual([]);
  });

  it("nests a comment opened inside a string or a line comment", () => {
    const s = '(* --algorithm A {\n { l: print "(* "; skip; *) more\n} } *)\nInit == 1';
    expect(of_type(s, "function")).toEqual(["Init"]);
    expect(of_type(s, "identifier")).toEqual(["A"]);
    const c = "(* --algorithm A {\n { l: skip; \\* (* note\n x := 1 *)\n} } *)\nInit == 1";
    expect(of_type(c, "function")).toEqual(["Init"]);
    expect(of_type(c, "operator")).toEqual(["=="]);
  });

  it("ends every look-ahead at the comment's close, also inside a line comment", () => {
    // [body, the word a look-ahead decides, its kind]
    const cases: [string, string, string][] = [
      ["x \\* *)\n== 1", "x", "identifier"],
      ["x \\*)\n== 1", "x", "identifier"],
      ["x (* c *) \\* *)\n== 1", "x", "identifier"],
      ["M == \\* *)\nINSTANCE N", "M", "function"],
      ["f( *)\n) == INSTANCE M", "f", "function"],
      ["f((x) *)\n) == INSTANCE M", "f", "function"],
      ["f(a) \\* *)\n:: x", "f", "function"],
      ["f[x *) ] == 1", "f", "identifier"],
      ["f[x] \\* *)\n== 1", "f", "identifier"],
      ["x^+ \\* *)\n== 1", "x", "identifier"],
      ["a + \\* *)\nb == 1", "a", "identifier"],
      ["a + b \\* *)\n== 1", "a", "identifier"],
      ["-. \\* *)\na == 1", "-.", "operator"],
      ["-. a \\* *)\n== 1", "-.", "operator"],
      ["[ x \\* *)\n|-> 1", "x", "identifier"],
      ["l: x \\* *)\n== 1", "x", "identifier"],
      ["_x \\* *)\n== 1", "_x", "identifier"],
      ["1x \\* *)\n== 1", "1x", "identifier"],
      ["[ _x \\* *)\n|-> 1", "_x", "identifier"],
    ];
    for (const head of ["(* --algorithm A { ", "(* --algorithm A\nbegin "]) {
      for (const [body, word, kind] of cases) {
        const input = head + body;
        const token = get_tokens(input).find((t) => t.start >= head.length && t.match === word);
        expect([input, token?.type]).toEqual([input, kind]);
      }
    }
  });

  it("finds a label after a closing brace on the same line", () => {
    const input = "(* --algorithm A { { while (x) { a: skip } b: skip } } *)";
    expect(of_type(input, "label")).toEqual(["a:", "b:"]);
  });

  it("keeps self a plain name, as PlusCal does not reserve it", () => {
    const input = "(* --algorithm A { { l: x[self] := self; } } *)";
    expect(of_type(input, "keyword")).toEqual(["--algorithm"]);
    expect(of_type(input, "identifier")).toEqual(["A", "x", "self", "self"]);
  });

  it("does not take an assignment for a label", () => {
    expect(of_type("(* --algorithm A\n  x := 1;\n  y:= 2;\n*)", "label")).toEqual([]);
  });

  it("finds labels wherever a statement starts", () => {
    const c = "(* --algorithm A {\n trc : while (TRUE) { l1: x := 1; l2 :y := 2 }\n} *)";
    expect(of_type(c, "label")).toEqual(["trc :", "l1:", "l2 :"]);
    const p =
      "(* --algorithm B\nbegin a: skip;\n  if x then b: skip; else c:+ skip; end if;\n  either d: skip or e:- skip end either;\nend algorithm *)";
    expect(of_type(p, "label")).toEqual(["a:", "b:", "c:+", "d:", "e:-"]);
  });

  it("does not take a bound or a field for a label", () => {
    const c =
      "(* --algorithm A {\n x := { y : y \\in S }; z := [a : S];\n w := { <<u, v>> : <<u, v>> ∈ T };\n q :: r;\n} *)";
    expect(of_type(c, "label")).toEqual(["q"]);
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
    "M ! (* c *) Op I(x)\n!Op ",
    "<1>2. ",
    "WF_v(A) ",
    "\\h1F ",
    "1..2 ",
    "a \\oplus b == 1\n",
    "Op == 1\n",
    "---- MODULE N ----\n====\n",
    "(* --algorithm P\n  l: x := 1;\n*)\n",
    "(*\n--algorithm P {\n  l: x := 1; { m : skip }\n} *)\n",
    "-. a == a\n",
    "a ⊕ b ≜ 1\n",
    "[a : S, b : T] ",
    "\\A x, y : x ",
    "<><<A>>_v ",
    "M ≜ INSTANCE N\n",
    "<1>1.. <*>a_b. ",
    '(* --algorithm A { l: print "*)"\n',
    "(* --algorithm A { { a: skip } b: skip } *)\n",
    '"\\q\\n" ',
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

describe("an open input", () => {
  // the tokens that end at or before `end`
  const settled = (input: string, end: number) => {
    const result = read(input);
    const out: string[] = [];
    for (let i = 0; i < result.tokens.length && result.tokens[i + 2] <= end; i += 3) {
      out.push(`${result.token_types[result.tokens[i]]} ${result.tokens[i + 1]}`);
    }
    return out;
  };
  const holds = (source: string, from = 0) => {
    for (let cut = from + 1; cut < source.length; cut++) {
      const open = read(source.slice(0, cut), { open: true });
      const end = open.stable_end!;
      expect(end, `cut at ${cut}`).toBeLessThanOrEqual(cut);
      const tokens: string[] = [];
      for (let i = 0; i < open.tokens.length && open.tokens[i + 2] <= end; i += 3) {
        tokens.push(`${open.token_types[open.tokens[i]]} ${open.tokens[i + 1]}`);
      }
      expect(tokens, `cut at ${cut}`).toEqual(settled(source, end));
    }
  };

  it("shows the finished lines of a fragment with no module header", () => {
    // a definition can go on over the next line, so the last one waits
    const input = "Init == x = 0\nNext == x' = x + 1\n";
    expect(read(input, { open: true }).stable_end).toBe(input.indexOf("Next"));
    const html = language()(input, { open: true, held_tail: "hide" });
    expect(html).toContain("Init");
  });

  it("holds the tokens before stable_end at every cut of a fragment", () => {
    holds(fs.readFileSync(path.join(test_dir, "fragment.tla"), "utf8"));
  });

  it("holds the tokens before stable_end at every cut of a module", () => {
    holds(fs.readFileSync(path.join(test_dir, "literals.tla"), "utf8"));
    holds(fs.readFileSync(path.join(test_dir, "pluscal.tla"), "utf8"));
  });

  it("holds the tokens before stable_end at every cut once the header has come", () => {
    const source = fs.readFileSync(path.join(test_dir, "module.tla"), "utf8");
    holds(source, source.indexOf("MODULE") + "MODULE".length);
  });

  // SANY skips the text before a module header, so the header is the one
  // continuation that changes the tokens before stable_end
  it("reads the text before a header that comes later as plain", () => {
    const fragment = "Init == x = 0\nNext == x' = x + 1\n";
    const end = read(fragment, { open: true }).stable_end!;
    expect(end).toBeGreaterThan(0);
    expect(settled(fragment, end)).not.toEqual([]);
    expect(settled(fragment + "---- MODULE M ----\n", end)).toEqual([]);
  });
});
