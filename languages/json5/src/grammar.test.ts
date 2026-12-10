import fs from "node:fs";
import path from "node:path";
import { tokenize as core_tokenize } from "@twinkleplop/core";
import type { TokenizeResult } from "@twinkleplop/core";
import { verify } from "@twinkleplop/core/compile";
import { describe, expect, it, test } from "vitest";
import { grammar, raw_grammar, tokenize as make_language } from "./index.js";

const language = make_language();

// a backslash, so `${BS}u0041` spells an escape in the input
const BS = "\\";

const test_dir = path.join(import.meta.dirname, "..", "test");

const input_files = fs
  .readdirSync(test_dir)
  .filter((file) => file.endsWith(".json5"))
  .map((file) => [file, fs.readFileSync(path.join(test_dir, file), "utf-8")]);

const output_modules = import.meta.glob("../test/*.js", {
  eager: true,
}) as Record<string, { test: unknown }>;

const output_files = Object.entries(output_modules)
  .filter((module) => !module[0].includes("index.js"))
  .map((module) => [path.basename(module[0]), module[1].test]);

input_files.sort((a, b) => (a[0] as string).localeCompare(b[0] as string));
output_files.sort((a, b) => (a[0] as string).localeCompare(b[0] as string));

function to_list(input: string, result: TokenizeResult) {
  const tokens = [] as Array<{ type: string; start: number; end: number; match: string }>;
  for (let i = 0; i < result.tokens.length / 3; i++) {
    const type = result.token_types[result.tokens[i * 3]];
    const start = result.tokens[i * 3 + 1];
    const end = result.tokens[i * 3 + 2];
    tokens.push({ type, start, end, match: input.substring(start, end) });
  }
  return tokens;
}

const pairs = (input: string, result: TokenizeResult = language(input)) =>
  to_list(input, result).map(({ type, match }) => [type, match]);

const bare = (input: string) => pairs(input, core_tokenize(input, grammar));

describe("JSON5 Grammar", () => {
  test("verify", () => {
    expect(verify(raw_grammar)).toEqual([]);
  });

  it("has no look-aheads, so no look-ahead can read past where a state reads", () => {
    expect(Object.values(raw_grammar.states).filter((state) => state.mode === "probe")).toEqual([]);
  });

  it("has an output for every fixture", () => {
    expect(output_files.map(([name]) => name)).toEqual(
      input_files.map(([name]) => (name as string).replace(".json5", ".output.js")),
    );
  });

  for (let i = 0; i < input_files.length; i++) {
    const test_name = (input_files[i][0] as string).replace(".json5", "");
    it(`should tokenize ${test_name}`, () => {
      expect(to_list(input_files[i][1] as string, language(input_files[i][1] as string))).toEqual(
        output_files[i][1],
      );
    });
  }
});

