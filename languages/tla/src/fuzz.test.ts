import { describe, expect, it } from "vitest";
import { tokenize as core_tokenize } from "@twinkleplop/core";
import { grammar, language, tokenize } from "./index.js";

// the docs and the lab read input through tokenize
const read = tokenize();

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
  const result = read(input);
  for (let t = 0; t < result.tokens.length; t += 3) {
    const type = result.token_types[result.tokens[t]];
    const kind = type === "comment" ? "comment" : type.startsWith("string") ? "string" : "code";
    for (let k = result.tokens[t + 1]; k < result.tokens[t + 2]; k++) out[k] = kind;
  }
  return out;
}

// the tokenizer's reads of the input, a count of its work at any stack depth.
// core's introspection build counts characters too, but stops at a stack
// depth of 100, so a deep nest would cut the count short. core gets a stand-in
// for the string that counts each character a member reads, and a member
// that is a function it does not know throws with the member's name, so a
// change in how core reads cannot make the count miss reads
const counted_read = (input: string) => {
  let reads = 0;
  const members: Record<string, unknown> = {
    length: input.length,
    charCodeAt: (index: number) => {
      reads++;
      return input.charCodeAt(index);
    },
    codePointAt: (index: number) => {
      reads++;
      return input.codePointAt(index);
    },
    charAt: (index: number) => {
      reads++;
      return input.charAt(index);
    },
    startsWith: (search: string, from?: number) => {
      reads += search.length;
      return input.startsWith(search, from);
    },
    indexOf: (search: string, from = 0) => {
      const at = input.indexOf(search, from);
      reads += (at < 0 ? input.length : at + search.length) - from;
      return at;
    },
    lastIndexOf: (search: string, from = input.length) => {
      const at = input.lastIndexOf(search, from);
      reads += from - (at < 0 ? 0 : at) + 1;
      return at;
    },
    includes: (search: string, from = 0) => {
      const at = input.indexOf(search, from);
      reads += (at < 0 ? input.length : at + search.length) - from;
      return at >= 0;
    },
    // copies of text the tokenizer has read already
    substring: (start: number, end?: number) => input.substring(start, end),
    slice: (start?: number, end?: number) => input.slice(start, end),
  };
  const counted = new Proxy(members, {
    get(target, key) {
      if (typeof key === "string" && Object.hasOwn(target, key)) return target[key];
      if (typeof key === "string" && /^\d+$/.test(key)) {
        reads++;
        return input[Number(key)];
      }
      const value = Reflect.get(Object(input), key);
      if (typeof key === "symbol" || typeof value !== "function") return value;
      throw new Error(`core read the input through ${key}, which steps does not count`);
    },
  });
  const result = core_tokenize(counted as unknown as string, grammar);
  return { reads, result };
};
const steps = (input: string) => counted_read(input).reads;

