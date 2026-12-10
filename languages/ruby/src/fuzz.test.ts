import { describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";

// the reads of every input the tokenizer and the passes look at, a count of
// their work: while `counting` is on, core's tokenize gets a stand-in for the
// string that counts each character a member reads. The heredoc pass calls
// tokenize on slices of the input, so those reads are counted too
const counter = vi.hoisted(() => ({ counting: false, reads: 0 }));

vi.mock("@twinkleplop/core", async (original) => {
  const core = await original<typeof import("@twinkleplop/core")>();
  return {
    ...core,
    tokenize: (
      input: string,
      ...rest: Parameters<typeof core.tokenize> extends [string, ...infer R] ? R : never
    ) =>
      core.tokenize(
        counter.counting && typeof input === "string" ? counted(input) : input,
        ...rest,
      ),
  };
});

import { tokenize as core_tokenize } from "@twinkleplop/core";
import { grammar, language, tokenize } from "./index.js";

const read = tokenize();

// a stand-in for `input` that counts each character a member reads. A member
// that is a function it does not know throws with the member's name, so a
// change in how the code reads cannot make the count miss reads
function counted(input: string): string {
  const members: Record<string, unknown> = {
    length: input.length,
    charCodeAt: (index: number) => {
      counter.reads++;
      return input.charCodeAt(index);
    },
    codePointAt: (index: number) => {
      counter.reads++;
      return input.codePointAt(index);
    },
    charAt: (index: number) => {
      counter.reads++;
      return input.charAt(index);
    },
    startsWith: (search: string, from?: number) => {
      counter.reads += search.length;
      return input.startsWith(search, from);
    },
    indexOf: (search: string, from = 0) => {
      const at = input.indexOf(search, from);
      counter.reads += (at < 0 ? input.length : at + search.length) - from;
      return at;
    },
    lastIndexOf: (search: string, from = input.length) => {
      const at = input.lastIndexOf(search, from);
      counter.reads += from - (at < 0 ? 0 : at) + 1;
      return at;
    },
    includes: (search: string, from = 0) => {
      const at = input.indexOf(search, from);
      counter.reads += (at < 0 ? input.length : at + search.length) - from;
      return at >= 0;
    },
    // copies, each counted as read once
    substring: (start: number, end?: number) => {
      const text = input.substring(start, end);
      counter.reads += text.length;
      return text;
    },
    slice: (start?: number, end?: number) => {
      const text = input.slice(start, end);
      counter.reads += text.length;
      return text;
    },
  };
  return new Proxy(members, {
    get(target, key) {
      if (typeof key === "string" && Object.hasOwn(target, key)) return target[key];
      if (typeof key === "string" && /^\d+$/.test(key)) {
        counter.reads++;
        return input[Number(key)];
      }
      const value = Reflect.get(Object(input), key);
      if (typeof key === "symbol" || typeof value !== "function") return value;
      throw new Error(`the input was read through ${key}, which steps does not count`);
    },
  }) as unknown as string;
}

// the reads of the whole pipeline: the grammar, the heredoc pass and the
// names pass
const steps = (input: string) => {
  counter.reads = 0;
  counter.counting = true;
  try {
    read(counted(input));
  } finally {
    counter.counting = false;
  }
  return counter.reads;
};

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
  ...["<<~A", "<<-A", "<<A", "<<~'A'", '<<"A"', "<<`A`", "A", "\nA\n", "  A\n", "<<", "<<~"],
  ...['"', "'", "`", "#{", "}", "{", "(", ")", "[", "]", "|", "%w(", "%q[", "%r{", "%i<", "%("],
  ...["%Q!", "%", "/", "?", "?a", "?\\", ":", ":a", ':"', "::", "a:", '"a":', "a", "A", "b"],
  ...["1", "0x", "1.5e3", "3r", "2i", "_", ".", "&.", "=>", "=", "==", "!", "~", "-", "*", ","],
  ...[";", " ", " ", "  ", "\n", "\n", "\t", "\r\n", "\\", "#", "#@a", "#$", "#@@", "$", "$1"],
  ...[
    "$~",
    "@",
    "@@a",
    "=begin\n",
    "=begin",
    "\n=end\n",
    "=end",
    "\n__END__\n",
    "def ",
    "def self.",
  ],
  ...["class ", "do", "do |a|", "end", "if ", "in ", "defined?", "alias ", "é", "😀", "\ud800"],
  ...["\udc00", "\0"],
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
  .filter((f) => f.endsWith(".rb"))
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
    const type = result.token_types[result.tokens[t]];
    if (start < end || stop <= start || stop > input.length || type === undefined) {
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
      "{".repeat(20000) + "}".repeat(20000),
      '"#{'.repeat(5000) + '}"'.repeat(5000),
      "{ <<~A\n".repeat(400) + "A\n".repeat(400),
      "(".repeat(20000),
      "[".repeat(20000),
      "%w(".repeat(5000),
      "%q(" + "(".repeat(20000),
      "<<~A\n".repeat(5000),
      "f(<<A, " + "<<B, ".repeat(3000) + ")\n" + "A\nB\n".repeat(3000),
      "x = <<~A\n" + "a".repeat(200000),
      '"' + "a".repeat(200000),
      "a".repeat(200000) + ":",
      "A".repeat(200000) + "::B",
      "1".repeat(200000) + "r",
      "# " + "a".repeat(200000),
      "x = /" + "a".repeat(200000),
      "?".repeat(20000),
      ":".repeat(20000),
      "/".repeat(20000),
      "%".repeat(20000),
      "\ud800".repeat(1000) + '"\udc00 #{\ud800}" :\ud800 ?\udc00 <<~\ud800\n\udc00\n\ud800\n',
    ];
    for (const input of inputs) {
      check_tokens(input.slice(0, 20), input);
      expect(decode(render(input))).toBe(input);
    }
  });
});

