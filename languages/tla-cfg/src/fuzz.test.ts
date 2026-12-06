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
    chain_comments: "a (* c *) ! b \\* d\n! ",
    chain_deep_comments: "a ! (* (* c *) *) ! b ",
    string_escapes: '"a\\"b\\\\" ',
  };
  for (const [name, unit] of Object.entries(units)) {
    it(`grows linearly on ${name}`, () => {
      const one = steps(unit.repeat(64));
      expect(steps(unit.repeat(256)) / one).toBeLessThan(4.2);
      expect(steps(unit.repeat(1024)) / one).toBeLessThan(16.5);
    });
  }
});

// a fixed state stack of 256 states drops the states of a deeper nest, and a
// pop past them lands in no state, which core reads with state 0's character
// table and none of its multi-character patterns. a stack that grows keeps
// every state. either way the tail after a deep nest reads in linear time,
// and styles as it does on its own where the nest has closed
describe("past the state stack", () => {
  const tokens_of = (input: string, from = 0) => {
    const { tokens, token_types } = core_tokenize(input, grammar);
    const out = [];
    for (let i = 0; i < tokens.length; i += 3) {
      if (tokens[i + 1] < from) continue;
      out.push([token_types[tokens[i]], tokens[i + 1] - from, tokens[i + 2] - from]);
    }
    return out;
  };
  const tails: Record<string, string> = {
    config: 'CONSTANTS N = {"a\\"", 1} Op <- Impl F(1) = 2 \\* c\nINIT Init (* c *)\n',
    line_comments: "a \\* ",
    line_comment_words: "F\\*",
    line_comment_after_tabs: "x\t\\*=",
    comment_pairs: "_\\*(*)",
    path_gaps: "a\n! (* c *) \\* d\n",
    chain_gaps: "a ! b\n(* c *) ! ",
    long_path: "a (* c *) ! \\* d\n",
    long_chain: "a (* c *) ! b ",
    strings: '"a\\"b" ',
  };
  const ends: Record<string, string> = { long_path: "b = 1", long_chain: "" };
  // whether the first `*)` after `depth` open `(*` ends the comment, as it
  // does past a fixed stack, read from the core these tests run on
  const closes_early = (depth: number) =>
    tokens_of("(*".repeat(depth) + "*)x").at(-1)?.[0] !== "comment";
  // a nest the stack holds closes as it opened, one past a fixed stack closes
  // at its first `*)`, so the open shape reaches the tail only there
  const shapes: Record<string, [(depth: number) => string, number[]]> = {
    open_comments: [(d) => "(*".repeat(d) + "*)\n", [257, 300]],
    closed_comments: [(d) => "(*".repeat(d) + "*)".repeat(d) + "\n", [256, 257, 300]],
  };
  it("keeps a nest of 256 open comments open past its first *)", () => {
    expect(closes_early(256)).toBe(false);
  });
  for (const [tail_name, unit] of Object.entries(tails)) {
    for (const [name, [shape, depths]] of Object.entries(shapes)) {
      for (const depth of depths) {
        const tail = (n: number) => unit.repeat(n) + (ends[tail_name] ?? "");
        const label = `${tail_name.replace(/_/g, " ")} after ${depth} ${name.replace(/_/g, " ")}`;
        it(`reads a tail of ${label} in linear time`, () => {
          const one = counted_read(shape(depth) + tail(250)).reads;
          expect(counted_read(shape(depth) + tail(1000)).reads / one).toBeLessThan(4.4);
        });
        it(`styles a tail of ${label} as it does on its own once the nest closes`, () => {
          const head = shape(depth);
          const read = tokens_of(head + tail(3), head.length);
          if (name === "closed_comments" || closes_early(depth)) {
            expect(read).toEqual(tokens_of(tail(3)));
          } else {
            // the nest is still open, so the whole tail is comment
            const reaching = tokens_of(head + tail(3)).filter(([, , end]) => end > head.length);
            expect(reaching.every(([type]) => type === "comment")).toBe(true);
            expect(reaching.at(-1)?.[2]).toBe(head.length + tail(3).length);
          }
        });
      }
    }
  }
});
