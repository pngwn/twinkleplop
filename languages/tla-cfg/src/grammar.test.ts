import { describe, it, expect, test } from "vitest";
import { tokenize as core_tokenize } from "@twinkleplop/core";
import { verify } from "@twinkleplop/core/compile";
import { grammar, raw_grammar, language, tokenize } from "./index.js";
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
const of_type = (input: string, type: string) =>
  get_tokens(input)
    .filter((t) => t.type === type)
    .map((t) => t.match);

describe("TLC config grammar", () => {
  test("verify", () => expect(verify(raw_grammar)).toEqual([]));

  for (const file of fs.readdirSync(test_dir).filter((f) => f.endsWith(".cfg"))) {
    it(`tokenizes ${file}`, () => {
      const input = fs.readFileSync(path.join(test_dir, file), "utf8");
      const base = file.slice(0, file.lastIndexOf("."));
      expect(get_tokens(input)).toEqual(snapshots[`../test/${base}.output.js`].test);
    });
  }

  it("renders html through language()", () => {
    expect(language()("INIT Init")).toContain('<span class="tok keyword">INIT</span>');
  });

  it("styles the name a constant line sets", () => {
    const input = "CONSTANTS\n  N = 3  M=M  Op <- Impl\n  a1=a1  a2=a2";
    expect(of_type(input, "constant")).toEqual(["N", "M", "Op", "a1", "a2"]);
    expect(of_type(input, "identifier")).toEqual(["M", "Impl", "a1", "a2"]);
  });

  it("styles a left side joined by ! as one constant, as ModelConfig reads it", () => {
    const input = "CONSTANTS a!b = 1  x ! y ! z <- Impl  c!d!e(1) = 2";
    expect(of_type(input, "constant").join("")).toBe("a!bx!y!zc!d!e");
    expect(of_type(input, "identifier")).toEqual(["Impl"]);
    expect(of_type("CONSTANTS a!b c", "constant")).toEqual([]);
  });

  // ModelConfig reads the file with SANY's tokenizer, which skips line ends
  // and comments between any two tokens
  it("styles a left side as constant past line ends and comments", () => {
    for (const eol of ["\n", "\r\n", "\r"]) {
      const input = `CONSTANTS${eol}N${eol}= 3${eol}Op (* c *)${eol}<- Impl${eol}x \\* d${eol}  = 1`;
      expect([eol, of_type(input, "constant")]).toEqual([eol, ["N", "Op", "x"]]);
      const path = `CONSTANTS a${eol}!${eol}b (* c *) ! (* d *) c${eol}= 1 F${eol}(1)${eol}(* e *) = 2`;
      expect([eol, of_type(path, "constant").join("")]).toEqual([eol, "a!b!cF"]);
      expect([eol, of_type(path, "comment")]).toEqual([
        eol,
        ["(* c ", "*)", "(* d ", "*)", "(* e ", "*)"],
      ]);
    }
    expect(of_type("INIT Init\nNEXT Next\nCONSTANTS a ! b\nc = 1", "constant")).toEqual(["c"]);
    expect(of_type("CONSTANTS a ! b\n(* c *) ! d e = 1", "identifier")).toEqual(["a", "b", "d"]);
  });

  it("styles the name of an operator given values by argument as constant", () => {
    const input = 'CONSTANTS F(1, "x") = 2  G ({1, 2}) = {3}  H(a, b) = c';
    expect(of_type(input, "constant")).toEqual(["F", "G", "H"]);
    expect(of_type(input, "identifier")).toEqual(["a", "b", "c"]);
    expect(of_type("CONSTANTS F(1) G(2) <- H", "constant")).toEqual([]);
  });

  it("styles keywords only as whole words", () => {
    expect(of_type("INIT Init INITx NEXT_ CHECK_DEADLOCK TRUE", "keyword")).toEqual([
      "INIT",
      "CHECK_DEADLOCK",
    ]);
  });

  it("styles every keyword TLC reads", () => {
    const words = [
      "CONSTANT",
      "CONSTANTS",
      "CONSTRAINT",
      "CONSTRAINTS",
      "ACTION_CONSTRAINT",
      "ACTION_CONSTRAINTS",
      "INVARIANT",
      "INVARIANTS",
      "INIT",
      "NEXT",
      "VIEW",
      "SYMMETRY",
      "SPECIFICATION",
      "PROPERTY",
      "PROPERTIES",
      "ALIAS",
      "POSTCONDITION",
      "POSTCONDITIONS",
      "_PERIODIC",
      "_RL_REWARD",
      "_POSSIBLE",
      "CHECK_DEADLOCK",
    ];
    expect(of_type(words.join("\n"), "keyword")).toEqual(words);
  });

  it("styles no escapes in strings, as TLC takes none", () => {
    expect(of_type('X = {"b\\"c", "d\\q"} Y = 1', "string_escape")).toEqual([]);
    expect(of_type('X = {"b\\"c", "d\\q"} Y = 1', "string")).toEqual(['"b\\"c"', '"d\\q"']);
  });

  it("nests block comments and ends line comments at every line end", () => {
    expect(of_type("(* a (* b *) c *) INIT", "keyword")).toEqual(["INIT"]);
    for (const eol of ["\n", "\r\n", "\r"]) {
      expect(of_type(`\\* note${eol}INIT Init`, "keyword")).toEqual(["INIT"]);
      expect(of_type(`X = "open${eol}INIT Init`, "keyword")).toEqual(["INIT"]);
    }
  });

  it("reads a word that starts with digits as a name", () => {
    expect(of_type("N = 12 + 3rd", "number")).toEqual(["12"]);
  });

  it("tokenizes the tail after 300 of every construct", () => {
    const unit = 'CONSTANT N = {"a\\"", 1} (* c (* d *) *) \\* e\nINIT Init\n';
    const input = `${unit.repeat(300)}CHECK_DEADLOCK FALSE`;
    expect(
      get_tokens(input)
        .slice(-2)
        .map((t) => [t.type, t.match]),
    ).toEqual([
      ["keyword", "CHECK_DEADLOCK"],
      ["boolean", "FALSE"],
    ]);
  });
});

describe("an open input", () => {
  const read = tokenize();
  const settled = (result: ReturnType<typeof read>, end: number) => {
    const out: string[] = [];
    for (let i = 0; i < result.tokens.length && result.tokens[i + 2] <= end; i += 3) {
      out.push(`${result.token_types[result.tokens[i]]} ${result.tokens[i + 1]}`);
    }
    return out;
  };

  for (const file of ["comments.cfg", "model.cfg"]) {
    it(`holds the tokens before stable_end at every cut of ${file}`, () => {
      const source = fs.readFileSync(path.join(test_dir, file), "utf8");
      const full = read(source);
      let furthest = 0;
      for (let cut = 1; cut < source.length; cut++) {
        const open = read(source.slice(0, cut), { open: true });
        const end = open.stable_end!;
        expect(end, `cut at ${cut}`).toBeLessThanOrEqual(cut);
        expect(settled(open, end), `cut at ${cut}`).toEqual(settled(full, end));
        furthest = Math.max(furthest, end);
      }
      expect(furthest).toBeGreaterThan(source.length / 2);
    });
  }

  it("shows the finished lines of an open model", () => {
    const html = language()("INIT Init\nNEXT Next\nCONSTANTS N = 3\n", {
      open: true,
      held_tail: "hide",
    });
    expect(html).toContain("INIT");
  });
});
