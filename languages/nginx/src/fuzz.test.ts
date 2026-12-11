import { describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";

// the reads of every input the tokenizer looks at, a count of its work:
// while `counting` is on, core's tokenize gets a stand-in for the string
// that counts each character a member reads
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

const B = "\\";
const LONE_HIGH = String.fromCharCode(0xd800);
const LONE_LOW = String.fromCharCode(0xdc00);

const PIECES = [
  ...[
    ";",
    "{",
    "}",
    " ",
    " ",
    "\t",
    "\n",
    "\n",
    "\r\n",
    "#",
    "# c",
    B,
    `${B};`,
    `${B}"`,
    `${B}${B}`,
  ],
  ...[`${B}\n`, '"', "'", '"a"', "'b'", "$", "$a", "${", "${a}", "$1", "$$", "(", ")", "=", "!="],
  ...["~", "~*", "!~*", "^~", "-f", "!-e", "@", "*", "%", ".", "/", "a", "x_y", "0", "10m", "1.5k"],
  ...[
    "on",
    "off",
    "o",
    "server ",
    "location ",
    "if ",
    "rewrite ",
    "map ",
    "geo ",
    "types ",
    "split_clients ",
  ],
  ...[
    "charset_map ",
    "listen ",
    "include ",
    "default ",
    "hostnames",
    "content_by_lua_block ",
    "_by_lua_block",
  ],
  ...[
    "--",
    "--[[",
    "[[",
    "]]",
    "[=[",
    "]=]",
    "--[==[",
    "]==]",
    "é",
    "😀",
    LONE_HIGH,
    LONE_LOW,
    "\0",
  ],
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
  .filter((f) => f.endsWith(".conf"))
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

  it("ends every input of two pieces, in a statement, an if, a map and a Lua block", () => {
    for (const a of PIECES) {
      for (const b of PIECES) {
        check_tokens(JSON.stringify([a, b]), a + b);
        check_tokens(JSON.stringify(["x ", a, b]), `x ${a}${b}`);
        check_tokens(JSON.stringify(["if (", a, b]), `if (${a}${b}`);
        check_tokens(JSON.stringify(["map ", a, b]), `map $a $b {\n${a}${b}`);
        check_tokens(JSON.stringify(["lua ", a, b]), `content_by_lua_block {${a}${b}`);
      }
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
      "a {".repeat(20000),
      "a {".repeat(20000) + "}".repeat(20000),
      "content_by_lua_block {" + "{".repeat(20000),
      "content_by_lua_block {" + "{".repeat(20000) + "}".repeat(20001) + "\nlisten 80;",
      "content_by_lua_block {" + "[[".repeat(20000),
      "if (" + "(".repeat(20000) + ")".repeat(20000) + " {}",
      "if ($a ~ " + ")".repeat(20000) + " {}",
      "}".repeat(20000),
      ";".repeat(20000),
      '"'.repeat(20001),
      "'".repeat(20001),
      `a ${B}"`.repeat(20000),
      `${B}`.repeat(20001),
      `${B}\n`.repeat(20000),
      "a " + "b".repeat(200000) + ";",
      "a".repeat(200000) + " b;",
      'a "' + "b".repeat(200000),
      "# " + "a".repeat(200000),
      " ".repeat(200000) + "x;",
      "a " + "$".repeat(200000),
      "a " + "${".repeat(100000),
      "a " + "1".repeat(200000),
      "map $a $b {" + " k v;".repeat(40000),
      "location " + "~".repeat(200000),
      LONE_HIGH.repeat(1000) + ` ${LONE_LOW} "${LONE_HIGH}" $${LONE_LOW};\n# ${LONE_HIGH}`,
    ];
    for (const input of inputs) {
      check_tokens(input.slice(0, 20), input);
      expect(decode(render(input))).toBe(input);
    }
  });
});

