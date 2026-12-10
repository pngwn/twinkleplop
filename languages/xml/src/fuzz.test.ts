import { describe, expect, it } from "vitest";
import { tokenize as core_tokenize } from "@twinkleplop/core";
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
  ...["<", "</", ">", "/>", "<a", "<a:b", "</a>", "</a:b>", "<?", "?>", "<?xml", "<!", "<!--"],
  ...["-->", "--", "-", "<![CDATA[", "]]>", "]", "]]", "[", "<!DOCTYPE", "<!DOCTYPE a ["],
  ...["<!ELEMENT", "<!ATTLIST", "<!ENTITY", "<!NOTATION", "%", "%a;", "&", "&amp;", "&#"],
  ...["&#x", "#", ";", "x", "1", "F", "a", "b:c", ":", "xmlns", "xmlns:a", "=", '"', "'"],
  ...[" ", " ", "\n", "\t", "\r\n", "PUBLIC", "SYSTEM", "NDATA", "#PCDATA", "#REQUIRED", "CDATA"],
  ...["ID", "EMPTY", "ANY", "(", ")", "|", ",", "*", "?", "+", ".", "-", "_", "é", "名"],
  ...["😀", "\ud800", "\udc00", "\0", "·", "‿"],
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
  .filter((f) => f.endsWith(".xml"))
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
      "<a>".repeat(20000) + "</a>".repeat(20000),
      "<a:b c:d='e'>".repeat(5000),
      "<".repeat(20000),
      "&".repeat(20000),
      "<!--".repeat(5000),
      "<![CDATA[".repeat(3000),
      "<?a ".repeat(5000),
      "<!DOCTYPE a [" + "<!ELEMENT b (".repeat(3000),
      "<!DOCTYPE a [" + "(".repeat(20000),
      "<a b='" + "c".repeat(200000) + "'>",
      "<" + "a".repeat(200000) + ":" + "b".repeat(200000) + ">",
      "<a " + 'b="c" '.repeat(20000) + "/>",
      "\ud800".repeat(1000) + "<\udc00 \ud800='\udc00'>&\ud800;</\udc00>",
    ];
    for (const input of inputs) {
      check_tokens(input.slice(0, 20), input);
      expect(decode(render(input))).toBe(input);
    }
  });
});

// where each kind of markup starts and ends, written straight from the spec
// with indexOf and loops: the grammar's states and the prefix pass must give
// the same type to every character. No DOCTYPE: its subset is checked by the
// tests in grammar.test.ts
const NCNAME_START = /[A-Za-z_À-ÖØ-öø-˿Ͱ-ͽͿ-῿‌‍⁰-↏Ⰰ-⿯、-󯰀-\udfff豈-﷏ﷰ-�]/;
const NCNAME_CHAR = /[-.0-9·̀-ͯ‿⁀]/;
const is_start = (c: string | undefined) => c !== undefined && (c === ":" || NCNAME_START.test(c));
const is_ncname = (c: string | undefined) =>
  c !== undefined && (NCNAME_START.test(c) || NCNAME_CHAR.test(c));
const is_name = (c: string | undefined) => c === ":" || is_ncname(c);
const is_ws = (c: string | undefined) => c === " " || c === "\t" || c === "\n" || c === "\r";

