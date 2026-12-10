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
  ...["<template>", "</template>", "<template lang=pug>", "<template #a>", "<script>"],
  ...["</script>", '<script setup lang="ts">', "<style>", "</style>", "<style scoped>"],
  ...["<i18n>", "</i18n>", "<docs>", "<x-y>", "</x-y>", "<textarea>", "</textarea>"],
  ...["<title>", "</TITLE>", "<a", "<b ", "</a>", "<", "</", ">", "/>", "/", "{{", "}}"],
  ...["{", "}", "v-if", "v-for", "v-on", "v-", "v-bind:", "v-slot", ":", "@", "#", "."],
  ...["[", "]", "=", '"', "'", "`", " in ", " of ", "in", "of", " ", " ", "\n", "\t"],
  ...["\r\n", "\f", "a", "x-y", "lang", "lang=", "html", "<!--", "-->", "--", "<!"],
  ...["<![CDATA[", "]]>", "<?", "?>", "<!DOCTYPE html>", "&amp;", "\\", "//", "/*", "*/"],
  ...["(", ")", ",", ";", "1", "=>", "é", "😀", "\ud800", "\udc00", "\0"],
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
  .filter((f) => f.endsWith(".vue"))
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
      "<template>".repeat(2000),
      "<template>".repeat(2000) + "</template>".repeat(2000),
      "<template>" + "<div>".repeat(5000) + "{{ a }}" + "</div>".repeat(5000),
      "<template>" + "{{ ".repeat(5000),
      '<template><a :b="' + "(".repeat(500) + '">',
      "<script>" + "{[(".repeat(500),
      "<style>" + "a{".repeat(20000),
      "<template>{{ " + "a".repeat(200000) + " }}</template>",
      "<template><a " + 'b="c" '.repeat(20000) + "></a></template>",
      "\ud800".repeat(1000) + "<template>\udc00{{ \ud800 }}</template>",
    ];
    for (const input of inputs) {
      check_tokens(input.slice(0, 20), input);
      expect(decode(render(input))).toBe(input);
    }
  });
});

