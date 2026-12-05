import { describe, expect, it } from "vitest";
import { tokenize as core_tokenize } from "@twinkleplop/core";
import { grammar, language } from "./index.js";

function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PIECES = [
  "N",
  "Init",
  "a1",
  "3rd",
  "12",
  "TRUE",
  "CONSTANTS",
  "INIT",
  "CHECK_DEADLOCK",
  " ",
  "\t",
  "\n",
  "\r\n",
  "\r",
  "=",
  "<-",
  "{",
  "}",
  ",",
  "<<",
  ">>",
  "[",
  "]",
  "-",
  '"',
  '\\"',
  "\\\\",
  "\\*",
  "(*",
  "*)",
  "é",
  "😀",
];
const generate = (rand: () => number, size: number) => {
  let out = "";
  for (let i = 0; i < size; i++) out += PIECES[Math.floor(rand() * PIECES.length)];
  return out;
};
const decode = (html: string) =>
  html
    .replace(/<[^>]*>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");

function reference_extents(input: string) {
  const out = new Array<string>(input.length).fill("code");
  const at_eol = (k: number) => input[k] === "\n" || input[k] === "\r";
  let i = 0;
  while (i < input.length) {
    if (input.startsWith("\\*", i)) {
      while (i < input.length && !at_eol(i)) out[i++] = "comment";
    } else if (input.startsWith("(*", i)) {
      let depth = 0;
      while (i < input.length) {
        const two = input.startsWith("(*", i) ? 1 : input.startsWith("*)", i) ? -1 : 0;
        if (two === 0) {
          out[i++] = "comment";
          continue;
        }
        depth += two;
        out[i++] = "comment";
        out[i++] = "comment";
        if (depth === 0) break;
      }
    } else if (input[i] === '"') {
      out[i++] = "string";
      while (i < input.length && !at_eol(i)) {
        const escaped = input[i] === "\\" && i + 1 < input.length && !at_eol(i + 1);
        const closes = input[i] === '"';
        out[i++] = "string";
        if (escaped) out[i++] = "string";
        if (closes) break;
      }
    } else i++;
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
  it("never throws, keeps the text, and ends comments and strings where TLC does", () => {
    for (let seed = 1; seed <= 400; seed++) {
      const input = generate(random(seed), 1 + (seed % 100));
      expect([seed, decode(render(input))]).toEqual([seed, input]);
      const result = core_tokenize(input, grammar);
      const got = new Array<string>(input.length).fill("code");
      let end = 0;
      for (let t = 0; t < result.tokens.length; t += 3) {
        const type = result.token_types[result.tokens[t]];
        const start = result.tokens[t + 1];
        const stop = result.tokens[t + 2];
        expect(start >= end && stop > start && stop <= input.length).toBe(true);
        end = stop;
        const kind = type === "comment" ? "comment" : type.startsWith("string") ? "string" : "code";
        for (let k = start; k < stop; k++) got[k] = kind;
      }
      const want = reference_extents(input);
      for (let k = 0; k < input.length; k++) {
        if (/\s/.test(input[k])) continue;
        if (got[k] !== want[k]) {
          throw new Error(`seed ${seed}: offset ${k} is ${got[k]}, TLC reads ${want[k]}`);
        }
      }
    }
  });
});

describe("linear time", () => {
  const units = {
    config: 'CONSTANTS N = {"a", 1} Op <- Impl \\* c\nINIT Init\n',
    names: "a b c d ",
    digits: "1 2 3x ",
    open_strings: '"a\n',
    paths: "a!",
    open_args: "F(a, ",
    nested_args: "F(",
    line_gaps: "a\n\n",
    comment_gaps: "a (* c *) \\* d\n",
    path_gaps: "a\n! (* c *) \\* d\n",
    deep_comment_gaps: "a ! (* (* c *) *) ",
  };
  for (const [name, unit] of Object.entries(units)) {
    it(`grows linearly on ${name}`, () => {
      const one = steps(unit.repeat(64));
      expect(steps(unit.repeat(256)) / one).toBeLessThan(4.2);
      expect(steps(unit.repeat(1024)) / one).toBeLessThan(16.5);
    });
  }
});
