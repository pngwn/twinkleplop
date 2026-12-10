import { describe, expect, it } from "vitest";
import { tokenize as core_tokenize } from "@twinkleplop/core";
import { TokenizerIntrospector } from "@twinkleplop/core/introspector";
import { grammar, language, tokenize } from "./index.js";
import fs from "node:fs";
import path from "node:path";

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
  ...["<A", "<a.b", "<x:y", "<A>", "</A>", "<>", "</>", "/>", ">", "<", "</", " b", ' c="d"'],
  ...[" e='f'", " g={1}", " {...h}", "{", "}", "{a}", '"', "'", "`", "${", "//", "/*", "*/"],
  ...["\n", "\n\n", "\r\n", "  ", " ", "\t", "import a from 'b'", "export const c = 1"],
  ...["import ", "export ", "# ", "> ", "- ", "1. ", "*", "**", "_", "__", "~~", "`", "``"],
  ...["```", "```js\n", "~~~", "[l](u)", "[", "](", ")", "![", "&amp;", "&", "a", "text", "1"],
  ...["\\", "\\{", "\\<", "=", ":", ".", "(", "[", "]", "---\n", "---", "<!--", "-->"],
  ...["<http://a.b>", "    ", "é", "😀", "\ud800", "\udc00", "\0"],
];

