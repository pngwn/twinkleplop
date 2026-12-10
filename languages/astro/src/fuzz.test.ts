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
  ...["---", "---\n", "\n---\n", "<script>", "</script>", '<script type="application/json">'],
  ...["<style>", "</style>", '<style lang="scss">', "<title>", "</title>", "<textarea>"],
  ...["<p>", "</p>", "<div", "<Foo", "<Foo.Bar", "</Foo>", "<x-y>", "<br>", "<img/>", "<>", "</>"],
  ...["<a", "<b ", "</a>", "<", "</", ">", "/>", "/", "{", "}", "${", "{...", "{a}"],
  ...[" client:load", " set:html", " class:list", " is:raw", " is:inline", " define:vars"],
  ...[":", "=", '"', "'", "`", " ", " ", "\n", "\t", "\r\n", "\f", "a", "x-y", "lang="],
  ...["<!--", "-->", "--", "<!", "<?", "?>", "<!DOCTYPE html>", "&amp;", "\\", "//", "/*"],
  ...[
    "*/",
    "(",
    ")",
    ",",
    ";",
    "1",
    "=>",
    " < ",
    "<=",
    ".map(",
    "é",
    "😀",
    "\ud800",
    "\udc00",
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
  .filter((f) => f.endsWith(".astro"))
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
      "<div>".repeat(5000) + "{a}" + "</div>".repeat(5000),
      "<p/>" + "{".repeat(5000),
      "<p/>" + "{<a>".repeat(3000),
      "<p/>" + "{a.map(() => <a b={".repeat(2000),
      "<p b={" + "(".repeat(500) + "}>",
      "---\n" + "{[(".repeat(5000),
      "<script>" + "{[(".repeat(500),
      "<style>" + "a{".repeat(20000),
      "<p>{" + "a".repeat(200000) + "}</p>",
      "<p " + 'b="c" '.repeat(20000) + "></p>",
      "\ud800".repeat(1000) + "<p>\udc00{\ud800}</p>",
    ];
    for (const input of inputs) {
      check_tokens(input.slice(0, 20), input);
      expect(decode(render(input))).toBe(input);
    }
  });
});