describe("no color past the end", () => {
  const tail = '\ny = "a #{b}" + %w[c] / 2 # d\nz = <<~E\n  e #{f}\nE\n:g\n';
  const body_pieces = PIECES.filter((p) => !p.includes("\0"));
  const lines = (body: string) => body.split("\n").map((line) => line.replace(/\r$/, ""));
  // what reads as an interpolation or escape in a string that interpolates
  const interpolates = /\\|#[{@$]/;

  // a construct with a random body that does not close it, then the tail: the
  // tail must read as it reads alone. `closes` says when a body ends it early
  const cases: Record<string, [(body: string) => string, (body: string) => boolean]> = {
    double_quoted_strings: [(b) => `x = "${b}"`, (b) => /"/.test(b) || interpolates.test(b)],
    single_quoted_strings: [(b) => `x = '${b}'`, (b) => /['\\]/.test(b)],
    commands: [(b) => `x = \`${b}\``, (b) => /`/.test(b) || interpolates.test(b)],
    regexes: [(b) => `x = /${b}/`, (b) => /\//.test(b) || interpolates.test(b)],
    word_lists: [(b) => `x = %w(${b})`, (b) => /[()\\]/.test(b)],
    bang_strings: [(b) => `x = %Q!${b}!`, (b) => /!/.test(b) || interpolates.test(b)],
    quoted_symbols: [(b) => `x = :"${b}"`, (b) => /"/.test(b) || interpolates.test(b)],
    comments: [(b) => `x = 1 # ${b}`, (b) => /[\n\r]/.test(b)],
    heredocs: [(b) => `x = <<~X\n${b}\nX`, (b) => lines(b).some((l) => l.trimStart() === "X")],
    raw_heredocs: [
      (b) => `x = <<-'X'\n${b}\nX`,
      (b) => lines(b).some((l) => l.trimStart() === "X"),
    ],
    embedded_documents: [
      (b) => `=begin\n${b}\n=end`,
      (b) => lines(b).some((l) => /^=end(\s|$)/.test(l)),
    ],
  };
  for (const [name, [wrap, closes]] of Object.entries(cases)) {
    it(`gives the text after random ${name.replace(/_/g, " ")} back as alone`, () => {
      let checked = 0;
      for (let seed = 1; checked < 400; seed++) {
        const body = generate(random(seed), 1 + (seed % 40), body_pieces);
        if (closes(body)) continue;
        checked++;
        expect(JSON.stringify([seed, body, tail_tokens(wrap(body), tail)])).toEqual(
          JSON.stringify([seed, body, tail_tokens("", tail)]),
        );
      }
    });
  }

  it("ends an unclosed heredoc body, string or literal at the end of the input", () => {
    for (const src of ['x = <<~A\n"b', 'x = "#{<<~A}"\n#{b', "x = %w(a\n", 'x = "a\n#{b']) {
      const types = tokens_of(read(src));
      expect([src, types[types.length - 1][2]]).toEqual([src, src.length]);
    }
  });
});

// as text streams in, the grammar's tokens before stable_end never change and
// stable_end never moves back. The heredoc pass waits for a body's closing
// line, so it may still retype them, as stable_end allows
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
    heredocs: ["", "<<~A\nA\n", ""],
    assigned_heredocs: ["", "x = <<~A\nb\nA\n", ""],
    two_heredocs_a_line: ["", "f(<<A, <<-B)\nA\n  B\n", ""],
    heredocs_in_braces: ["", "{ <<~A\nA\n", ""],
    heredocs_in_interpolation: ["", '"#{<<~A}\n#{x}\nA\n', ""],
    raw_heredocs: ["", "<<~'A'\n#{\nA\n", ""],
    heredocs_with_long_code_after: ["", "<<~A\nA\n" + "b = 1\n".repeat(20), ""],
    unclosed_heredocs: ["", "x = <<~A\n", ""],
    openers_on_one_line: ["", "<<A ", "\n"],
    heredoc_lines: ["<<~A\n", "b\n", "A\n"],
    bare_shifts: ["", "<<", ""],
    open_quoted_ids: ["", '<<~"A', ""],
    quotes: ["", '"', ""],
    interpolations: ["", "#{", ""],
    open_interpolations: ["", '"#{', ""],
    percent_parens: ["", "%(", ""],
    word_lists: ["", "%w[", ""],
    nested_percent: ["%q(", "(", ""],
    parens: ["", "((", ""],
    question_marks: ["", "?", ""],
    colons: ["", ":", ""],
    slashes: ["", "/", ""],
    char_literals: ["", "?a", ""],
    ternaries: ["", "a ? b : c ", ""],
    divisions: ["", "x / ", ""],
    percents: ["", "%", ""],
    labels: ["", "a: ", ""],
    quoted_labels: ["", '"a": ', ""],
    braces: ["", "{", ""],
    block_params: ["", "{ |a, b = 1, c: 2| ", ""],
    do_blocks: ["", "do |a|\n", ""],
    defs: ["", "def ", ""],
    self_defs: ["", "def self.", ""],
    endless_defs: ["", "def a = ", ""],
    embedded_documents: ["", "=begin\n", ""],
    dollars: ["", "$", ""],
    ats: ["", "@", ""],
    hex: ["", "0x", ""],
    underscores: ["", "1_", ""],
    dots: ["", "1.", ""],
    scopes: ["", "::A", ""],
    safe_navigation: ["", "&.", ""],
    quoted_symbols: ["", ':"', ""],
    single_quotes: ["", "'", ""],
    backticks: ["", "`", ""],
    regex_literals: ["", "%r{", ""],
    nested_strings: ["", '#{"', ""],
    long_names: ["", "a", ""],
    long_constants: ["", "A", ""],
    long_strings: ['"', "b ", '"'],
    patterns: ["", "in {a:", ""],
    rescues: ["", "rescue => e\n", ""],
    keyword_methods: ["", "next?", ""],
    aliases: ["", "alias ", ""],
    undefs: ["", "undef ", ""],
    keys_before_strings: ["", 'a "b": ', ""],
    // seed 62 of the seeded units: heredoc openers in ever deeper braces
    braces_heredocs_and_percents: ["", '){A<<"A"%(', ""],
  };
  // the work a run of n more units adds, from n units on to 2n, and from 2n
  // to 4n: twice as much when the work is linear, four times when quadratic.
  // Measured past the first 256 units, where a unit that opens a brace has
  // filled the grammar's 256-frame stack and costs the same from then on
  const growth = (text: (n: number) => string, n: number) => {
    const one = steps(text(n));
    const two = steps(text(2 * n));
    const four = steps(text(4 * n));
    return (four - two) / (two - one);
  };

  for (const [name, [before, unit, after]] of Object.entries(runs)) {
    it(`grows linearly on ${name.replace(/_/g, " ")}`, () => {
      const ratio = growth((n) => before + unit.repeat(n) + after, 1024);
      expect([name, ratio]).toEqual([name, expect.closeTo(2, 0.2)]);
    });
  }

  it("grows linearly on 600 seeded units", () => {
    for (let seed = 1; seed <= 600; seed++) {
      const rand = random(seed);
      const unit = generate(rand, 1 + Math.floor(rand() * 6));
      const ratio = growth((n) => unit.repeat(n), 256);
      expect([seed, unit, ratio < 2.3]).toEqual([seed, unit, true]);
    }
  });

  it("reads a bounded number of times a character on random input", () => {
    for (let seed = 1; seed <= 200; seed++) {
      const input = generate(random(seed), 2000);
      expect([seed, steps(input) / input.length < 40]).toEqual([seed, true]);
    }
  });
});