function generate(rand: () => number, size: number, pieces = PIECES) {
  let out = "";
  for (let i = 0; i < size; i++) out += pieces[Math.floor(rand() * pieces.length)];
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
  .filter((f) => f.endsWith(".mdx"))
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

// the tokenizer's reads of the input, a count of its work at any stack depth.
// core gets a stand-in for the string that counts each character a member
// reads, and a member that is a function it does not know throws with the
// member's name, so a change in how core reads cannot make the count miss reads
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
  it("never throws, keeps every character once, renders well formed and the same twice", () => {
    for (let seed = 1; seed <= 1500; seed++) {
      const input = generate(random(seed), 1 + (seed % 150));
      check_tokens(`seed ${seed}`, input);
      check_render(`seed ${seed}`, input);
    }
  });

  it("does the same on mutated fixtures", () => {
    for (let seed = 1; seed <= 600; seed++) {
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

  it("does the same on deep nesting and very long lines", () => {
    const inputs = [
      "{".repeat(2000),
      "{".repeat(2000) + "}".repeat(2000),
      "{`${".repeat(1000),
      "<A b={".repeat(1000),
      "<A>".repeat(5000) + "</A>".repeat(5000),
      "import a from 'b'\n" + "{[(".repeat(2000),
      "export const a = " + "`${".repeat(2000),
      "**a __b ".repeat(400) + "<A b={c} />",
      "> ".repeat(2000) + "<A {...b} />",
      "{ " + "a".repeat(200000) + " }",
      "<A " + 'b="c" '.repeat(20000) + "/>",
      "a ".repeat(100000) + "`".repeat(3),
      "\ud800".repeat(1000) + "<A b={\udc00}>\ud800</A>",
    ];
    for (const input of inputs) {
      check_tokens(input.slice(0, 20), input);
      expect(decode(render(input))).toBe(input);
    }
  });
});

describe("no color past the end", () => {
  // a blank line, then a line that starts with text, ends any open tag,
  // expression, string, comment or ESM
  const tail = '\n\n# Tail\n\nText <A b="c" d={e}>{f}</A> and `g`.\n\n<B {...h} />\n';
  const body_pieces = PIECES.filter((p) => !/```|~~~|\0|---/.test(p));
  const openers: Record<string, string> = {
    expressions: "{",
    tags: "<A ",
    attribute_values: '<A b="',
    attribute_expressions: "<A b={",
    template_literals: "{`",
    template_expressions: "{`${",
    comments: "{/*",
    esm: "import a from 'b'\n",
    esm_objects: "export const a = {\n",
    text: "a ",
  };
  for (const [name, opener] of Object.entries(openers)) {
    it(`gives the text after random open ${name.replace(/_/g, " ")} back as alone`, () => {
      let checked = 0;
      for (let seed = 1; checked < 400; seed++) {
        const body = generate(random(seed), 1 + (seed % 40), body_pieces);
        // a fence opened in the body runs on, as it should
        if (/```|~~~/.test(body)) continue;
        checked++;
        const head = opener + body;
        expect(JSON.stringify([seed, body, tail_tokens(head, tail)])).toEqual(
          JSON.stringify([seed, body, tail_tokens("", tail)]),
        );
      }
    });
  }
});

// where an expression with only braces, letters, spaces and line ends ends:
// at the brace that closes it, or, open, at a line end before blank lines
// and a line that starts with neither a space nor `}`
function reference_expressions(input: string) {
  const out = new Array<boolean>(input.length).fill(false);
  const line_end = (from: number) => {
    const at = input.indexOf("\n", from);
    return at < 0 ? input.length : at;
  };
  const blank = (from: number) => input.slice(from, line_end(from)).trim() === "";
  const ends_here = (k: number) => {
    let line = k + 1;
    if (line >= input.length || !blank(line)) return false;
    while (line < input.length && blank(line)) line = line_end(line) + 1;
    return line < input.length && !" }".includes(input[line]);
  };
  let i = 0;
  while (i < input.length) {
    if (input[i] !== "{") {
      i++;
      continue;
    }
    let depth = 0;
    let k = i;
    for (; k < input.length; k++) {
      if (input[k] === "{") depth++;
      else if (input[k] === "}" && --depth === 0) break;
      else if (input[k] === "\n" && ends_here(k)) break;
    }
    const end = k < input.length && input[k] === "}" ? k + 1 : k;
    for (let m = i; m < end; m++) out[m] = true;
    i = end;
  }
  return out;
}

describe("expressions", () => {
  const pieces = ["{", "}", "a", " ", "\n", "\n\n"];
  it("end where the reference ends them, on 3000 seeded texts", () => {
    for (let seed = 1; seed <= 3000; seed++) {
      const input = "a " + generate(random(seed), 1 + (seed % 30), pieces);
      const want = reference_expressions(input);
      const got = new Array<boolean>(input.length).fill(false);
      const { tokens, token_types } = core_tokenize(input, grammar);
      for (let t = 0; t < tokens.length; t += 3) {
        const type = token_types[tokens[t]];
        if (type !== "raw_mdx_expression" && type !== "expression") continue;
        for (let k = tokens[t + 1]; k < tokens[t + 2]; k++) got[k] = true;
      }
      for (let k = 0; k < input.length; k++) if (/\s/.test(input[k])) got[k] = want[k];
      expect([seed, input, got.map(Number).join("")]).toEqual([
        seed,
        input,
        want.map(Number).join(""),
      ]);
    }
  });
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
      const full = tokens_of(core_tokenize(input, grammar) as ReturnType<typeof read>);
      let last = 0;
      for (let k = 1; k <= input.length; k += 1 + (input.length >> 7)) {
        const part = core_tokenize(input.slice(0, k), grammar, null, true);
        const stable = part.stable_end!;
        expect([input.slice(0, k), stable >= last]).toEqual([input.slice(0, k), true]);
        last = stable;
        const before = tokens_of(part as ReturnType<typeof read>).filter(
          ([, , end]) => (end as number) <= stable,
        );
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
    open_braces_on_lines: ["", "{\n", ""],
    open_braces_and_blank_lines: ["", "{\n\n", ""],
    open_braces_and_indented_blank_lines: ["", "{\n\n ", ""],
    expressions: ["", "{a} ", ""],
    close_braces: ["", "}", ""],
    open_tags: ["", "<A ", ""],
    open_tags_on_lines: ["", "<A\n", ""],
    open_tags_and_blank_lines: ["", "<A\n\n/", ""],
    lts: ["", "<", ""],
    lts_before_spaces: ["", "< ", ""],
    end_tag_starts: ["", "</", ""],
    open_attribute_values: ["", '<A b="', ""],
    open_attribute_expressions: ["", "<A b={", ""],
    attributes: ["<A ", "b ", "/>"],
    attribute_values: ["<A ", 'b="c" ', "/>"],
    spreads: ["<A ", "{...b} ", "/>"],
    blank_lines_in_tags: ["<A ", "\n\n  ", "/>"],
    blank_lines_in_expressions: ["{", "\n\n  ", "}"],
    template_literals: ["{", "`", ""],
    template_expressions: ["{", "`${", ""],
    comments: ["{", "/*", ""],
    line_comments: ["{", "//", ""],
    strings: ["{", "'", ""],
    esm_lines: ["", "import a from 'b'\n", ""],
    esm_blocks: ["", "import a from 'b'\n\n", ""],
    esm_braces: ["import a from 'b'", "{\n", ""],
    esm_blank_lines: ["export const a = {", "\n\n  b", "}"],
    backticks: ["", "`", ""],
    double_backticks: ["", "`` ", ""],
    triple_backticks: ["", "``` ", ""],
    open_code_spans: ["", "`a\n", ""],
    long_tick_runs: ["", "a ```` ", ""],
    fences: ["", "```\n", ""],
    open_fences: ["", "```js\na\n", ""],
    fences_with_backticks: ["", "```a`\n", ""],
    front_matter: ["---\n", "a\n", ""],
    links: ["", "[a](b 'c') ", ""],
    long_text: ["", "a ", ""],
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

  // markdown spans nest up to the stack size, so a run costs a little more per
  // unit until the stack is full; the growth is measured past that
  it("grows linearly on 800 seeded units", () => {
    for (let seed = 1; seed <= 800; seed++) {
      const rand = random(seed);
      const unit = generate(rand, 1 + Math.floor(rand() * 6));
      const at = (n: number) => steps(unit.repeat(n));
      const first = at(512) - at(256);
      const later = at(2048) - at(1024);
      expect([seed, unit, later / first < 4.4]).toEqual([seed, unit, true]);
    }
  }, 60_000);

  it("reads a bounded number of times a character on random input", () => {
    for (let seed = 1; seed <= 200; seed++) {
      const input = generate(random(seed), 2000);
      expect([seed, steps(input) / input.length < 24]).toEqual([seed, true]);
    }
  });
});

// each look-ahead reads text from where it starts; a character must be read by
// a bounded number of them, or text full of look-aheads that each read on to
// the same far end costs reads in the square of its length
const probe_cover = (input: string) => {
  const cover = new Int32Array(input.length + 2);
  let start = -1;
  let ahead = -1;
  const close = () => {
    if (start < 0) return;
    cover[start]++;
    cover[Math.min(ahead, input.length) + 1]--;
    start = -1;
  };
  class Probes extends TokenizerIntrospector {
    before_char(event: Parameters<TokenizerIntrospector["before_char"]>[0]) {
      if (event.probe_mode) {
        if (start < 0) start = ahead = event.pos;
        ahead = Math.max(ahead, event.pos);
      } else close();
    }
  }
  core_tokenize(input, grammar, new Probes({ collect_history: false }));
  close();
  let most = 0;
  let now = 0;
  for (const n of cover) most = Math.max(most, (now += n));
  return most;
};

describe("look-aheads", () => {
  it("read each character a bounded number of times, on 3000 seeded inputs", () => {
    for (let seed = 1; seed <= 3000; seed++) {
      const rand = random(seed);
      const input = generate(rand, 2 + Math.floor(rand() * 60));
      expect([seed, input, probe_cover(input) <= 6]).toEqual([seed, input, true]);
    }
  });
});

// the state stack holds 256 states; braces past EXPRESSION_DEPTH are not
// counted, so deep nesting cannot run past it, and a tail after it reads as
// it would alone
describe("deep nesting", () => {
  const tail = '\n\n# Tail\n\nText <A b="c" d={e}>{f}</A> and `g`.\n\n<B {...h} />\n'.repeat(40);
  const shapes: Record<string, (depth: number) => string> = {
    braces: (d) => "{".repeat(d) + "}".repeat(d),
    open_braces: (d) => "{".repeat(d),
    templates: (d) => "{" + "`${".repeat(d) + "}`".repeat(d) + "}",
    open_templates: (d) => "{" + "`${".repeat(d),
    esm_braces: (d) => "export const a = " + "{".repeat(d) + "}".repeat(d),
    open_esm_braces: (d) => "export const a = " + "{".repeat(d),
    tags_in_attributes: (d) => "<A b={".repeat(d),
    elements: (d) => "<A>".repeat(d) + "</A>".repeat(d),
  };
  for (const [name, shape] of Object.entries(shapes)) {
    it(`reads a tail after 300 nested ${name.replace(/_/g, " ")} as alone, in linear time`, () => {
      const head = shape(300);
      expect(tail_tokens(head, tail)).toEqual(tail_tokens("", tail));
      const more = steps(head + tail.repeat(4)) - steps(head);
      expect(more / (steps(head + tail) - steps(head))).toBeLessThan(4.4);
    });
  }
});

// inputs the fuzz found, kept by name
describe("regressions", () => {
  const tail = "\n\n# Tail\n\nText <A b={c} />\n";

  it("ends an open template literal at a blank line after a backslash (no color past the end, seed 52)", () => {
    for (const head of ["{`\\", "a *${\\<[x`\\", "{'\\"]) {
      expect([head, tail_tokens(head, tail)]).toEqual([head, tail_tokens("", tail)]);
    }
  });

  it("reads lines of escaped backticks in linear time (seeded units, seed 268)", () => {
    const unit = "# \\```js\ntext<!--]";
    const at = (n: number) => steps(unit.repeat(n));
    expect((at(2048) - at(1024)) / (at(512) - at(256))).toBeLessThan(4.4);
  });

  it("reads a blank line in a tag or an expression once (linear time, blank lines in tags)", () => {
    for (const [before, unit, after] of [
      ["<A ", "\n\n  ", "/>"],
      ["{", "\n\n  ", "}"],
      ["export const a = {", "\n\n  b", "}"],
    ]) {
      const run = (n: number) => steps(before + unit.repeat(n) + after);
      expect((run(4096) - run(1024)) / (run(1024) - run(256))).toBeLessThan(4.4);
    }
  });
});