function reference(input: string) {
  const types = new Array<string>(input.length).fill("");
  const n = input.length;
  const mark = (from: number, to: number, type: string) => {
    for (let k = from; k < to; k++) types[k] = type;
  };
  const run = (from: number, ok: (c: string | undefined) => boolean) => {
    let k = from;
    while (k < n && ok(input[k])) k++;
    return k;
  };
  const qname = (from: number, local: string) => {
    const end = run(from, is_ncname);
    if (input[end] !== ":") {
      mark(from, end, local);
      return end;
    }
    mark(from, end, "namespace");
    mark(end, end + 1, "punctuation");
    const stop = run(end + 1, is_name);
    mark(end + 1, stop, local);
    return stop;
  };
  const reference_at = (from: number) => {
    let k = run(from + 1, (c) => c === "#" || is_name(c));
    if (input[k] === ";") k++;
    mark(from, k, "entity");
    return k;
  };
  let i = 0;
  while (i < n) {
    if (input.startsWith("<!--", i)) {
      const end = input.indexOf("-->", i + 4);
      const stop = end < 0 ? n : end + 3;
      mark(i, stop, "comment");
      i = stop;
    } else if (input.startsWith("<![CDATA[", i)) {
      mark(i, i + 9, "punctuation");
      const end = input.indexOf("]]>", i + 9);
      mark(i + 9, end < 0 ? n : end, "string");
      if (end < 0) break;
      mark(end, end + 3, "punctuation");
      i = end + 3;
    } else if (input.startsWith("<!", i)) {
      mark(i, i + 2, "punctuation");
      i += 2;
    } else if (input.startsWith("<?", i)) {
      mark(i, i + 2, "punctuation");
      i += 2;
      if (is_start(input[i])) {
        const end = run(i, is_name);
        mark(i, end, "tag_name");
        i = end;
      }
      while (i < n && !input.startsWith("?>", i)) {
        const c = input[i];
        if (is_start(c)) {
          const end = run(i, is_name);
          mark(i, end, "attr_name");
          i = end;
        } else if (c === "=") mark(i, ++i, "operator");
        else if (c === '"' || c === "'") {
          let end = i + 1;
          while (end < n && input[end] !== c && !input.startsWith("?>", end)) end++;
          if (input[end] === c) end++;
          mark(i, end, "string");
          i = end;
        } else i++;
      }
      if (i < n) mark(i, (i += 2), "punctuation");
    } else if (input.startsWith("</", i)) {
      mark(i, i + 2, "punctuation");
      i += 2;
      if (is_start(input[i])) i = qname(i, "tag_name");
      while (i < n && input[i] !== ">" && input[i] !== "<") i++;
      if (input[i] === ">") mark(i, ++i, "punctuation");
    } else if (input[i] === "<") {
      mark(i, ++i, "punctuation");
      if (!is_start(input[i])) continue;
      i = qname(i, "tag_name");
      tag: while (i < n) {
        const c = input[i];
        if (c === "<") break;
        if (c === ">") {
          mark(i, ++i, "punctuation");
          break;
        }
        if (input.startsWith("/>", i)) {
          mark(i, (i += 2), "punctuation");
          break;
        }
        if (!is_start(c)) {
          i++;
          continue;
        }
        i = run(qname(i, "attr_name"), is_ws);
        if (input[i] !== "=") continue;
        mark(i, ++i, "operator");
        i = run(i, is_ws);
        const quote = input[i];
        if (quote !== '"' && quote !== "'") continue;
        mark(i, ++i, "string");
        while (i < n) {
          if (input[i] === quote) {
            mark(i, ++i, "string");
            continue tag;
          }
          if (input[i] === "<") break tag;
          if (input[i] === "&") i = reference_at(i);
          else mark(i, ++i, "string");
        }
      }
    } else if (input[i] === "&") i = reference_at(i);
    else i++;
  }
  return types;
}

const types_of = (input: string) => {
  const types = new Array<string>(input.length).fill("");
  for (const [type, start, end] of tokens_of(read(input))) {
    for (let k = start as number; k < (end as number); k++) types[k] = type as string;
  }
  return types;
};

describe("the reference reader", () => {
  const pieces = PIECES.filter((piece) => !/DOCTYPE|<!E|<!A|<!N/.test(piece));
  it("gives every character the same type, on 4000 seeded inputs", () => {
    for (let seed = 1; seed <= 4000; seed++) {
      const input = generate(random(seed), 1 + (seed % 60), pieces);
      expect([seed, input, types_of(input)]).toEqual([seed, input, reference(input)]);
    }
  });

  it("does the same on mutated fixtures with no DOCTYPE", () => {
    const fixtures = FIXTURES.filter((fixture) => !fixture.includes("<!DOCTYPE"));
    for (let seed = 1; seed <= 600; seed++) {
      const input = mutate(random(seed), fixtures[seed % fixtures.length]).replace(
        /<!DOCTYPE|<!E|<!A|<!N/g,
        "",
      );
      expect([seed, input, types_of(input)]).toEqual([seed, input, reference(input)]);
    }
  });
});