describe("keys", () => {
  it("tags unquoted names as property without the key pass", () => {
    expect(bare("{a: 1, $b_2: 2}")).toEqual([
      ["punctuation", "{"],
      ["property", "a"],
      ["punctuation", ":"],
      ["number", "1"],
      ["punctuation", ","],
      ["property", "$b_2"],
      ["punctuation", ":"],
      ["number", "2"],
      ["punctuation", "}"],
    ]);
  });

  it("reads Unicode letters and escapes as part of a name", () => {
    expect(pairs(`{ümlåût: 1, 名前: 2, sig${BS}u03A3ma: 3, ${BS}u0061: 4}`)).toEqual([
      ["punctuation", "{"],
      ["property", "ümlåût"],
      ["punctuation", ":"],
      ["number", "1"],
      ["punctuation", ","],
      ["property", "名前"],
      ["punctuation", ":"],
      ["number", "2"],
      ["punctuation", ","],
      ["property", `sig${BS}u03A3ma`],
      ["punctuation", ":"],
      ["number", "3"],
      ["punctuation", ","],
      ["property", `${BS}u0061`],
      ["punctuation", ":"],
      ["number", "4"],
      ["punctuation", "}"],
    ]);
  });

  it("reads a name written in astral letters", () => {
    expect(pairs("{𝑥: 1}")[1]).toEqual(["property", "𝑥"]);
  });

  it("ends a name at JSON5 whitespace outside ASCII", () => {
    for (const space of ["\u{a0}", "\u{2003}", "\u{3000}", "\u{feff}", "\u{2028}"]) {
      expect(pairs(`{a${space}: 1}`).slice(1, 3)).toEqual([
        ["property", "a"],
        ["punctuation", ":"],
      ]);
    }
  });

  it("tags literal words used as keys as property, and leaves them as values", () => {
    expect(pairs("{null: null, true: true, NaN: NaN, Infinity: -Infinity}")).toEqual([
      ["punctuation", "{"],
      ["property", "null"],
      ["punctuation", ":"],
      ["null", "null"],
      ["punctuation", ","],
      ["property", "true"],
      ["punctuation", ":"],
      ["boolean", "true"],
      ["punctuation", ","],
      ["property", "NaN"],
      ["punctuation", ":"],
      ["number", "NaN"],
      ["punctuation", ","],
      ["property", "Infinity"],
      ["punctuation", ":"],
      ["number", "-"],
      ["number", "Infinity"],
      ["punctuation", "}"],
    ]);
  });

  it("tags the whole of a name that starts with a literal word", () => {
    expect(pairs(`{trueé: 1, null${BS}u0061: 2}`)).toEqual([
      ["punctuation", "{"],
      ["property", "true"],
      ["property", "é"],
      ["punctuation", ":"],
      ["number", "1"],
      ["punctuation", ","],
      ["property", "null"],
      ["property", `${BS}u0061`],
      ["punctuation", ":"],
      ["number", "2"],
      ["punctuation", "}"],
    ]);
  });

  it("leaves a signed Infinity before a colon a number", () => {
    expect(pairs("-Infinity: 1").slice(0, 2)).toEqual([
      ["number", "-"],
      ["number", "Infinity"],
    ]);
  });

  it("tags quoted keys in both quotes, with escapes kept, across comments", () => {
    expect(pairs(`{'a${BS}'b' /* c */ : 1, "d": 2}`)).toEqual([
      ["punctuation", "{"],
      ["property", "'a"],
      ["string_escape", `${BS}'`],
      ["property", "b'"],
      ["comment", "/* c */"],
      ["punctuation", ":"],
      ["number", "1"],
      ["punctuation", ","],
      ["property", '"d"'],
      ["punctuation", ":"],
      ["number", "2"],
      ["punctuation", "}"],
    ]);
  });

  it("is gated on the property fidelity tag for quoted keys", () => {
    const low = make_language({ fidelity: "low" });
    const input = "{'a': 1, b: 2}";
    expect(pairs(input, low(input))).toEqual([
      ["punctuation", "{"],
      ["string", "'a'"],
      ["punctuation", ":"],
      ["number", "1"],
      ["punctuation", ","],
      ["property", "b"],
      ["punctuation", ":"],
      ["number", "2"],
      ["punctuation", "}"],
    ]);
  });
});

describe("numbers", () => {
  it("reads every JSON5 number form as one number", () => {
    const forms = ["0", "12", "+1", "-1", ".5", "5.", "-.5", "+5.", "1e3", "1E-3", "5.e+2"];
    const hex = ["0x0", "0XaF", "-0xff", "+0x1F"];
    for (const form of [...forms, ...hex]) {
      expect([form, pairs(`[${form}]`)]).toEqual([
        form,
        [
          ["punctuation", "["],
          ["number", form],
          ["punctuation", "]"],
        ],
      ]);
    }
  });

  it("reads Infinity and NaN with an optional sign as numbers", () => {
    expect(pairs("[Infinity, +NaN, -Infinity]").filter(([type]) => type === "number")).toEqual([
      ["number", "Infinity"],
      ["number", "+"],
      ["number", "NaN"],
      ["number", "-"],
      ["number", "Infinity"],
    ]);
  });

  it("reads a word that only starts with Infinity as a name", () => {
    expect(pairs("[Infinityx, NaNa]").filter(([type]) => type !== "punctuation")).toEqual([
      ["property", "Infinityx"],
      ["property", "NaNa"],
    ]);
  });
});

