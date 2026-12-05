import { describe, expect, it } from "vitest";
import { tokenize as core_tokenize } from "@twinkleplop/core";
import { grammar, language } from "./index.js";

// seeded, so a failure names the input that made it
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PIECES = [
  "x",
  "Init",
  "f",
  "_a1",
  "1st",
  "42",
  "3.14",
  "\\b10",
  "\\o7",
  "\\hF",
  "TRUE",
  "IF",
  "THEN",
  "LET",
  "IN",
  "EXCEPT",
  "WF_",
  "SF_",
  "INSTANCE",
  "self",
  " ",
  " ",
  "\t",
  "\n",
  "\n",
  "\r\n",
  "\r",
  "==",
  "=",
  "≜",
  "/\\",
  "\\/",
  "\\in",
  "\\X",
  "\\o",
  "\\",
  "~>",
  "[]",
  "<>",
  "<<",
  ">>",
  "|->",
  "↦",
  "->",
  ":",
  ",",
  ".",
  "..",
  "'",
  "!",
  "@",
  "@@",
  ":>",
  "(",
  ")",
  "[",
  "]",
  "]_",
  "{",
  "}",
  "<",
  ">",
  "<1>",
  "*",
  "+",
  "-",
  "^+",
  "(+)",
  '"',
  '\\"',
  "\\\\",
  "\\*",
  "(*",
  "*)",
  "∧",
  "∀",
  "⟨",
  "⟩",
  "é",
  "😀",
  "---- MODULE M ----",
  "====",
  "--algorithm",
  "--fair algorithm",
  "lbl:",
];

function generate(rand: () => number, size: number) {
  let out = "";
  for (let i = 0; i < size; i++) out += PIECES[Math.floor(rand() * PIECES.length)];
  return out;
}