describe("no color past the end", () => {
  const tail = '\n<a:b c="d">e &amp; f<![CDATA[g]]><!-- h --><?i j="k"?></a:b>\n';
  const body_pieces = PIECES.filter((p) => !p.includes("\0"));

  // a construct with a random body that does not close it, then the tail: the
  // tail must read as it reads alone. `closes` says when a body ends it early
  const cases: Record<string, [(body: string) => string, (body: string) => boolean]> = {
    start_tags: [(b) => `<x ${b}>`, (b) => /[<>]/.test(b)],
    end_tags: [(b) => `</x${b}>`, (b) => /[<>]/.test(b)],
    double_quoted_values: [(b) => `<x y="${b}">`, (b) => /["<]/.test(b)],
    single_quoted_values: [(b) => `<x y='${b}'>`, (b) => /['<]/.test(b)],
    comments: [(b) => `<!--${b}-->`, (b) => /-->/.test(b) || /^-?>/.test(b) || b.endsWith("-")],
    cdata: [(b) => `<![CDATA[${b}]]>`, (b) => /]]>/.test(b) || b.endsWith("]")],
    instructions: [(b) => `<?x ${b}?>`, (b) => /\?>/.test(b) || b.endsWith("?")],
    doctypes: [(b) => `<!DOCTYPE x ${b}>`, (b) => /[<>["']/.test(b)],
    subsets: [(b) => `<!DOCTYPE x [${b}]>`, (b) => /[<\]"'%]/.test(b)],
    declarations: [(b) => `<!DOCTYPE x [<!ATTLIST x ${b}>]>`, (b) => /[<>\]"'%(]/.test(b)],
    entity_values: [(b) => `<!DOCTYPE x [<!ENTITY x "${b}">]>`, (b) => /["&%]/.test(b)],
  };
  for (const [name, [wrap, closes]] of Object.entries(cases)) {
    it(`gives the text after random ${name.replace(/_/g, " ")} back as alone`, () => {
      let checked = 0;
      for (let seed = 1; checked < 400; seed++) {
        const body = generate(random(seed), 1 + (seed % 40), body_pieces);
        if (closes(body)) continue;
        checked++;
        expect([seed, body, tail_tokens(wrap(body), tail)]).toEqual([
          seed,
          body,
          tail_tokens("", tail),
        ]);
      }
    });
  }

  // unfinished constructs that end where the parser stops: the tail after them
  // reads as alone, since it starts with markup
  const unfinished: Record<string, string> = {
    start_tag: "<a b='c' d",
    attribute_value: '<a b="c d',
    end_tag: "</a b",
    doctype: '<!DOCTYPE a PUBLIC "b"',
    subset: "<!DOCTYPE a [ <!ENTITY b 'c'>",
    declaration: "<!DOCTYPE a [ <!ELEMENT b (c, (d",
    attlist: "<!DOCTYPE a [ <!ATTLIST b c (d|e",
  };
  for (const [name, head] of Object.entries(unfinished)) {
    it(`ends an unfinished ${name.replace(/_/g, " ")} at the next markup`, () => {
      const markup = tail.slice(1);
      expect(tail_tokens(head + "\n", markup)).toEqual(tail_tokens("", markup));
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
    lts: ["", "<", ""],
    end_tag_starts: ["", "</", ""],
    open_tags: ["", "<a", ""],
    open_prefixed_tags: ["", "<a:", ""],
    long_names: ["<", "a", ">"],
    long_prefixes: ["<", "a", ":b>"],
    long_attribute_names: ["<a ", "b", "='c'>"],
    long_prefixed_attribute_names: ["<a ", "b", ":c='d'>"],
    attributes: ["<a ", 'b="c" ', ">"],
    prefixed_attributes: ["<a ", "b:c='d' ", ">"],
    attribute_names: ["<a ", "b ", ">"],
    colons: ["<", ":", ">"],
    open_values: ["", '<a b="', ""],
    values: ['<a b="', "c ", '">'],
    references_in_values: ['<a b="', "&amp;", '">'],
    ampersands: ["", "&", ""],
    open_references: ["", "&a", ""],
    references: ["", "&#x1F;", ""],
    comments: ["", "<!--", ""],
    comment_bodies: ["<!--", "- ", "-->"],
    cdata: ["", "<![CDATA[", ""],
    cdata_bodies: ["<![CDATA[", "] ", "]]>"],
    instructions: ["", "<?", ""],
    instruction_words: ["<?a ", "b ", "?>"],
    open_instruction_strings: ["<?a ", "'", "?>"],
    bangs: ["", "<!", ""],
    doctypes: ["", "<!DOCTYPE", ""],
    doctype_names: ["<!DOCTYPE ", "a ", ">"],
    subsets: ["", "<!DOCTYPE a [", ""],
    declarations: ["<!DOCTYPE a [", "<!", "]>"],
    element_declarations: ["<!DOCTYPE a [", "<!ELEMENT a (b|c)*>", "]>"],
    attlists: ["<!DOCTYPE a [", '<!ATTLIST a b (c|d) "c">', "]>"],
    open_groups: ["<!DOCTYPE a [<!ELEMENT a ", "(", "]>"],
    open_enumerations: ["<!DOCTYPE a [<!ATTLIST a b ", "(", "]>"],
    parameter_references: ["<!DOCTYPE a [", "%a;", "]>"],
    percents: ["<!DOCTYPE a [<!ENTITY ", "%", "]>"],
    keywords: ["<!DOCTYPE a [<!ATTLIST a b ", "ID ", "]>"],
    near_keywords: ["<!DOCTYPE a [<!ATTLIST a b ", "IDREFSX ", "]>"],
    hashes: ["<!DOCTYPE a [<!ATTLIST a b CDATA ", "#", "]>"],
    long_text: ["<a>", "b ", "</a>"],
    elements: ["", "<a>b</a>", ""],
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
      expect([seed, steps(input) / input.length < 24]).toEqual([seed, true]);
    }
  });
});