describe("no color past the end", () => {
  const tail = '\n<p class="a" b={c}>{d}<!-- e --></p>\n<style>f { g: h }</style>\n';

  const body_pieces = PIECES.filter((p) => !p.includes("\0"));
  const cases: Record<string, [(body: string) => string, (body: string) => boolean]> = {
    script_bodies: [(b) => `<p/><script>${b}</script>`, (b) => /<\/script/i.test(b)],
    style_bodies: [(b) => `<p/><style>${b}</style>`, (b) => /<\/style/i.test(b)],
    raw_bodies: [(b) => `<p/><pre is:raw>${b}</pre>`, (b) => /<\/[a-z]/i.test(b)],
    comments: [
      (b) => `<p/><!--${b}-->`,
      (b) => /--!?>/.test(b) || /^-?>/.test(b) || b.endsWith("-"),
    ],
    frontmatter: [(b) => `---\n${b}\n---\n`, (b) => /---|`|\/\*|\\$/.test(b)],
  };
  for (const [name, [wrap, closes]] of Object.entries(cases)) {
    it(`gives the text after random ${name.replace(/_/g, " ")} back as alone`, () => {
      let checked = 0;
      for (let seed = 1; checked < 300; seed++) {
        const body = generate(random(seed), 1 + (seed % 40), body_pieces);
        if (closes(body)) continue;
        checked++;
        const head = wrap(body);
        expect([seed, body, tail_tokens(head, tail)]).toEqual([seed, body, tail_tokens("", tail)]);
      }
    });
  }

  // a region in the template, then the rest of the template
  const rest = '<b c="d">{e}</b><script>f</script>';
  const code = (b: string) => /[{}'"`<]|\/[/*]|\\$/.test(b);
  const regions: Record<string, [(body: string) => string, (body: string) => boolean]> = {
    expressions: [(b) => `{${b}}`, code],
    attribute_expressions: [(b) => `<a x={${b}}>`, code],
    double_quoted_values: [(b) => `<a x="${b}">`, (b) => b.includes('"')],
    single_quoted_values: [(b) => `<a x='${b}'>`, (b) => b.includes("'")],
    template_values: [(b) => `<a x=\`${b}\`>`, (b) => /`|\$\{|\\$/.test(b)],
    // a backtick in a textarea opens a template literal in the compiler
    textareas: [(b) => `<textarea>${b}</textarea>`, (b) => /<\/textarea|[{}`]/i.test(b)],
  };
  for (const [name, [wrap, closes]] of Object.entries(regions)) {
    it(`gives the template after random ${name.replace(/_/g, " ")} back as after a plain one`, () => {
      let checked = 0;
      for (let seed = 1; checked < 300; seed++) {
        const body = generate(random(seed), 1 + (seed % 30), body_pieces);
        if (closes(body)) continue;
        checked++;
        const got = tail_tokens(`<p/>${wrap(body)}`, rest);
        expect([seed, body, got]).toEqual([seed, body, tail_tokens(`<p/>${wrap("a")}`, rest)]);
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
    open_expressions: ["<p/>", "{", ""],
    expressions: ["<p/>", "{a}", ""],
    expressions_with_markup: ["<p/>", "{a.map((b) => <li>{b}</li>)}", ""],
    open_markup_in_expressions: ["<p/>", "{<a>", ""],
    open_double_quoted_values: ["<p/>", '<div a="', ""],
    open_single_quoted_values: ["<p/>", "<div a='", ""],
    open_template_values: ["<p/>", "<div a=`", ""],
    open_attribute_expressions: ["<p/>", "<div a={", ""],
    open_tags: ["<p/>", "<div ", ""],
    open_tags_in_expressions: ["<p/>{", "<div ", ""],
    open_components: ["<p/>", "<Foo.Bar", ""],
    open_declarations: ["<p/>", "<!", ""],
    open_instructions: ["<p/>", "<?", ""],
    open_comments: ["<p/>", "<!--", ""],
    end_tag_starts: ["<p/>", "</", ""],
    end_tag_starts_in_expressions: ["<p/>{", "</", ""],
    bogus_end_tags: ["<p/>", "</'", ""],
    bogus_end_tags_in_expressions: ["<p/>{", "</'", ""],
    lts: ["<p/>", "<", ""],
    lts_in_expressions: ["<p/>{", "<", ""],
    lt_operators: ["<p/>{", "a < b ", "}"],
    lt_texts: ["<p/>{", "a <= b ", "}"],
    comments_in_expressions: ["<p/>{", "<!-- a -->{", ""],
    fragments_in_expressions: ["<p/>{", "<>", ""],
    end_fragments_in_expressions: ["<p/>{", "</>{", ""],
    fences: ["", "---", ""],
    fences_with_text: ["", "a\n---\n", ""],
    initial_text: ["", "a ' \" /* ", ""],
    initial_lts: ["", "<", ""],
    initial_end_tags: ["", "</", ""],
    initial_expressions: ["", "{", ""],
    frontmatter: ["---\n", "const a = '---'; ", "\n---\n"],
    script_end_tag_starts: ["<script>", "</", ""],
    near_script_end_tags: ["<script>", "</scrip", ""],
    raw_end_tag_starts: ["<pre is:raw>", "</", ""],
    title_expressions: ["<title>", "{", ""],
    open_scripts: ["", "<script", ""],
    open_raw_attributes: ["<p/>", "<a is:raw", ""],
    directives: ["<p/><div ", "client:load ", ">"],
    spaces_in_tags: ["<p/><a ", " ", ">"],
    slashes_in_tags: ["<p/><div ", "/ ", ">"],
    lts_in_tags: ["<p/><div ", "<", ">"],
    long_attributes: ["<p/><a ", "b", ">"],
    long_expressions: ["<p/>{", "c + ", "}"],
    long_text: ["<p>", "a ", "</p>"],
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

  it("grows linearly on 1500 seeded units", () => {
    for (let seed = 1; seed <= 1500; seed++) {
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

// markup inside expressions and braces in code nest on the state stack, which
// grows with them
describe("deep nesting", () => {
  const tail = '\n<p class="a" b={c}>{d.map((e) => <i>{e}</i>)}</p><script>f</script>\n'.repeat(40);
  const shapes: Record<string, (depth: number) => string> = {
    elements: (d) => "<p/>" + "<div>".repeat(d) + "</div>".repeat(d),
    open_elements: (d) => "<p/>" + "<div>".repeat(d),
    brackets_in_expressions: (d) => "<p/>{" + "(".repeat(d) + ")".repeat(d) + "}",
    braces_in_expressions: (d) => "<p/>{" + "{".repeat(d) + "}".repeat(d) + "}",
    markup_in_expressions: (d) => "<p/>" + "{<a>".repeat(d) + "</a>}".repeat(d),
    attribute_expressions: (d) => "<p/>" + "{<a b={".repeat(d) + "}>}".repeat(d),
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

// inputs the checks above once failed on, each named for what broke
describe("regressions", () => {
  // more than 256 open braces dropped states off a stack of fixed size, so
  // later pops landed in the first state, whose look-aheads read on to the
  // end of the input again and again
  const units: Record<string, string> = {
    open_braces_before_declarations: "<? define:vars${",
    open_braces_before_tags_with_no_end: "\r\n${{...--<b ",
    open_braces_after_components: "<Foo ){...",
    open_attribute_expressions: "<div a={",
  };
  for (const [name, unit] of Object.entries(units)) {
    it(`grows linearly on ${name.replace(/_/g, " ")}`, () => {
      const one = steps(unit.repeat(512));
      expect(steps(unit.repeat(4096)) / one).toBeLessThan(8.4);
    });
  }
});