describe("no color past the end", () => {
  // statements that read the same after any construct that has ended. Without quotes, since
  // a quote left open before them would rightly run on to the next quote
  const tail =
    ";\nlisten 80;\nlocation ~ \\.php$ { return 403; }\n# c\nset $a b;\nmap $a $b { default 1; }\n";
  // the constructs here end at the end of their line or at the next `;`
  const one_line = PIECES.filter(
    (p) =>
      !/[\n\r]/.test(p) &&
      !/map |geo |types |split_clients |charset_map |_by_lua_block|^[{}]$/.test(p) &&
      p !== LONE_HIGH &&
      p !== LONE_LOW &&
      p !== "\0",
  );
  const no_braces = one_line.filter((p) => !/[{}[\]]/.test(p));

  // a construct with a random body on one line, then the tail: the tail must read as it reads
  // alone
  // a blank ends each body, so that a `\\` at its end does not join the next line to it
  const cases: Record<string, [(body: string) => string, string[]]> = {
    statements: [(b) => `x ${b} \n`, one_line],
    names: [(b) => `${b} \n`, one_line],
    comments: [(b) => `x # ${b}\n`, PIECES.filter((p) => !/[\n\r]/.test(p))],
    unclosed_strings: [(b) => `x "${b.replace(/"/g, "")} \n`, one_line],
    unclosed_single_quotes: [(b) => `x '${b.replace(/'/g, "")} \n`, one_line],
    if_conditions: [(b) => `if (${b} \n`, one_line],
    locations: [(b) => `location ${b} \n`, one_line],
    rewrites: [(b) => `rewrite ${b} \n`, one_line],
    map_bodies: [(b) => `map $a $b {\n${b} \n}\n`, one_line],
    lua_blocks: [(b) => `content_by_lua_block {\n${b} \n}\n`, no_braces],
  };
  for (const [name, [wrap, pieces]] of Object.entries(cases)) {
    it(`gives the text after random ${name.replace(/_/g, " ")} back as alone`, () => {
      for (let seed = 1; seed <= 400; seed++) {
        const body = generate(random(seed), 1 + (seed % 40), pieces);
        expect(JSON.stringify([seed, body, tail_tokens(wrap(body), tail)])).toEqual(
          JSON.stringify([seed, body, tail_tokens("", tail)]),
        );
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
    directives: ["", "proxy_set_header Host $http_host;\n", ""],
    blocks: ["", "server { listen 80; }\n", ""],
    open_blocks: ["", "a {", ""],
    closers: ["", "}", ""],
    semicolons: ["", ";", ""],
    words: ["a ", "b ", ""],
    words_without_an_end: ["", "a ", ""],
    names: ["", "location_x;", ""],
    escapes: ["a ", "\;", ""],
    backslashes: ["", "\\", ""],
    escaped_quotes: ["a ", '\\"', ""],
    escaped_quote_words: ["", 'a \\"', ""],
    quotes: ["", '"', ""],
    single_quotes: ["", "'", ""],
    open_strings: ["", 'a "b\n', ""],
    strings: ["", 'a "b $c \\" d";\n', ""],
    strings_over_lines: ['a "', "b\n", '";'],
    variables: ["a ", "$x", ""],
    open_variables: ["a ", "${", ""],
    dollars: ["a ", "$", ""],
    numbers: ["a ", "10m ", ""],
    number_words: ["a ", "1", ""],
    digit_words: ["a ", "1x ", ""],
    booleans: ["a ", "on ", ""],
    o_words: ["a ", "o", ""],
    comments: ["", "# a \\\n", ""],
    hashes: ["", "#", ""],
    locations: ["", "location ~* \\.(a|b)$ { }\n", ""],
    location_modifiers: ["location ", "~", ""],
    ifs: ["", "if ($a ~ ^/(x)) { return 403; }\n", ""],
    open_ifs: ["", "if (", ""],
    if_parens: ["if ($a ~ ", ")", ""],
    if_parens_with_blanks: ["if ($a ~ ", ") ", ""],
    if_parens_with_comments: ["if ($a ~ ", ")\n# c\n", ""],
    if_parens_in_strings: ["if ($a = ", '"x") ', ""],
    operators: ["if ($a ", "= ", ""],
    rewrites: ["", "rewrite ^/(.*)$ /$1 last;\n", ""],
    maps: ["", "map $a $b { default 0; ~x 1; }\n", ""],
    map_entries: ["map $a $b {\n", "default.example.com 1;\n", ""],
    map_keys: ["map $a $b {\n", "d ", ""],
    lua_blocks: ["", "content_by_lua_block { local t = {1} }\n", ""],
    lua_braces: ["content_by_lua_block {", "{}", "}"],
    lua_open_braces: ["content_by_lua_block {", "{", ""],
    lua_strings: ["content_by_lua_block {", '"}"', "}"],
    lua_open_strings: ["content_by_lua_block {", '"\\"', "}"],
    lua_comments: ["content_by_lua_block {", "-- }\n", "}"],
    lua_long_brackets: ["content_by_lua_block {", "[==[ } ]==]", "}"],
    lua_open_long_brackets: ["content_by_lua_block {", "[[", ""],
    lua_names: ["", "x_by_lua_bloc", ""],
    newlines: ["", "\n", ""],
    escaped_dollars: ["a ", "\\$x\\${y}\\$", ";"],
  };
  // the work a run of n more units adds, from n units on to 2n, and from 2n
  // to 4n: twice as much when the work is linear, four times when quadratic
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