describe("no color past the end", () => {
  const tail =
    '\n<template><a :b="c" @d.e="f">{{ g }}<!-- h --></a></template>\n<style>i { j: k }</style>\n';

  const body_pieces = PIECES.filter((p) => !p.includes("\0"));
  const cases: Record<string, [(body: string) => string, (body: string) => boolean]> = {
    script_bodies: [(b) => `<script>${b}</script>`, (b) => /<\/script/i.test(b)],
    ts_script_bodies: [(b) => `<script lang="ts">${b}</script>`, (b) => /<\/script/i.test(b)],
    style_bodies: [(b) => `<style>${b}</style>`, (b) => /<\/style/i.test(b)],
    docs_bodies: [(b) => `<docs>${b}</docs>`, (b) => /<\/docs/i.test(b)],
    pug_templates: [(b) => `<template lang="pug">${b}</template>`, (b) => /<\/template/i.test(b)],
    comments: [(b) => `<!--${b}-->`, (b) => /--!?>/.test(b) || /^-?>/.test(b) || b.endsWith("-")],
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

  // a region in a template, then the rest of the template
  const rest = '<b :c="d">{{ e }}</b></template><script>f</script>';
  const regions: Record<string, [(body: string) => string, (body: string) => boolean]> = {
    interpolations: [(b) => `{{${b}}}`, (b) => b.includes("}}") || b.endsWith("}")],
    directive_values: [(b) => `<a :x="${b}">`, (b) => b.includes('"')],
    static_values: [(b) => `<a x='${b}'>`, (b) => b.includes("'")],
    v_for_values: [(b) => `<a v-for="${b}">`, (b) => b.includes('"')],
    event_values: [(b) => `<a @x.y="${b}">`, (b) => b.includes('"')],
    textareas: [(b) => `<textarea>${b}</textarea>`, (b) => /<\/textarea|{{/i.test(b)],
  };
  for (const [name, [wrap, closes]] of Object.entries(regions)) {
    it(`gives the template after random ${name.replace(/_/g, " ")} back as after a plain one`, () => {
      let checked = 0;
      for (let seed = 1; checked < 300; seed++) {
        const body = generate(random(seed), 1 + (seed % 30), body_pieces);
        if (closes(body)) continue;
        checked++;
        const got = tail_tokens(`<template>${wrap(body)}`, rest);
        expect([seed, body, got]).toEqual([
          seed,
          body,
          tail_tokens(`<template>${wrap("a")}`, rest),
        ]);
      }
    });
  }
});

// where Vue's tokenizer puts interpolations in template text with no tags: from
// `{{` to the first `}}`, and an interpolation with no `}}` is text to the end
function reference_interpolations(input: string, from: number) {
  const out = new Array<boolean>(input.length).fill(false);
  let i = from;
  while (true) {
    const open = input.indexOf("{{", i);
    if (open < 0) break;
    const close = input.indexOf("}}", open + 2);
    if (close < 0) break;
    for (let k = open + 2; k < close; k++) out[k] = true;
    i = close + 2;
  }
  return out;
}

describe("interpolations", () => {
  const pieces = ["{{", "}}", "{", "}", "a", " ", "\n", '"', "'", "`", "//", "/*", "(", ")"];
  it("start and end where Vue starts and ends them, on 2000 seeded texts", () => {
    for (let seed = 1; seed <= 2000; seed++) {
      const input = "<template>" + generate(random(seed), 1 + (seed % 30), pieces);
      const want = reference_interpolations(input, 10);
      const got = new Array<boolean>(input.length).fill(false);
      const { tokens, token_types } = core_tokenize(input, grammar);
      for (let t = 0; t < tokens.length; t += 3) {
        if (token_types[tokens[t]] !== "raw_vue_expression") continue;
        for (let k = tokens[t + 1]; k < tokens[t + 2]; k++) got[k] = true;
      }
      expect([seed, input, got]).toEqual([seed, input, want]);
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
    open_interpolations: ["<template>", "{{", ""],
    interpolations: ["<template>", "{{ a }}", ""],
    open_static_values: ["<template>", '<div a="', ""],
    open_directive_values: ["<template>", '<div :a="', ""],
    open_declarations: ["<template>", "<!", ""],
    open_instructions: ["<template>", "<?", ""],
    end_tag_starts: ["<template>", "</", ""],
    end_tag_starts_with_spaces: ["<template>", "</ ", ""],
    bogus_end_tags: ["<template>", "</'", ""],
    nested_templates: ["<template>", "<template>", ""],
    open_nested_templates: ["<template>", "<template", ""],
    template_end_tags: ["<template>", "</template>", ""],
    templates: ["", "<template>", ""],
    templates_with_open_interpolations: ["", "<template>{{", ""],
    templates_with_open_values: ["", '<template><div a="', ""],
    v_for_aliases: ['<template><div v-for="', "a in ", '">'],
    v_for_ins: ['<template><div v-for="', " in", '">'],
    v_for_spaces: ['<template><div v-for="a', " ", 'in b">'],
    v_for_double_spaces: ['<template><a v-for="x', "  ", 'in y">'],
    script_end_tag_starts: ["<script>", "</", ""],
    near_script_end_tags: ["<script>", "</scrip", ""],
    docs_end_tag_starts: ["<docs>", "</d", ""],
    custom_block_end_tags: ["<x>", "</a", ""],
    textarea_interpolations: ["<template><textarea>", "{{", ""],
    slashes_in_tags: ["<template><div ", "/ ", ">"],
    lts_in_tags: ["<template><div ", "<", ">"],
    dynamic_arguments: ["<template><div ", ":[", ">"],
    directive_prefixes: ["<template><div ", "v-", ">"],
    v_fors: ["<template><div ", "v-for", ">"],
    spaces_in_tags: ["<template><a ", " ", ">"],
    open_langs: ["", '<template lang="', ""],
    comments: ["", "<!--", ""],
    comments_in_templates: ["<template>", "<!--", ""],
    lts_in_text: ["<template>", "a < b ", ""],
    lts: ["<template>", "<", ""],
    end_tags_with_spaces: ["<template>", "</ ", ">"],
    langs_in_tags: ["<template><template ", "lang=a ", ">"],
    open_tags_in_scripts: ["", "<script", ""],
    long_attributes: ["<template><a ", "b", ">"],
    long_expressions: ['<template><a :b="', "c + ", '">'],
    long_text: ["<template>", "a ", "</template>"],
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

// the state stack holds 256 states, and nothing here nests on it, so a tail
// after deep nesting reads as it would alone
describe("deep nesting", () => {
  const tail = '\n<template><a :b="c">{{ d }}</a></template><script>e</script>\n'.repeat(40);
  const shapes: Record<string, (depth: number) => string> = {
    templates: (d) => "<template>".repeat(d) + "</template>".repeat(d),
    elements: (d) => "<template>" + "<div>".repeat(d) + "</div>".repeat(d) + "</template>",
    open_elements: (d) => "<template>" + "<div>".repeat(d) + "</template>",
    brackets_in_expressions: (d) =>
      "<template>{{ " + "(".repeat(d) + ")".repeat(d) + " }}</template>",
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
