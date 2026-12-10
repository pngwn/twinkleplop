import { describe, expect, it } from "vitest";
import { tokenize as core_tokenize } from "@twinkleplop/core";
import { grammar, language, tokenize } from "./index.js";
import fs from "node:fs";
import path from "node:path";

const read = tokenize();

// a backslash, so `${BS}u0041` spells an escape in the input
const BS = "\\";

// seeded, so a failure names the input that made it
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T>(rand: () => number, list: readonly T[]) => list[Math.floor(rand() * list.length)];

const PIECES = [
  ...["{", "}", "[", "]", ",", ":", "'", '"', BS, `${BS}u`, `${BS}u00e9`, "u", "x", "0x"],
  ...["0", "1", "9", "a", "F", "e", "E", ".", "+", "-", "Infinity", "NaN", "Inf", "N"],
  ...["true", "false", "null", "tru", "nul", "key", "$", "_", "//", "/*", "*/", "*", "/"],
  ...[" ", " ", "\n", "\r\n", "\r", "\t", "\v", "\u{2028}", "\u{2029}", "\u{a0}", "\u{feff}"],
  ...["\u{3000}", "é", "名", "😀", "\u{d800}", "\u{dc00}", "\0", "#", "@", "`", "\\n", "\\\n"],
];

function generate(rand: () => number, size: number, pieces = PIECES) {
  let out = "";
  for (let i = 0; i < size; i++) out += pick(rand, pieces);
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

// the rendered HTML is spans only, each opened span closed, and no `<`, `>`
// or `&` of the input left bare
const well_formed = (html: string) => {
  let depth = 0;
  for (const tag of html.match(/<[^>]*>|[<>]/g) ?? []) {
    if (tag === "<" || tag === ">") return false;
    if (/^<span class="[\w -]*">$/.test(tag)) depth++;
    else if (tag === "</span>" && depth > 0) depth--;
    else if (!/^<\/?(pre|code)\b[^<]*>$/.test(tag)) return false;
  }
  return depth === 0 && !/&(?!(lt|gt|quot|#39|amp);)/.test(html);
};

const test_dir = path.join(import.meta.dirname, "..", "test");
const FIXTURES = fs
  .readdirSync(test_dir)
  .filter((f) => f.endsWith(".json5"))
  .sort()
  .map((f) => fs.readFileSync(path.join(test_dir, f), "utf8"));

// a fixture with slices cut, doubled, moved and pieces dropped in
function mutate(rand: () => number, input: string) {
  let out = input;
  for (let n = 1 + Math.floor(rand() * 8); n > 0; n--) {
    const at = Math.floor(rand() * (out.length + 1));
    const size = Math.floor(rand() * 40);
    const kind = Math.floor(rand() * 4);
    if (kind === 0) out = out.slice(0, at) + out.slice(at + size);
    else if (kind === 1)
      out = out.slice(0, at) + out.slice(at, at + size).repeat(2) + out.slice(at + size);
    else if (kind === 2) out = out.slice(0, at) + generate(rand, 1 + (size % 4)) + out.slice(at);
    else {
      const from = Math.floor(rand() * out.length);
      out = out.slice(0, at) + out.slice(from, from + size) + out.slice(at);
    }
  }
  return out;
}

function check_tokens(label: string, input: string) {
  const result = read(input);
  let end = 0;
  for (let t = 0; t < result.tokens.length; t += 3) {
    const start = result.tokens[t + 1];
    const stop = result.tokens[t + 2];
    if (start < end || stop <= start || stop > input.length) {
      throw new Error(`${label}: token ${t / 3} [${start}, ${stop}) in ${JSON.stringify(input)}`);
    }
    end = stop;
  }
}

const render = language();

function check_render(label: string, input: string) {
  const html = render(input);
  expect([label, decode(html)]).toEqual([label, input]);
  expect([label, well_formed(html)]).toEqual([label, true]);
  expect([label, render(input)]).toEqual([label, html]);
}

const tokens_of = ({ tokens, token_types }: ReturnType<typeof read>) =>
  Array.from({ length: tokens.length / 3 }, (_, i) => [
    token_types[tokens[3 * i]],
    tokens[3 * i + 1],
    tokens[3 * i + 2],
  ]);

// the tokens of `tail` read after `head`, moved back to start at 0
const tail_tokens = (head: string, tail: string) =>
  tokens_of(read(head + tail))
    .filter(([, start]) => (start as number) >= head.length)
    .map(([type, start, end]) => [
      type,
      (start as number) - head.length,
      (end as number) - head.length,
    ]);

const types_of = (input: string) => {
  const types = new Array<string>(input.length).fill("");
  for (const [type, start, end] of tokens_of(read(input))) {
    for (let k = start as number; k < (end as number); k++) types[k] = type as string;
  }
  return types;
};

// the tokenizer's reads of the input, a count of its work. core gets a stand-in
// for the string that counts each character a member reads, and a member that
// is a function it does not know throws with the member's name, so a change in
// how core reads cannot make the count miss reads
const steps = (input: string) => {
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
  core_tokenize(counted as unknown as string, grammar);
  return reads;
};

describe("fuzz", () => {
  it("never throws, keeps every character once, renders well formed and the same twice", () => {
    for (let seed = 1; seed <= 2000; seed++) {
      const input = generate(random(seed), 1 + (seed % 150));
      check_tokens(`seed ${seed}`, input);
      check_render(`seed ${seed}`, input);
    }
  });

  it("does the same on mutated fixtures", () => {
    for (let seed = 1; seed <= 800; seed++) {
      const input = mutate(random(seed), FIXTURES[seed % FIXTURES.length]);
      check_tokens(`seed ${seed}`, input);
      check_render(`seed ${seed}`, input);
    }
  });

  it("does the same on every prefix of every fixture", () => {
    for (const fixture of FIXTURES) {
      for (let k = 0; k <= fixture.length; k++) {
        check_tokens(`prefix ${k}`, fixture.slice(0, k));
        expect(decode(render(fixture.slice(0, k)))).toBe(fixture.slice(0, k));
      }
    }
  });

  it("does the same on deep nesting, long lines and lone surrogates", () => {
    const inputs = [
      "[".repeat(20000) + "]".repeat(20000),
      "{a:".repeat(20000) + "}".repeat(20000),
      "{".repeat(20000),
      "'".repeat(20001),
      "/*".repeat(5000),
      "-".repeat(20000),
      `${BS}u`.repeat(20000),
      `{a${BS}u0041`.repeat(5000),
      "'" + "c".repeat(200000) + "'",
      "a".repeat(200000) + ": 1",
      "// " + "x".repeat(200000),
      "[" + "1, ".repeat(50000) + "]",
      "\u{d800}".repeat(1000) + "{\u{dc00}: '\u{d800}', \u{d800}\u{dc00}: 1}",
    ];
    for (const input of inputs) {
      check_tokens(input.slice(0, 20), input);
      expect(decode(render(input))).toBe(input);
    }
  });
});

// a random valid JSON5 document built from parts whose types are known as
// they are written: every character must get the type its part has
type Part = [string, string];

function document(rand: () => number): Part[] {
  const parts: Part[] = [];
  const space = () => {
    const n = Math.floor(rand() * 3);
    for (let i = 0; i < n; i++) {
      const kind = Math.floor(rand() * 10);
      if (kind === 0) parts.push(["// a * line", "comment"], ["\n", ""]);
      else if (kind === 1) parts.push(["/* a ** / block */", "comment"]);
      else
        parts.push([pick(rand, [" ", "\n", "\t", "\r\n", "\u{a0}", "\u{2028}", "\u{feff}"]), ""]);
    }
  };
  const string = (type: string) => {
    const quote = pick(rand, ["'", '"']);
    parts.push([quote, type]);
    for (let n = Math.floor(rand() * 5); n > 0; n--) {
      if (rand() < 0.4) {
        const escapes = [
          "\\n",
          "\\\\",
          "\\x4F",
          `${BS}u00e9`,
          "\\\n",
          "\\\r\n",
          "\\\u{2028}",
          "\\q",
        ];
        parts.push([pick(rand, [...escapes, `\\${quote}`]), "string_escape"]);
      } else {
        const text = ["a b", quote === "'" ? '"' : "'", "/*", "//", "é", "😀", "\u{2028}", ":"];
        parts.push([pick(rand, text), type]);
      }
    }
    parts.push([quote, type]);
  };
  const key = () => {
    const kind = Math.floor(rand() * 4);
    if (kind === 0) return string("property");
    if (kind === 1) {
      parts.push([pick(rand, ["null", "true", "false", "Infinity", "NaN", "nullish"]), "property"]);
      return;
    }
    parts.push([pick(rand, ["a", "Z", "$", "_", "é", "名", "Δ", "𝑥", `${BS}u0061`]), "property"]);
    for (let n = Math.floor(rand() * 4); n > 0; n--) {
      parts.push([pick(rand, ["b", "9", "$", "_", "ü", `${BS}u0042`, "\u{200d}"]), "property"]);
    }
  };
  const NUMBERS = ["0", "42", "-3", "+3", "1.25", ".5", "5.", "-.75", "1e3", "2E-2", "6.0e+2"];
  const SIGNED = ["0x1F", "-0xff", "+0XAB", "Infinity", "-Infinity", "+NaN", "NaN", "0.0"];
  const value = (depth: number): void => {
    const kind = Math.floor(rand() * (depth > 3 ? 4 : 6));
    if (kind === 0) string("string");
    else if (kind === 1) parts.push([pick(rand, [...NUMBERS, ...SIGNED]), "number"]);
    else if (kind === 2) parts.push([pick(rand, ["true", "false"]), "boolean"]);
    else if (kind === 3) parts.push(["null", "null"]);
    else {
      const object = kind === 4;
      parts.push([object ? "{" : "[", "punctuation"]);
      const count = Math.floor(rand() * 4);
      for (let i = 0; i < count; i++) {
        space();
        if (object) {
          key();
          space();
          parts.push([":", "punctuation"]);
          space();
        }
        value(depth + 1);
        space();
        if (i < count - 1 || rand() < 0.5) parts.push([",", "punctuation"]);
      }
      space();
      parts.push([object ? "}" : "]", "punctuation"]);
    }
  };
  space();
  value(0);
  space();
  return parts;
}

describe("valid documents", () => {
  it("give every character the type of the part that wrote it, on 4000 seeds", () => {
    for (let seed = 1; seed <= 4000; seed++) {
      const parts = document(random(seed));
      const input = parts.map(([text]) => text).join("");
      const expected = parts.flatMap(([text, type]) =>
        Array.from({ length: text.length }, () => type),
      );
      expect([seed, input, types_of(input)]).toEqual([seed, input, expected]);
    }
  });
});

describe("no color past the end", () => {
  const tail = "a: 'b\\n', c: [1, .5, 0x1F, -Infinity], /* d */ \"e\": true, // f\ng: null\n";
  // block comments run to the end of input, as in the parser
  const body_pieces = PIECES.filter((p) => p !== "/*");

  // a random body that does not open a block comment, and does not escape the
  // line break after it: the tail on the next line must read as it reads alone
  it("gives the line after any unfinished line back as alone", () => {
    let checked = 0;
    for (let seed = 1; checked < 3000; seed++) {
      const body = generate(random(seed), 1 + (seed % 40), body_pieces);
      if (body.includes("/*") || /\\\r?$/.test(body)) continue;
      checked++;
      expect([seed, body, tail_tokens(body + "\n", tail)]).toEqual([
        seed,
        body,
        tail_tokens("", tail),
      ]);
    }
  });

  const unfinished: Record<string, string> = {
    single_quoted_string: "{a: 'b c",
    double_quoted_string: '{a: "b c',
    escape: "{a: 'b \\x",
    unicode_escape: `{a: 'b ${BS}u12`,
    name: `{a${BS}u00`,
    sign: "[-",
    hex: "[0x",
    exponent: "[1e+",
    point: "[.",
    line_comment: "// a 'b",
  };
  for (const [name, head] of Object.entries(unfinished)) {
    it(`ends an unfinished ${name.replace(/_/g, " ")} at the line end`, () => {
      for (const end of ["\n", "\r\n", "\r"]) {
        expect([end, tail_tokens(head + end, tail)]).toEqual([end, tail_tokens("", tail)]);
      }
    });
  }
});

// as text streams in, the tokens before stable_end never change and
// stable_end never moves back
describe("streaming", () => {
  it("keeps the text before stable_end as it is while more text comes", () => {
    const inputs = [
      ...FIXTURES,
      ...Array.from({ length: 60 }, (_, i) => generate(random(9000 + i), 40)),
    ];
    for (const input of inputs) {
      const full = tokens_of(core_tokenize(input, grammar));
      let last = 0;
      for (let k = 1; k <= input.length; k += 1 + (input.length >> 7)) {
        const part = core_tokenize(input.slice(0, k), grammar, null, true);
        const stable = part.stable_end!;
        expect([input.slice(0, k), stable >= last]).toEqual([input.slice(0, k), true]);
        last = stable;
        const before = tokens_of(part).filter(([, , end]) => (end as number) <= stable);
        expect([input.slice(0, k), before]).toEqual([
          input.slice(0, k),
          full.slice(0, before.length),
        ]);
      }
    }
  });
});

describe("linear time", () => {
  // [before, unit, after]: a run of the unit between the two
  const runs: Record<string, [string, string, string]> = {
    open_braces: ["", "{", ""],
    open_brackets: ["", "[", ""],
    pairs: ["{", "a: 1, ", "}"],
    quoted_pairs: ["{", "'a': 'b', ", "}"],
    colons: ["", ":", ""],
    commas: ["[", ",", "]"],
    quotes: ["", "'", ""],
    double_quotes: ["", '"', ""],
    open_strings: ["", "'a\n", ""],
    string_bodies: ["'", "a ", "'"],
    escapes: ["'", "\\n", "'"],
    unicode_escapes: ["'", `${BS}u00e9`, "'"],
    short_escapes: ["'", `${BS}u1`, "'"],
    continuations: ["'", "a\\\n", "'"],
    backslashes: ["", BS, ""],
    name_escapes: ["", `${BS}u`, ""],
    long_names: ["", "a", ": 1"],
    escaped_names: ["", `${BS}u0061`, ": 1"],
    unicode_names: ["", "名", ": 1"],
    keys_before_comments: ["{", "a /* c */ : 1, ", "}"],
    comments_before_colons: ["", "/**/:", ""],
    line_comments: ["", "// a\n", ""],
    slashes: ["", "/", ""],
    block_comments: ["", "/* a */", ""],
    stars: ["/*", "*", "*/"],
    signs: ["", "-", ""],
    plus_minus: ["", "+-", ""],
    points: ["", ".", ""],
    digits: ["", "1", ""],
    hex: ["0x", "F", ""],
    exponents: ["", "1e", ""],
    infinities: ["", "-Infinity", ""],
    infinity_keys: ["", "Infinity:", ""],
    near_keywords: ["", "tru ", ""],
    literals: ["[", "true, null, NaN, ", "]"],
    literal_names: ["", "true", ": 1"],
    separators: ["", "\u{2028}", ""],
    lone_surrogates: ["", "\u{d800}", ""],
  };
  for (const [name, [before, unit, after]] of Object.entries(runs)) {
    it(`grows linearly on ${name.replace(/_/g, " ")}`, () => {
      const base = steps(before + after);
      const run = (n: number) => steps(before + unit.repeat(n) + after) - base;
      const one = run(256);
      const four = run(1024);
      const sixteen = run(4096);
      expect(four / one).toBeLessThan(4.2);
      expect(sixteen / one).toBeLessThan(16.5);
    });
  }

  it("grows linearly on 2000 seeded units", () => {
    for (let seed = 1; seed <= 2000; seed++) {
      const rand = random(seed);
      const unit = generate(rand, 1 + Math.floor(rand() * 6));
      const one = steps(unit.repeat(64));
      const eight = steps(unit.repeat(512));
      expect([seed, unit, eight / one < 9]).toEqual([seed, unit, true]);
    }
  });

  it("reads a bounded number of times a character on random input", () => {
    for (let seed = 1; seed <= 200; seed++) {
      const input = generate(random(seed), 2000);
      expect([seed, steps(input) / input.length < 8]).toEqual([seed, true]);
    }
  });
});