describe("fuzz", () => {
  const render = language();

  it("never throws, and keeps tokens in order and the text unchanged", () => {
    for (let seed = 1; seed <= 400; seed++) {
      const input = generate(random(seed), 1 + (seed % 120));
      const result = read(input);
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
        const tail = read(input);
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
  const result = read(input);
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
      const result = read(input);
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

describe("comment ends in plus cal", () => {
  // SANY ends the comment that holds an algorithm by counting `(*` and `*)`
  // alone, quotes and `\*` have no effect, and trans.java finds its end so too
  const BODY = [
    "x",
    " ",
    "\n",
    "\r\n",
    ":=",
    ";",
    "l:",
    "{",
    "}",
    "(",
    ")",
    "*",
    '"',
    '\\"',
    "\\\\",
    "\\",
    "\\*",
    "(*",
    "*)",
    "end algorithm",
    "print",
    "[",
    ",",
    "\\E ",
    "PICK ",
    "LAMBDA y ",
    "EXTENDS ",
    "INSTANCE ",
    "^",
    "^*",
    "<1>",
    "<1>2",
    "<*>",
    "<+>",
  ];
  it("closes the comment where SANY does, whatever strings and \\* hold", () => {
    for (let seed = 1; seed <= 400; seed++) {
      const rand = random(seed);
      let body = "";
      let depth = 1;
      for (let i = 0; i < 1 + (seed % 40) && depth > 0; i++) {
        body += BODY[Math.floor(rand() * BODY.length)];
      }
      const head = seed % 2 ? "(* --algorithm A {\n" : "(* --algorithm A\nbegin ";
      const text = head + body;
      let cut = text.length;
      for (let k = 2; k < text.length - 1; ) {
        if (text.startsWith("(*", k)) {
          depth++;
          k += 2;
        } else if (text.startsWith("*)", k)) {
          k += 2;
          if (--depth === 0) {
            cut = k;
            break;
          }
        } else k++;
      }
      // `====` is two `==` in an algorithm and the footer after it
      const input = `${text.slice(0, cut)}${" *)".repeat(depth)}\nInit == self\n====`;
      const result = read(input);
      const n = result.tokens.length;
      const last = [n - 12, n - 9, n - 6, n - 3].map((t) => result.token_types[result.tokens[t]]);
      expect([seed, input, last]).toEqual([
        seed,
        input,
        ["function", "operator", "identifier", "comment"],
      ]);
    }
  });

  it("finds a label after every closing brace", () => {
    for (let seed = 1; seed <= 200; seed++) {
      const rand = random(seed);
      const labels: string[] = [];
      const block = (depth: number): string => {
        let out = "{";
        for (let i = 1 + Math.floor(rand() * 3); i > 0; i--) {
          const label = `l${labels.length}:`;
          labels.push(label);
          out += [" ", "\n", "\r\n"][Math.floor(rand() * 3)] + label + " skip";
          if (depth < 3 && rand() < 0.5) out += ` ${block(depth + 1)}`;
          // a statement other than a block ends at `;`, the last may leave it out
          else out += i > 1 || rand() < 0.5 ? ";" : "";
        }
        return `${out} }`;
      };
      const input = `(* --algorithm A { ${block(0)} } *)`;
      const found = [];
      const result = read(input);
      for (let t = 0; t < result.tokens.length; t += 3) {
        if (result.token_types[result.tokens[t]] === "label") {
          found.push(input.slice(result.tokens[t + 1], result.tokens[t + 2]));
        }
      }
      expect([seed, input, found]).toEqual([seed, input, labels]);
    }
  });
});

describe("spec tokens", () => {
  it("styles a definition as namespace when INSTANCE follows, past line ends and comments", () => {
    const GAP = [" ", "\t", "\n", "\r\n", "\r", "(* c *)", "(* d *) (* e *)", "\\* e\n"];
    for (let seed = 1; seed <= 200; seed++) {
      const rand = random(seed);
      let gap = "";
      for (let i = Math.floor(rand() * 6); i > 0; i--) gap += GAP[Math.floor(rand() * GAP.length)];
      const define = seed % 2 ? "==" : "≜";
      const params = ["", "(x)", "(x, y)", "(F(_, _), _ + _)", "(-. _,\n _^+)"][seed % 5];
      const input = `Inst${params} ${define}${gap || " "}INSTANCE M`;
      const result = read(input);
      expect([seed, input, result.token_types[result.tokens[0]]]).toEqual([
        seed,
        input,
        "namespace",
      ]);
    }
  });

  it("styles a definition past line ends and comments before ==", () => {
    const GAP = [" ", "\t", "\n", "\r\n", "\r", "(* c *)", "(* d *) (* e *)", "\\* e\n"];
    const gap = (rand: () => number) => {
      let out = "";
      for (let i = Math.floor(rand() * 4); i > 0; i--) out += GAP[Math.floor(rand() * GAP.length)];
      return out || " ";
    };
    for (let seed = 1; seed <= 200; seed++) {
      const rand = random(seed);
      const define = seed % 2 ? "==" : "≜";
      const input = [
        `f${gap(rand)}${define} 1`,
        `a${gap(rand)}\\oplus${gap(rand)}b${gap(rand)}${define} a`,
        `x^+${gap(rand)}${define} x`,
      ][seed % 3];
      const result = read(input);
      const functions = [];
      for (let t = 0; t < result.tokens.length; t += 3) {
        if (result.token_types[result.tokens[t]] !== "function") continue;
        functions.push(input.slice(result.tokens[t + 1], result.tokens[t + 2]));
      }
      expect([seed, input, functions]).toEqual([seed, input, [["f", "\\oplus", "^+"][seed % 3]]]);
    }
  });

  // SANY's step tokens, longest match first (tla+.jj, ProofStepLexeme and the rest)
  const STEP = [
    /^<[0-9]+>[A-Za-z0-9_]+\.+/,
    /^<(?:[0-9]+|\+|\*)>[A-Za-z0-9_]+\.+/,
    /^<[0-9]+>[A-Za-z0-9_]+/,
    /^<[+*]>[A-Za-z0-9]+/,
    /^<(?:[0-9]+|\+|\*)>(?:\*\.*|-\.*|\.+)/,
    /^<(?:[0-9]+|\+|\*)>/,
  ];
  it("reads proof step names, dots and all, as SANY does", () => {
    const LEVEL = ["1", "23", "+", "*"];
    const NAME = ["", "", "a", "1", "_", "b2", "*", "-"];
    for (let seed = 1; seed <= 400; seed++) {
      const rand = random(seed);
      const pick = (list: string[]) => list[Math.floor(rand() * list.length)];
      const step = `<${pick(LEVEL)}>${pick(NAME)}${pick(NAME)}${".".repeat(Math.floor(rand() * 3))}`;
      const want = STEP.map((re) => re.exec(step)?.[0] ?? "").reduce((a, b) =>
        b.length > a.length ? b : a,
      );
      const result = read(`${step} x`);
      expect([seed, step, result.token_types[result.tokens[0]], result.tokens[2]]).toEqual([
        seed,
        step,
        "label",
        want.length,
      ]);
    }
  });

  it("styles only SANY's six escapes in a string", () => {
    const PARTS = ["a", " ", "\\n", "\\t", "\\r", "\\f", "\\\\", '\\"', "\\q", "\\0", "\\b", "\\'"];
    for (let seed = 1; seed <= 200; seed++) {
      const rand = random(seed);
      let body = "";
      for (let i = 1 + (seed % 12); i > 0; i--) body += PARTS[Math.floor(rand() * PARTS.length)];
      const input = `"${body}"`;
      const want = new Array<string>(input.length).fill("string");
      for (let k = 1; k < input.length - 1; k++) {
        if (input[k] !== "\\") continue;
        if ('ntrf\\"'.includes(input[k + 1])) want[k] = want[k + 1] = "string_escape";
        k++;
      }
      const got = new Array<string>(input.length).fill("none");
      const result = read(input);
      for (let t = 0; t < result.tokens.length; t += 3) {
        for (let k = result.tokens[t + 1]; k < result.tokens[t + 2]; k++) {
          got[k] = result.token_types[result.tokens[t]];
        }
      }
      expect([seed, input, got]).toEqual([seed, input, want]);
    }
  });

  // an identifier is a run of letters, digits and `_` that holds a letter
  // (CASE0, CASE1, CASEN in tla+.jj), any other run is numbers and `_` tokens
  it("reads a name only where a letter is, as SANY does", () => {
    const CHARS = ["1", "2", "_", "_", "a", "B"];
    for (let seed = 1; seed <= 400; seed++) {
      const rand = random(seed);
      const runs: string[] = [];
      for (let i = 1 + (seed % 4); i > 0; i--) {
        let run = "";
        for (let j = 1 + Math.floor(rand() * 5); j > 0; j--) {
          run += CHARS[Math.floor(rand() * CHARS.length)];
        }
        runs.push(run);
      }
      const input = seed % 2 ? `x == ${runs.join(" + ")}` : `<<${runs.join(", ")}>>`;
      const want: string[] = [];
      const got: string[] = [];
      const kinds = new Array<string>(input.length).fill("none");
      const result = read(input);
      for (let t = 0; t < result.tokens.length; t += 3) {
        for (let k = result.tokens[t + 1]; k < result.tokens[t + 2]; k++) {
          kinds[k] = result.token_types[result.tokens[t]];
        }
      }
      let from = seed % 2 ? 5 : 2;
      for (const run of runs) {
        const name = /[a-zA-Z]/.test(run);
        for (const c of run) want.push(name ? "identifier" : c === "_" ? "punctuation" : "number");
        got.push(...kinds.slice(from, from + run.length));
        from += run.length + (seed % 2 ? 3 : 2);
      }
      expect([seed, input, got]).toEqual([seed, input, want]);
    }
  });

  // SANY skips text until BEGIN_MODULE, "----" ("-")* (" ")* "MODULE", then
  // reads the module name past spaces and line ends. the token ends at
  // MODULE, so a name may follow it with no space
  it("finds the first header and its name where SANY does", () => {
    const PARTS = [
      "-",
      "--",
      "----",
      "------",
      " ",
      "  ",
      "\t",
      "\n",
      "x",
      "MODULE ",
      "MODULE\n",
      "MODULE",
      "= ",
    ];
    let checked = 0;
    for (let seed = 1; seed <= 400; seed++) {
      const rand = random(seed);
      let noise = "";
      for (let i = 1 + (seed % 16); i > 0; i--) noise += PARTS[Math.floor(rand() * PARTS.length)];
      const input = `${noise}Name ----\nx == 1\n====\n---- MODULE Last ----\n====`;
      const header = /-{4,} *MODULE/.exec(input)!;
      const at = header.index + header[0].length;
      const gap = /^[ \t\n\r]*/.exec(input.slice(at))![0].length;
      if (!/[A-Za-z]/.test(input[at + gap])) continue;
      checked++;
      const result = read(input);
      let first = -1;
      for (let t = 0; t < result.tokens.length && first < 0; t += 3) {
        if (result.token_types[result.tokens[t]] === "namespace") first = result.tokens[t + 1];
      }
      expect([seed, input, first]).toEqual([seed, input, at + gap]);
    }
    expect(checked).toBeGreaterThan(200);
  });

  // TLC reads every module of a monolith file (MonolithSpecExtractor), SANY
  // ignores the text between them
  it("leaves the text between modules plain and reads the next module", () => {
    const PARTS = ["x", " ", "\n", "==", "1", "----", "====", "--------", "IF", "----\tMODULE C"];
    for (let seed = 1; seed <= 200; seed++) {
      const rand = random(seed);
      let between = "";
      for (let i = 1 + (seed % 20); i > 0; i--) between += PARTS[Math.floor(rand() * PARTS.length)];
      const first = "---- MODULE A ----\n---- MODULE N ----\ny == 2\n====\nx == 1\n====";
      const input = `${first}\n${between}\n---- MODULE B ----\nz == 1\n====`;
      const result = read(input);
      const tokens = [];
      for (let t = 0; t < result.tokens.length; t += 3) {
        if (result.tokens[t + 1] < first.length) continue;
        const text = input.slice(result.tokens[t + 1], result.tokens[t + 2]);
        tokens.push([result.token_types[result.tokens[t]], text]);
      }
      expect([seed, input, tokens]).toEqual([
        seed,
        input,
        [
          ["comment", "----"],
          ["keyword", "MODULE"],
          ["namespace", "B"],
          ["comment", "----"],
          ["function", "z"],
          ["operator", "=="],
          ["number", "1"],
          ["comment", "===="],
        ],
      ]);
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
    open_bracket_lines: "a[a\n",
    bracket_lines: "f[x \\in S,\n y \\in T] == x\n",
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
    instance_gaps: "M ==\n (* c *) \\* d\n N ≜\r\n",
    multi_line_definitions: "a \\oplus\n b ^+\n -.\n ",
    step_dots: "<1>1.. <*>a_b <+>. <2>-.",
    plus_cal_strings: '(* --algorithm A { l: print "(* \\* *)" \\* (* "\n *) } } *)\n',
    escapes: '"\\n\\q\\\\\\" ',
    comments_before_define: "f (* c *) a \\oplus (* d *) b \\* e\n x^+ (* f *) ",
    expression_labels: "P0:: L(a, b) :: <<a, Q ∷ ",
    parameterized_instances: "I(x, F(_, _)) == INSTANCE M\nf(a(b(c, ",
    // a look-ahead in an algorithm stops at the comment's close, a `\\*`
    // comment's too, so it does not read on through the comments after it
    plus_cal_line_comments: "(* --algorithm a { x \\* *)\n",
    plus_cal_line_comments_between: "(* --algorithm a { x \\* *)\n(* c *)\n",
    plus_cal_line_comment_closes: "(* --algorithm a { x \\*)\n",
    plus_cal_open_parens: "(* --algorithm a { f( *)\n",
    plus_cal_open_parens_p: "(* --algorithm a\nbegin f( *)\n",
    plus_cal_inner_parens: "(* --algorithm a { f((x) *)\n",
    plus_cal_paren_strings: '(* --algorithm a { f( "*)" ',
    plus_cal_open_brackets: "(* --algorithm a { f[x *) ",
    plus_cal_definitions: "(* --algorithm a { x == \\* *)\n",
    plus_cal_parameters: "(* --algorithm a { f() \\* *)\n",
    plus_cal_brackets: "(* --algorithm a { f[x] \\* *)\n",
    plus_cal_infix: "(* --algorithm a { x + \\* *)\n",
    plus_cal_infix_operands: "(* --algorithm a { x + y \\* *)\n",
    plus_cal_prefix: "(* --algorithm a { -. \\* *)\n",
    plus_cal_prefix_operands: "(* --algorithm a { -. x \\* *)\n",
    plus_cal_postfix: "(* --algorithm a { x^+ \\* *)\n",
    plus_cal_fields: "(* --algorithm a { [ x \\* *)\n",
    plus_cal_labels: "(* --algorithm a { l: x \\* *)\n",
    plus_cal_runs: "(* --algorithm a { _x 1x \\* *)\n",
    plus_cal_p_line_comments: "(* --algorithm a\nbegin x \\* *)\n(* c *)\n",
    plus_cal_comment_in_line_comment: "(* --algorithm a { x \\* (* c *) *)\n",
    plus_cal_bound_closes: "(* --algorithm a { x := \\E y, \\*)\n(* --algorithm a { PICK *)\n",
    plus_cal_field_closes: "(* --algorithm a { x := [a |-> 1, \\*)\n(* --algorithm a { [ *)\n",
    plus_cal_star_closes:
      "(* --algorithm a { x := 1^*)\n(* --algorithm a { <1>*)\n(* --algorithm a { <*>*)\n",
    plus_cal_module_name_closes:
      "(* --algorithm a { EXTENDS A, \\*)\n(* --algorithm a { INSTANCE \\*)\n",
    paren_namespaces: "I(x)!Op F(x)!1 G(x)!__ H(x) (* c *) !_a ",
    footer_parens: "f(x\n====\n",
    footer_brackets: "f[x ==== ",
    nested_gap_comments: "f (* (* c *) *) a == (* (* d *) *) ",
    bang_gaps: "M ! Op M\n!Op M (* c *) ! (* d *) Op Op ! 1 I(x) ! \\* c\n Op ! ! ",
    bang_open_comments: "M ! (* (* c ",
    fairness_bangs: "WF_N ! x(A) SF_v (* c *) ! 1 WF_M\n! ",
    plus_cal_bangs: "(* --algorithm a { M ! \\* *)\n",
    plus_cal_paren_bangs: "(* --algorithm a { I(x) ! (* c *) *)\n",
    plus_cal_fairness_bangs: "(* --algorithm a { WF_N ! \\* *)\n",
    fairness_prefixes: "WF_M ! (* c *) N\n! v(A) SF_M \\* c\n! ",
  };
  // runs that need text around them, [before, unit, after]
  const framed: Record<string, [string, string, string]> = {
    dashes_after_module: ["---- MODULE A ----\n====\n", "---- ", ""],
    dashes_before_header: ["", "---- ", "\n---- MODULE A ----\n====\n"],
    fairness_prefix_runs: ["WF_", "M ! (* c *) ", "v(A)"],
    plus_cal_fairness_prefix_runs: ["(* --algorithm a { x := WF_", "M ! \\* c\n", "v(A); } *)"],
    // a comment left open at the end, as a repeat of it would nest past the
    // state stack, and the read before and after that differs
    comments_before_define_open: [
      "",
      "f (* c *) a \\oplus (* d *) b \\* e\n x^+ (* f *) ",
      "x^+ (* f ",
    ],
  };
  const cases: Record<string, [string, string, string]> = {
    ...Object.fromEntries(Object.entries(units).map(([name, unit]) => [name, ["", unit, ""]])),
    ...framed,
  };
  for (const [name, [before, unit, after]] of Object.entries(cases)) {
    it(`grows linearly on ${name}`, () => {
      const run = (n: number) => steps(before + unit.repeat(n) + after);
      const one = run(64);
      const four = run(256);
      const sixteen = run(1024);
      expect(four / one).toBeLessThan(4.2);
      expect(sixteen / one).toBeLessThan(16.5);
    });
  }
});

// a fixed state stack of 256 states drops the states of a deeper nest, and a
// pop past them lands in no state, which core reads with state 0's character
// table and none of its multi-character patterns. a stack that grows keeps
// every state. either way the tail after a nest that closes reads as it does
// with no nest before it, in linear time
describe("past the state stack", () => {
  // what tokenize hands the grammar for these shapes: the text before the
  // header blanked, its line ends kept
  const blank = (input: string) => {
    const at = input.indexOf("---- MODULE");
    return at > 0 ? input.slice(0, at).replace(/[^\r\n]/g, " ") + input.slice(at) : input;
  };
  const tokens_of = ({ tokens, token_types }: ReturnType<typeof read>) =>
    Array.from({ length: tokens.length / 3 }, (_, i) => [
      token_types[tokens[3 * i]],
      tokens[3 * i + 1],
      tokens[3 * i + 2],
    ]);
  // the second tail passes a comment at every place a look-ahead reads past one
  const tails: Record<string, string> = {
    words: "a b ".repeat(4000),
    look_ahead_comments: [
      "f (* c *) g",
      "f \\* c\n g",
      "f (* (* c *) *) == 1",
      "f[x] (* c *) + 1",
      "x^+ (* c *) y",
      "a \\oplus (* c *) b (* c *) c",
      "f == (* c *) g",
      "I(x) (* c *) == INSTANCE M",
      "-. (* c *) a (* c *) b",
      "M (* c *) ! (* c *) Op",
      "I(x) (* c *) ! (* c *) Op",
      "WF_N (* c *) ! (* c *) x(A)",
      "WF_M ! (* c *) N\n! v(A)",
      "",
    ]
      .join("\n")
      .repeat(60),
  };
  const shapes: Record<string, (depth: number, tail: string) => string> = {
    comments: (d, tail) => "(*".repeat(d) + "*)".repeat(d) + tail,
    comments_in_a_module: (d, tail) =>
      "---- MODULE A ----\n" + "(*".repeat(d) + "*)".repeat(d) + tail,
    comments_after_prose: (d, tail) =>
      "prose\n---- MODULE A ----\n" + "(*".repeat(d) + "*)".repeat(d) + tail,
    modules: (d, tail) => "---- MODULE A ----\n".repeat(d) + "====\n".repeat(d) + tail,
    braces: (d, tail) => "(* --algorithm a {\n" + "{ ".repeat(d) + "} ".repeat(d) + tail,
    p_syntax_braces: (d, tail) =>
      "(* --algorithm a\nbegin\n" + "{ ".repeat(d) + "} ".repeat(d) + tail,
    comments_in_an_algorithm: (d, tail) =>
      "(* --algorithm a {\n" + "(*".repeat(d) + "*)".repeat(d) + tail,
  };
  for (const [tail_name, tail] of Object.entries(tails)) {
    for (const [name, shape] of Object.entries(shapes)) {
      for (const depth of [256, 300]) {
        const title = `reads a tail of ${tail_name.replace(/_/g, " ")} after ${depth} nested ${name.replace(/_/g, " ")} in linear time`;
        it(title, () => {
          const deep = counted_read(blank(shape(depth, tail)));
          expect(tokens_of(deep.result)).toEqual(tokens_of(read(shape(depth, tail))));
          // four times the tail takes four times the reads
          expect(steps(blank(shape(depth, tail.repeat(4)))) / deep.reads).toBeLessThan(4.4);
        });
      }
    }
  }
});