describe("strings", () => {
  it("reads every escape form as an escape", () => {
    const escapes = ["\\n", "\\'", '\\"', "\\\\", "\\0", "\\v", "\\x4F", `${BS}u00e9`, "\\q"];
    for (const escape of escapes) {
      expect([escape, pairs(`'a${escape}b'`)]).toEqual([
        escape,
        [
          ["string", "'a"],
          ["string_escape", escape],
          ["string", "b'"],
        ],
      ]);
    }
  });

  it("ends a short hex escape at the first character that is not hex", () => {
    expect(pairs(`"${BS}u12g\\x4g"`)).toEqual([
      ["string", '"'],
      ["string_escape", `${BS}u12`],
      ["string", "g"],
      ["string_escape", "\\x4"],
      ["string", 'g"'],
    ]);
  });

  it("carries a string over every line end a backslash escapes", () => {
    for (const end of ["\n", "\r\n", "\r", "\u{2028}", "\u{2029}"]) {
      expect([JSON.stringify(end), pairs(`'a\\${end}b': 1`)]).toEqual([
        JSON.stringify(end),
        [
          ["property", "'a"],
          ["string_escape", `\\${end}`],
          ["property", "b'"],
          ["punctuation", ":"],
          ["number", "1"],
        ],
      ]);
    }
  });

  it("keeps a raw line or paragraph separator inside the string", () => {
    expect(pairs("['a\u{2028}b\u{2029}c']")[1]).toEqual(["string", "'a\u{2028}b\u{2029}c'"]);
  });

  it("ends an unclosed string at the raw line break", () => {
    expect(pairs("['a\r\n, \"b\n, 1]")).toEqual([
      ["punctuation", "["],
      ["string", "'a"],
      ["punctuation", ","],
      ["string", '"b'],
      ["punctuation", ","],
      ["number", "1"],
      ["punctuation", "]"],
    ]);
  });

  it("does not close a string on the other quote", () => {
    expect(pairs(`['a"b', "c'd"]`).filter(([type]) => type === "string")).toEqual([
      ["string", `'a"b'`],
      ["string", `"c'd"`],
    ]);
  });
});

describe("comments", () => {
  it("ends a line comment at each JSON5 line end", () => {
    for (const end of ["\n", "\r\n", "\r", "\u{2028}", "\u{2029}"]) {
      expect([JSON.stringify(end), pairs(`// c${end}a: 1`)]).toEqual([
        JSON.stringify(end),
        [
          ["comment", "// c"],
          ["property", "a"],
          ["punctuation", ":"],
          ["number", "1"],
        ],
      ]);
    }
  });

  it("closes a block comment on any run of stars before the slash", () => {
    expect(pairs("/* a **/ 1 /***/ 2")).toEqual([
      ["comment", "/* a **/"],
      ["number", "1"],
      ["comment", "/***/"],
      ["number", "2"],
    ]);
  });
});

describe("stack balance", () => {
  it("tokenizes the tail after more repeats of every construct than the stack has slots", () => {
    const unit =
      `{k${BS}u0041: -1.5e+3, 'u': "${BS}u12\\x4", /* c ** */ w: .5, x: +0x1F, y: -Infinity, // x\n` +
      'b: [0, 1., 1e, -, +., 0x, "s\\\nt", \'open\n]},';
    const input = `[${unit.repeat(400)} end: true]`;
    expect(pairs(input).slice(-4)).toEqual([
      ["property", "end"],
      ["punctuation", ":"],
      ["boolean", "true"],
      ["punctuation", "]"],
    ]);
  });
});