const decode = (html: string) =>
  html
    .replace(/<[^>]*>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");

// comments and strings as TLA+ reads them in a module body: block comments
// nest, `\*` and strings end at the line end
function reference_extents(input: string) {
  const out = new Array<string>(input.length).fill("code");
  let i = 0;
  const at_eol = (k: number) => input[k] === "\n" || input[k] === "\r";
  while (i < input.length) {
    if (input.startsWith("/\\", i) || input.startsWith("\\/", i)) {
      i += 2;
    } else if (input.startsWith("\\*", i)) {
      while (i < input.length && !at_eol(i)) out[i++] = "comment";
    } else if (input.startsWith("(*", i)) {
      let depth = 0;
      while (i < input.length) {
        if (input.startsWith("(*", i)) {
          depth++;
          out[i++] = "comment";
          out[i++] = "comment";
        } else if (input.startsWith("*)", i)) {
          depth--;
          out[i++] = "comment";
          out[i++] = "comment";
          if (depth === 0) break;
        } else out[i++] = "comment";
      }
    } else if (input[i] === '"') {
      out[i++] = "string";
      while (i < input.length && !at_eol(i)) {
        if (input[i] === "\\" && i + 1 < input.length && !at_eol(i + 1)) {
          out[i++] = "string";
          out[i++] = "string";
        } else if (input[i] === '"') {
          out[i++] = "string";
          break;
        } else out[i++] = "string";
      }
    } else i++;
  }
  return out;
}

function extents(input: string) {
  const out = new Array<string>(input.length).fill("code");
  const result = core_tokenize(input, grammar);
  for (let t = 0; t < result.tokens.length; t += 3) {
    const type = result.token_types[result.tokens[t]];
    const kind = type === "comment" ? "comment" : type.startsWith("string") ? "string" : "code";
    for (let k = result.tokens[t + 1]; k < result.tokens[t + 2]; k++) out[k] = kind;
  }
  return out;
}

const steps = (input: string) => {
  let count = 0;
  const introspector = new Proxy(
    {},
    { get: (_, key) => (key === "before_char" ? () => count++ : () => {}) },
  );
  core_tokenize(input, grammar, introspector as never);
  return count;
};

describe("fuzz", () => {
  const render = language();

  it("never throws, and keeps tokens in order and the text unchanged", () => {
    for (let seed = 1; seed <= 400; seed++) {
      const input = generate(random(seed), 1 + (seed % 120));
      const result = core_tokenize(input, grammar);
      let end = 0;
      for (let t = 0; t < result.tokens.length; t += 3) {
        const start = result.tokens[t + 1];
        const stop = result.tokens[t + 2];
        if (start < end || stop <= start || stop > input.length) {
          throw new Error(
            `seed ${seed}: token ${t / 3} [${start}, ${stop}) in ${JSON.stringify(input)}`,
          );
        }
        end = stop;
      }
      expect([seed, decode(render(input))]).toEqual([seed, input]);
    }
  });

  it("ends comments and strings where TLA+ ends them", () => {
    let checked = 0;
    for (let seed = 1; checked < 400; seed++) {
      const input = generate(random(seed), 1 + (seed % 80));
      if (/-{4}|={4}|MODULE|--algorithm|--fair/.test(input)) continue;
      checked++;
      const want = reference_extents(input);
      const got = extents(input);
      for (let k = 0; k < input.length; k++) {
        if (/\s/.test(input[k])) continue;
        if (got[k] !== want[k]) {
          throw new Error(
            `seed ${seed}: offset ${k} is ${got[k]}, TLA+ reads ${want[k]} in ${JSON.stringify(input)}`,
          );
        }
      }
    }
  });

  it("never lets an unclosed string or line comment color the next line", () => {
    for (let seed = 1; seed <= 200; seed++) {
      const rand = random(seed);
      let prefix = generate(rand, 1 + (seed % 30));
      while (/\(\*|-{4}|={4}|MODULE|--/.test(prefix)) {
        prefix = prefix.replace(/\(\*|-{4}|={4}|MODULE|--/g, "");
      }
      const eol = ["\n", "\r\n", "\r"][seed % 3];
      for (const opener of ['"open', "\\* open"]) {
        const input = `${prefix}${eol}a == ${opener}${eol}Next == TRUE`;
        const tail = core_tokenize(input, grammar);
        const n = tail.tokens.length;
        const last = [n - 9, n - 6, n - 3].map((t) => tail.token_types[tail.tokens[t]]);
        expect([seed, opener, last]).toEqual([seed, opener, ["function", "operator", "boolean"]]);
      }
    }
  });
});

// each pair is one SANY token in its ascii and unicode spelling
const SYNONYMS: [string, string][] = [
  ["/\\", "∧"],
  ["\\/", "∨"],
  ["~", "¬"],
  ["\\lnot", "¬"],
  ["=>", "⇒"],
  ["<=>", "⇔"],
  ["\\equiv", "≡"],
  ["#", "≠"],
  ["/=", "≠"],
  ["\\in", "∈"],
  ["\\notin", "∉"],
  ["\\subseteq", "⊆"],
  ["\\cup", "∪"],
  ["\\cap", "∩"],
  ["\\X", "×"],
  ["\\A", "∀"],
  ["\\E", "∃"],
  ["==", "≜"],
  ["[]", "□"],
  ["<>", "◇"],
  ["~>", "↝"],
  ["-+->", "⇸"],
  ["->", "→"],
  ["<-", "←"],
  ["|->", "↦"],
  ["<<", "⟨"],
  [">>", "⟩"],
  [">>_", "⟩_"],
  ["::", "∷"],
  ["<=", "≤"],
  ["=<", "≤"],
  ["\\leq", "≤"],
  [">=", "≥"],
  ["\\oplus", "⊕"],
  ["(+)", "⊕"],
  ["(-)", "⊖"],
  ["(\\X)", "⊗"],
  ["\\o", "∘"],
  ["\\cdot", "⋅"],
  ["\\div", "÷"],
  ["\\sqsubseteq", "⊑"],
  ["\\prec", "≺"],
  ["\\preceq", "⪯"],
  ["..", "‥"],
  ["...", "…"],
  [":=", "≔"],
  ["::=", "⩴"],
  ["!!", "‼"],
  ["??", "⁇"],
  ["||", "‖"],
  ["|-", "⊢"],
  ["|=", "⊨"],
  ["-|", "⊣"],
  ["=|", "⫤"],
  ["^+", "⁺"],
];
const NEUTRAL = [
  "a",
  "b",
  "Op",
  " ",
  " ",
  "\n",
  "1",
  "(",
  ")",
  "[",
  "]",
  ",",
  ":",
  "'",
  "@",
  "x'",
  "f",
  "S",
  "TRUE",
];

// one kind per piece, from the kinds of its characters
function piece_kinds(pieces: string[]) {
  const input = pieces.join("");
  const kinds = new Array<string>(input.length).fill("plain");
  const result = core_tokenize(input, grammar);
  for (let t = 0; t < result.tokens.length; t += 3) {
    for (let k = result.tokens[t + 1]; k < result.tokens[t + 2]; k++) {
      kinds[k] = result.token_types[result.tokens[t]];
    }
  }
  let at = 0;
  return pieces.map((p) => {
    const set = [...new Set(kinds.slice(at, (at += p.length)).filter((_, i) => p[i].trim()))];
    return set.join("+");
  });
}

describe("unicode", () => {
  it("styles every unicode token as its ascii spelling, in any context", () => {
    for (let seed = 1; seed <= 400; seed++) {
      const rand = random(seed);
      const ascii: string[] = [];
      const unicode: string[] = [];
      for (let i = 0; i < 2 + (seed % 24); i++) {
        if (rand() < 0.4) {
          const [a, u] = SYNONYMS[Math.floor(rand() * SYNONYMS.length)];
          ascii.push(a);
          unicode.push(u);
        } else {
          const n = NEUTRAL[Math.floor(rand() * NEUTRAL.length)];
          ascii.push(n);
          unicode.push(n);
        }
        // a space keeps two pieces from reading as one longer token
        ascii.push(" ");
        unicode.push(" ");
      }
      expect([seed, ascii.join(""), piece_kinds(unicode)]).toEqual([
        seed,
        ascii.join(""),
        piece_kinds(ascii),
      ]);
    }
  });
});

describe("plus cal", () => {
  const PROSE = ["The", "algorithm", "below", "x", "=", "1", ".", "{", "}", "a:", "-", "(", ")"];
  const P =
    "--algorithm P\nvariables x = 0;\nbegin\n  l1: x := 1;\n  if x then l2: skip; end if;\nend algorithm";
  const C = "--fair algorithm C {\n  variables x = 0;\n  { l1: x := 1; l2 : while (TRUE) skip }\n}";

  it("finds an algorithm anywhere in a comment, in both syntaxes", () => {
    for (let seed = 1; seed <= 200; seed++) {
      const rand = random(seed);
      // text after the algorithm reads as PlusCal up to the comment's close
      const prose = (words = PROSE) => {
        let out = "";
        for (let i = Math.floor(rand() * 12); i > 0; i--) {
          out += words[Math.floor(rand() * words.length)];
          out += ["", " ", "\n", "\r\n", "\t"][Math.floor(rand() * 5)];
        }
        return out;
      };
      const algorithm = seed % 2 ? P : C;
      const input = `(*${prose()} ${algorithm} ${prose(PROSE.filter((w) => w !== "a:"))} *)\nInit == TRUE`;
      const labels = [];
      const result = core_tokenize(input, grammar);
      for (let t = 0; t < result.tokens.length; t += 3) {
        const text = input.slice(result.tokens[t + 1], result.tokens[t + 2]);
        if (result.token_types[result.tokens[t]] === "label") labels.push(text.replace(/\s/g, ""));
      }
      expect([seed, input, labels]).toEqual([seed, input, ["l1:", "l2:"]]);
      const n = result.tokens.length;
      expect([seed, result.token_types[result.tokens[n - 9]]]).toEqual([seed, "function"]);
    }
  });
});

describe("linear time", () => {
  const units = {
    module: '---- MODULE M ----\nInit == x = <<1, "a">> /\\ y\' = [f EXCEPT ![1] = @]\n====\n',
    words: "a b c d e f g h ",
    definitions: "Op(a, b) == a \\oplus b\nf[x \\in S] == x\n",
    records: "[a |-> 1, b |-> 2] ",
    proofs: "<1>1. x < 2 /\\ y > 1 BY <1>1 ",
    actions: "[][Next]_vars /\\ WF_vars(Next) ",
    open_brackets: "a[a[",
    open_angles: "<1<2<",
    open_strings: '"a\n',
    comments: "(* a *) \\* b\n",
    plus_cal: "(* --algorithm A\nl: x := 1;\n*)\n",
    dashes: "-------- ",
    symbols: "a +-*/<>=|& ",
    plus_cal_late: "(*\nx\n--algorithm A {\n l: x := 1; { m : skip }\n} *)\n",
    fair_spaces: "(* --fair            --fair\n *)",
    algorithm_parts: "(* --algorith --algorith --fai *)",
    labels: "(* --algorithm A { a: b: c : { d : { *)",
    record_sets: "[a : [b : [c : S, d : T], e :",
    infix_definitions: "a \\oplus b == 1\na ⊕ b ≜ c + d ^+ -. ",
    actions_open: "[][[[A]_<<<<B>>_",
  };
  for (const [name, unit] of Object.entries(units)) {
    it(`grows linearly on ${name}`, () => {
      const one = steps(unit.repeat(64));
      const four = steps(unit.repeat(256));
      const sixteen = steps(unit.repeat(1024));
      expect(four / one).toBeLessThan(4.2);
      expect(sixteen / one).toBeLessThan(16.5);
    });
  }
});
