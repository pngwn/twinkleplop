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
  ...['"', '"""', '""""', "'", "@", '@"', '$"', '$@"', '@$"', '$$"""', '$$$"""', B, `${B}u`],
  ...[`${B}x4`, `${B}U`, `${B}n`, '""', "{", "{{", "{{{", "}", "}}", ")", "(", "[", "]", ";"],
  ...[",", ":", "::", "<", ">", "<=", ">=", ">>", "&&", "?", "?.", "??=", "!", "=>", "..", "^"],
  ...[".", "=", "==", "+", "-", "*", "/", "%", "|", "~", "&", "a", "A", "Foo", "x1", "_", "@x"],
  ...["0", "1", "0x", "0b", "1_", "1.", ".5", "e", "m", "L", "u8", " ", " ", "  ", "\n", "\n"],
  ...["\t", "\r\n", "\f", "//", "///", "////", "/*", "*/", "#", "#if ", "#region ", "#endif"],
  ...["<summary>", "</c>", '<param name="', "[A]", "[assembly: ", "class ", "var ", "new ", "get"],
  ...[
    "set",
    "value",
    "init ",
    "async ",
    "await ",
    "record ",
    "where ",
    "from ",
    "x in ",
    "select ",
  ],
  ...["with ", "when ", "is ", "not ", "and ", "or ", "nameof", "global", "dynamic ", "file "],
  ...["required ", "é", "😀", "√", LONE_HIGH, LONE_LOW, "\0"],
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
  .filter((f) => f.endsWith(".cs"))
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

  it("ends every input of two pieces and of three pieces after a word", () => {
    for (const a of PIECES) {
      for (const b of PIECES) {
        check_tokens(JSON.stringify([a, b]), a + b);
        check_tokens(JSON.stringify(["x ", a, b]), `x ${a}${b}`);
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
      "{".repeat(20000) + "}".repeat(20000),
      "}".repeat(20000),
      "(".repeat(20000),
      "[".repeat(20000),
      "<".repeat(20000),
      "a<".repeat(20000),
      "List<".repeat(5000) + ">".repeat(5000),
      '$"{'.repeat(20000),
      '$"{'.repeat(20000) + '}"'.repeat(20000),
      '$@"{'.repeat(20000),
      '$$"""{{'.repeat(20000),
      '$"{('.repeat(20000),
      "set {".repeat(20000),
      "set {".repeat(20000) + "}".repeat(20000),
      "set => ".repeat(20000),
      "from a in (".repeat(20000),
      "[A(".repeat(20000),
      "/*".repeat(20000),
      "/*".repeat(20000) + "*/".repeat(20000),
      "@".repeat(20000),
      "#".repeat(20000),
      "$".repeat(20000) + '"',
      '"'.repeat(20001),
      "'".repeat(20001),
      '"""'.repeat(5000),
      '$$"""'.repeat(5000),
      '"' + "a".repeat(200000),
      '@"' + "a".repeat(200000),
      '"""\n' + "a".repeat(200000),
      "// " + "a".repeat(200000),
      "/// <" + "a".repeat(200000),
      "/* " + "a".repeat(200000),
      "a".repeat(200000) + "(",
      "A".repeat(200000) + " a",
      "1".repeat(200000) + ".",
      " ".repeat(200000) + "x",
      "get" + " ".repeat(200000) + "{",
      "var" + " ".repeat(200000) + "x",
      "List<" + "a, ".repeat(50000),
      "[A(" + "a, ".repeat(50000),
      "f(" + "a, ".repeat(50000),
      "#if " + "A && ".repeat(50000),
      LONE_HIGH.repeat(1000) + '"' + LONE_LOW + `" '${LONE_HIGH}' @${LONE_LOW} $"{${LONE_HIGH}}"`,
    ];
    for (const input of inputs) {
      check_tokens(input.slice(0, 20), input);
      expect(decode(render(input))).toBe(input);
    }
  });
});

describe("no color past the end", () => {
  const tail =
    '\nvar y = F("a\\tb {c}") + $"d {e(f)} {g:N2}" + @"h""i" + 0x1F; // j\n' +
    "List<string> z = new() { [Key] = 1 };\n" +
    "/* k */ [Obsolete] int W { get; set { w = value; } }\nvar q = from a in b select a;\n";
  const body_pieces = PIECES.filter((p) => p !== "\0");
  // a string, char, comment, name or directive opener: these run on past a
  // closer of code
  const opens_literal = /["'@#$]|\/|`/;
  // code that may run on past a closer: an unclosed bracket, or a literal
  const opens_code = (b: string) => opens_literal.test(b) || /[()[\]{}]/.test(b) || /\\/.test(b);
  // words that start a context that ends only at its own closer
  const opens_context = (b: string) => opens_code(b) || /set|init|from|where|get|value/.test(b);

  // a construct with a random body that does not close it, then its closer
  // and the tail: the tail must read as it reads alone. `closes` says when a
  // body ends the construct early
  const cases: Record<string, [(body: string) => string, (body: string) => boolean]> = {
    strings: [(b) => `x = "${b}"`, (b) => /["\\\n\r]/.test(b)],
    unclosed_strings: [(b) => `x = "${b}`, (b) => /["\\\n\r]/.test(b)],
    chars: [(b) => `x = '${b}'`, (b) => /['\\\n\r]/.test(b)],
    verbatim_strings: [(b) => `x = @"${b}"`, (b) => /"/.test(b)],
    raw_strings: [(b) => `x = """\n${b}\n"""`, (b) => /"""/.test(b) || /"$/.test(b)],
    one_line_raw_strings: [
      (b) => `x = """${b}"""`,
      (b) => /"""|[\n\r]/.test(b) || /^\s*$/.test(b) || /^[ \t\f]*["\n\r]/.test(b) || /"$/.test(b),
    ],
    holes: [(b) => `x = $"{${b}}"`, (b) => opens_context(b) || /[:\n\r]/.test(b)],
    verbatim_holes: [(b) => `x = $@"{${b}}"`, (b) => opens_context(b) || /:/.test(b)],
    raw_holes: [(b) => `x = $$"""{{${b}}}"""`, (b) => opens_context(b) || /:/.test(b)],
    block_comments: [(b) => `/* ${b}*/`, (b) => /\*\//.test(b) || /[*]$/.test(b)],
    line_comments: [(b) => `x(); // ${b}`, (b) => /[\n\r]/.test(b)],
    doc_comments: [(b) => `/// ${b}`, (b) => /[\n\r]/.test(b)],
    generic_arguments: [(b) => `List<${b}> m = m`, opens_context],
    attributes: [(b) => `[A(${b})]\nvoid F() { }`, opens_context],
    accessors: [(b) => `int X { set { ${b} } }`, opens_context],
    queries: [(b) => `var q = from a in b select ${b};`, (b) => opens_context(b) || /;/.test(b)],
    directives: [(b) => `#if ${b}\n#endif`, (b) => /[\n\r]/.test(b)],
  };
  for (const [name, [wrap, closes]] of Object.entries(cases)) {
    it(`gives the text after random ${name.replace(/_/g, " ")} back as alone`, () => {
      let checked = 0;
      for (let seed = 1; checked < 400; seed++) {
        const body = generate(random(seed), 1 + (seed % 40), body_pieces);
        if (closes(body)) continue;
        checked++;
        expect(JSON.stringify([seed, body, tail_tokens(wrap(body) + ";", tail)])).toEqual(
          JSON.stringify([seed, body, tail_tokens(";", tail)]),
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
    less_thans: ["", "<", ""],
    names_and_less_thans: ["", "a<", ""],
    open_generics: ["", "List<", ""],
    closed_generics: ["", "Dictionary<string, List<int>> m = x;\n", ""],
    generic_calls: ["", "Make<int>() ", ""],
    generics_without_a_close: ["List<", "a, ", ""],
    nested_too_deep: ["", "A<B<C<D<E<F<G<H<I<", ""],
    brackets_in_generics: ["", "a<(", ""],
    attribute_brackets_in_generics: ["", "a<[A(", ""],
    comparisons: ["", "a < b && c > d;\n", ""],
    names: ["", "a ", ""],
    declarations: ["", "Foo bar ", ""],
    nullable_declarations: ["", "Foo? ", ""],
    array_declarations: ["", "Foo[] ", ""],
    open_arrays: ["", "Foo[", ""],
    calls: ["", "a(", ""],
    long_names: ["", "a", ""],
    long_types: ["", "A", ""],
    spaces_after_a_name: ["a", " ", "("],
    lambdas: ["f(", "x => x, ", ")"],
    words_after_an_open_call: ["f(", "a ", ""],
    words_after_commas: ["", ", a", ""],
    contextual_words: ["", "var ", ""],
    async_words: ["", "async ", ""],
    await_words: ["", "await ", ""],
    pattern_words: ["", "is not ", ""],
    modifiers_and_spaces: ["partial", " ", "class"],
    accessors: ["", "get ", ""],
    accessor_semicolons: ["", "set; ", ""],
    accessor_bodies: ["", "set { ", ""],
    accessor_arrows: ["", "set => ", ""],
    withs: ["", "with ", ""],
    wheres: ["", "where T ", ""],
    froms: ["", "from a ", ""],
    queries: ["", "from a in b ", ""],
    dots: ["", "a.", ""],
    optional_chains: ["", "a?.", ""],
    at_names: ["", "@a", ""],
    quotes: ["", '"', ""],
    chars: ["", "'", ""],
    verbatims: ["", '@"', ""],
    raw_quotes: ["", '"""', ""],
    raw_interpolations: ["", '$$"""', ""],
    holes: ['$"', "{", ""],
    raw_holes: ['$$"""', "{{", ""],
    brace_runs: ['$$"""', "{{{", ""],
    escapes: ['"', `${B}u`, '"'],
    line_comments: ["", "//", ""],
    doc_comments: ["", "/// <a ", ""],
    doc_tags: ["///", " <", ""],
    block_comments: ["", "/*", ""],
    closed_block_comments: ["", "/* a */", ""],
    directives: ["", "#if A\n", ""],
    attributes: ["", "[A]\n", ""],
    generic_attributes: ["", "[N.A<List<int>, B>(1), C<D>]\n", ""],
    open_attributes: ["", "[A(", ""],
    attributes_after_commas: ["f(", "[A(x), ", ""],
    attribute_strings: ["", '[A("', ""],
    index_initializers: ["", "\n[A] = 1,", ""],
    numbers: ["", "1", ""],
    floats: ["", "1.5e3f ", ""],
    hex: ["", "0xFFL ", ""],
    dot_numbers: ["", "1.", ""],
    ranges: ["", "1..", ""],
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
