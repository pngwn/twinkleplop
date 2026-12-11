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
  "a",
  "color",
  "margin-top",
  "-moz-x",
  "_b",
  "12",
  "1.5",
  ".5em",
  "10px",
  "50%",
  "#fff",
  "#ns",
  "@x",
  "@@x",
  "@map-1",
  "$p",
  "true",
  "and",
  "not",
  "or",
  "when",
  "all",
  "!important",
  "@import",
  "@plugin",
  "@media",
  "@page",
  "(reference)",
  "e(",
  "%(",
  "~",
  "`",
  " ",
  " ",
  "\t",
  "\n",
  "\n",
  "\r\n",
  "\r",
  "\f",
  ":",
  "::",
  ";",
  ",",
  ".",
  "...",
  "&",
  "%",
  "#",
  "{",
  "}",
  "(",
  ")",
  "[",
  "]",
  ">",
  "+",
  "+_",
  "*",
  "/",
  "-",
  "=",
  ">=",
  "!",
  "@{",
  "${",
  '"',
  "'",
  "\\",
  '\\"',
  "\\41 ",
  "//",
  "/*",
  "*/",
  "--",
  "url(",
  "URL(",
  "é",
  "😀",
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

const test_dir = path.join(import.meta.dirname, "..", "test");
const FIXTURES = fs
  .readdirSync(test_dir)
  .filter((f) => f.endsWith(".less"))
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

// comments, strings, backticks and urls in a value as less.js reads them, or
// null where the reference does not know the reading. `\` escapes the
// character after it in code, a string ends at its quote, across lines, and
// `\` escapes any character in it, a `//` comment ends at a line feed, and a
// lowercase `url(` with no name before it reads its contents raw up to `)`.
// the reference does not know a url that holds a quote, `(`, `@` or `$`, or one
// a `}` ends, which the grammar ends there and less.js reads on
const NAME_BEFORE = /[\w\-\u0080-￿@$#.!\\]/;
function reference_extents(input: string) {
  const out = new Array<string>(input.length).fill("code");
  let i = 0;
  const fill = (from: number, to: number, kind: string) => {
    for (let k = from; k < to; k++) out[k] = kind;
  };
  while (i < input.length) {
    const c = input[i];
    if (c === "\\") {
      i += 2;
    } else if (input.startsWith("//", i)) {
      const end = input.indexOf("\n", i);
      const stop = end < 0 ? input.length : end;
      fill(i, stop, "comment");
      i = stop;
    } else if (input.startsWith("/*", i)) {
      const end = input.indexOf("*/", i + 2);
      const stop = end < 0 ? input.length : end + 2;
      fill(i, stop, "comment");
      i = stop;
    } else if (c === '"' || c === "'") {
      let k = i + 1;
      while (k < input.length && input[k] !== c) k += input[k] === "\\" ? 2 : 1;
      const stop = Math.min(k + 1, input.length);
      fill(i, stop, "string");
      i = stop;
    } else if (c === "`") {
      const end = input.indexOf("`", i + 1);
      const stop = end < 0 ? input.length : end + 1;
      fill(i, stop, "string");
      i = stop;
    } else if (input.startsWith("url(", i)) {
      if (i > 0 && NAME_BEFORE.test(input[i - 1])) return null;
      let k = i + 4;
      while (k < input.length && " \t\n\r".includes(input[k])) k++;
      const from = k;
      while (k < input.length && input[k] !== ")") {
        if ("\"'(@$}".includes(input[k])) return null;
        k += input[k] === "\\" ? 2 : 1;
      }
      fill(from, Math.min(k, input.length), "string");
      i = k + 1;
    } else i++;
  }
  return out;
}

function extents(input: string) {
  const out = new Array<string>(input.length).fill("code");
  const result = read(input);
  for (let t = 0; t < result.tokens.length; t += 3) {
    const type = result.token_types[result.tokens[t]];
    const kind = type === "comment" ? "comment" : type.startsWith("string") ? "string" : "code";
    for (let k = result.tokens[t + 1]; k < result.tokens[t + 2]; k++) out[k] = kind;
  }
  return out;
}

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

const tokens_of = ({ tokens, token_types }: ReturnType<typeof read>) =>
  Array.from({ length: tokens.length / 3 }, (_, i) => [
    token_types[tokens[3 * i]],
    tokens[3 * i + 1],
    tokens[3 * i + 2],
  ]);

describe("fuzz", () => {
  const render = language();

  it("never throws, and keeps tokens in order and every character once", () => {
    for (let seed = 1; seed <= 800; seed++) {
      const input = generate(random(seed), 1 + (seed % 120));
      check_tokens(`seed ${seed}`, input);
      expect([seed, decode(render(input))]).toEqual([seed, input]);
    }
  });

  it("never throws on mutated fixtures, and keeps every character once", () => {
    for (let seed = 1; seed <= 400; seed++) {
      const rand = random(seed);
      const input = mutate(rand, FIXTURES[seed % FIXTURES.length]);
      check_tokens(`seed ${seed}`, input);
      expect([seed, decode(render(input))]).toEqual([seed, input]);
    }
  });

  // a value, which no `;`, `{` or `}` ends, read in a declaration
  const VALUE_PIECES = PIECES.filter((p) => !/[;{}]/.test(p));
  it("ends comments, strings, backticks and urls in a value where less.js ends them", () => {
    let checked = 0;
    for (let seed = 1; checked < 800; seed++) {
      const value = generate(random(seed), 1 + (seed % 60), VALUE_PIECES);
      const input = `.a { b: ${value}`;
      const want = reference_extents(input);
      if (want === null) continue;
      checked++;
      const got = extents(input);
      for (let k = 0; k < input.length; k++) {
        if (/\s/.test(input[k])) continue;
        if (got[k] !== want[k]) {
          throw new Error(
            `seed ${seed}: offset ${k} is ${got[k]}, less.js reads ${want[k]} in ${JSON.stringify(input)}`,
          );
        }
      }
    }
  });

  it("never lets an unclosed line comment color the next line", () => {
    for (let seed = 1; seed <= 300; seed++) {
      let prefix = generate(random(seed), 1 + (seed % 30));
      while (/\/\*|["'`{]|url\(|@\{|\$\{|--/.test(prefix)) {
        prefix = prefix.replace(/\/\*|["'`{]|url\(|@\{|\$\{|--/g, "");
      }
      const input = `${prefix}\n\n}}}}}.r {\na: // open\n;b: c;`;
      const result = read(input);
      const n = result.tokens.length;
      const last = [n - 12, n - 9, n - 6, n - 3].map((t) => result.token_types[result.tokens[t]]);
      expect([seed, last]).toEqual([
        seed,
        ["property", "punctuation", "identifier", "punctuation"],
      ]);
    }
  });

  it("gives a block's closing brace back from any nest inside it", () => {
    // text that opens nothing a closing brace would not end, also where two
    // pieces meet
    const opens = /\/\*|["'`{}]|\\$|--/;
    const pieces = PIECES.filter((p) => !opens.test(p));
    for (let seed = 1; seed <= 400; seed++) {
      const rand = random(seed);
      let body = generate(rand, 1 + (seed % 40), pieces);
      while (opens.test(body)) body = generate(rand, 1 + (seed % 40), pieces);
      const input = `.a {\n${body}\n\n}\n.x { y: z; }`;
      const result = read(input);
      const n = result.tokens.length;
      const last = Array.from({ length: 7 }, (_, i) => {
        const t = n - 21 + 3 * i;
        return [
          result.token_types[result.tokens[t]],
          input.slice(result.tokens[t + 1], result.tokens[t + 2]),
        ];
      });
      expect([seed, body, last]).toEqual([
        seed,
        body,
        [
          ["selector_class", ".x"],
          ["punctuation", "{"],
          ["property", "y"],
          ["punctuation", ":"],
          ["identifier", "z"],
          ["punctuation", ";"],
          ["punctuation", "}"],
        ],
      ]);
    }
  });

  // as text streams in, the tokens before stable_end never change and
  // stable_end never moves back
  it("keeps the text before stable_end as it is while more text comes", () => {
    const inputs = [
      ...FIXTURES,
      ...Array.from({ length: 40 }, (_, i) => generate(random(9000 + i), 60)),
    ];
    for (const input of inputs) {
      const full = tokens_of(read(input));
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
  const units: Record<string, string> = {
    rules: ".a { color: red; &:hover { b: c } }\n",
    compact: "a{color:red;b:hover{x:y}}",
    selector_words: "a b c d e f ",
    selector_parts: "a.b c#d e:f g::h i>j k+l m~n o[p] &-q ",
    ambiguous: "a:b c d ",
    ambiguous_strings: "a:b \"x{\" 'y;' ",
    ambiguous_interpolations: "a:b @{c} ",
    ambiguous_comments: "a:b /* { */ // ;\n",
    ambiguous_brackets: "a:b (c; d) [e] ",
    ambiguous_braces_in_brackets: "a:b ({ c }) ",
    colon_names: "a:",
    declarations: "a: b; c : d; e:f; g+: h; i+_: j; ",
    variables: "@a: 1; @b: { c: d } @e(); ",
    open_parens_in_values: "a: (",
    open_parens_at_the_top: "(",
    close_parens_at_the_top: ")",
    open_brackets: "a: [",
    open_strings: '"a\n',
    open_strings_in_values: "a: 'b\n",
    open_backticks: "a: `b",
    comments: "/* a */ // b\n",
    open_comments: "/* a ",
    values: "a: e(%('%d', 1px)) @b[c] -$d -1 --z #fff 1.5em .m()[@r] !important; ",
    urls: "a: url(x.png) url( 'y' ) url(@z) url(a;b) URL(c); ",
    open_urls: "a: url(",
    url_words: "a: url(x y ",
    url_interpolations: "a: url(@{x}/y.png) ",
    mixin_calls: ".m(1; 2) !important; #ns > .n(); .o; ",
    mixin_definitions: ".m(@a; @b: 2; @rest...) when (iscolor(@a)) and not (@b) { } ",
    open_mixin_calls: ".m(",
    guards: "a when (@a > 1), (default()) { } ",
    extends: "&:extend(.a all); .b:extend(.c) { } ",
    dashes: "-",
    minus_runs: "a: - - -1 -a -@b 1-2; ",
    words_in_values: "a: b c d e; ",
    keywords_in_values: "a: and or not true false andx; ",
    pseudo_args: "a:not(b:not(c)) ",
    open_pseudo_args: ":not(",
    attributes: '[a="b"] ',
    open_attributes: "[a",
    parents: "&-x &__y &:hover & ",
    at_rules:
      "@import (reference) 'a'; @plugin \"p\"; @media (min-width: @a) { } @page :first { } ",
    custom_properties: "--a: { b: c; } (d; e); ",
    open_custom_braces: "--a: {",
    maps: "@m: { @n: { k: v } } a: @m[@n][k]; ",
    escapes: '.a\\:b "\\41 x\\"" ',
    quotes: '"',
    single_quotes: "'",
    backticks: "`",
    braces: "{",
    closing_braces: "}",
    semicolons: ";",
    colons: ":",
    hashes: "#",
    ats: "@",
    at_braces: "@{",
    double_at_braces: "@@{a:",
    double_at_braces_in_values: "a:@@{",
    double_at_braces_in_variable_values: "@x:@@{",
    double_at_braces_in_brackets: "a:b(@@{",
    dots: ".",
    bangs: "!",
    stars: "*",
    backslashes: "\\",
    non_ascii: "é ü 😀 ",
    closing_braces_in_brackets_after_colons: "a:b(}",
    closing_braces_in_lookups_after_colons: "a:b[}",
    closing_braces_in_mixin_args: ".m(}\n",
    closing_braces_in_variable_values: "@x: f(}",
    escapes_in_mixin_calls: ".m \\}",
    interpolations_in_mixin_calls: ".m @{}",
    braces_in_open_brackets_after_colons: "e:({",
    open_mixin_args_in_blocks: "{.(",
    comment_openers_after_strings_in_urls: 'a:url("x"/*);',
    progid_filters: "a:progid:",
    urls_after_names_in_lookups: "a:b[rurl(\\}",
    urls_after_rest_dots: "...url(\\}",
    urls_after_rest_dots_in_values: "a:b...url(\\}",
    comments_in_urls_after_rest_dots: "...url(//({",
    comments_in_urls_after_rest_dots_and_words: "...url(a//({",
    comments_in_urls_after_decimals: ".5-url(//({",
    block_comments_in_urls_after_decimals: ".1-url(/*({",
    comments_in_urls_after_numbers_in_values: "a:5-url(//({",
    comments_in_urls_after_decimals_in_values: "a:x.5-url(//({",
    comments_in_urls_after_brackets_in_values: "a:(1)-url(//({",
    comments_in_urls_after_lookups_in_values: "a:x[b]-url(//({",
    comments_in_urls_after_colors_in_values: "a:#abc-5-url(//({",
    comments_in_urls_after_mixin_names: ".a.5-url(//({",
    comments_in_urls_after_spaced_mixin_names: ".a .5-url(//({",
    comments_in_urls_in_mixin_args: ".m(5-url(//({",
    comments_in_urls_after_rest_dots_in_blocks: "x{...url(//({}",
    comments_in_urls_after_unicode_ranges: "a:U+5-b-curl(//({",
    comments_in_urls_after_unicode_ranges_in_mixin_args: ".m(U+5-b-curl(//({",
    comments_in_urls_after_unicode_ranges_after_units: "a:1px-U+5-b-curl(//({",
  };
  // runs that need text around them, [before, unit, after]
  const framed: Record<string, [string, string, string]> = {
    words_in_a_block: ["x {", "b c d ", "}"],
    ambiguous_in_a_block: ["x {", "a:b ", "}"],
    name_before_spaces: ["x { a", " ", ": b }"],
    name_before_comments: ["x { a", "/* c */", ": b }"],
    colon_before_spaces: ["x { a: ", " ", "b }"],
    long_name: ["x { ", "a", ": b }"],
    long_url: ["a: url(", "a", ")"],
    long_value: ["a: ", "b ", ";"],
    long_string: ['a: "', "b", '"'],
    long_comment: ["/*", " ", "*/"],
    long_mixin_args: [".m(", "a; ", ");"],
    long_selectors: [".a", " .b", " { }"],
    open_brackets_in_a_statement: [".a { b: ", "(", "}"],
    close_brackets_in_a_statement: [".a { b: (", ")", "}"],
    braces_in_brackets: [".m(", "{", ");"],
    closing_braces_in_brackets: [".m({", "}", ");"],
    interpolations_in_names: ["x { a", "@{b}c", ": d }"],
    interpolations_in_values: ["x { a: b ", "@{c} ", "}"],
    double_at_braces_in_a_block: ["x {", "a:@@{", "}"],
    strings_in_brackets: ["x { a: (", "'b' ", ") }"],
    urls_in_brackets: ["x { a: (", "url(b) ", ") }"],
    long_custom_value: ["x { --a: ", "{ b ", "}"],
    closing_braces_after_open_brackets: [".x {", "b: f(\n}", ""],
  };
  // a run of units starts after 300 of them, so a unit that nests is past the
  // first 256 states at every size, and the reads it adds are compared
  const cases: Record<string, [string, string, string]> = {
    ...Object.fromEntries(
      Object.entries(units).map(([name, unit]) => [name, [unit.repeat(300), unit, ""]]),
    ),
    ...framed,
  };
  for (const [name, [before, unit, after]] of Object.entries(cases)) {
    it(`grows linearly on ${name.replace(/_/g, " ")}`, () => {
      const base = steps(before + after);
      const run = (n: number) => steps(before + unit.repeat(n) + after) - base;
      const one = run(64);
      const four = run(256);
      const sixteen = run(1024);
      expect(four / one).toBeLessThan(4.2);
      expect(sixteen / one).toBeLessThan(16.5);
    });
  }
});

// any run of a unit made of random pieces takes reads in proportion to its
// length, so no shape the fixed units miss makes a statement read the text
// after it again
describe("linear time on random units", () => {
  // what opens, closes or ends something, and a word and a name
  const signs = [
    ...["a", "b-c", ".m", "#n", "@x", "@{", "@@{", "url(", "...", ":", ";", ",", "!", "&", "~"],
    ...["(", ")", "[", "]", "{", "}", '"', "'", "`", "\\", "//", "/*", "*/", "\n", " "],
  ];
  it("grows linearly on 1500 seeded units", () => {
    for (let seed = 1; seed <= 1500; seed++) {
      const rand = random(seed);
      const unit = generate(rand, 1 + Math.floor(rand() * 6), signs);
      const one = steps(unit.repeat(64));
      const eight = steps(unit.repeat(512));
      expect([seed, unit, eight / one < 9]).toEqual([seed, unit, true]);
    }
  });
});

// the statement look-ahead decides by where a statement ends, so it must read
// no further than the states it picks: the first character they read back at
// a statement level, in its block or one it opens. reading further would read
// the next statement's text once for each statement before it
const LEVELS = new Set(["stylesheet", "block"].map((name) => grammar.states.get(name)));
const statement_spans = (input: string) => {
  const spans: { start: number; ahead: number; end: number }[] = [];
  let open: { start: number; ahead: number; end: number } | undefined;
  let scanning = false;
  let at_level = false;
  class Spans extends TokenizerIntrospector {
    before_char(event: Parameters<TokenizerIntrospector["before_char"]>[0]) {
      const level = LEVELS.has(event.current_state);
      if (event.probe_mode) {
        if (!scanning && at_level) {
          open = { start: event.pos, ahead: event.pos, end: input.length };
          spans.push(open);
          scanning = true;
        }
        if (scanning) open!.ahead = Math.max(open!.ahead, event.pos);
      } else {
        scanning = false;
        if (open && open.end === input.length && level && event.pos > open.start) {
          open.end = event.pos;
        }
      }
      at_level = !event.probe_mode && level;
    }
  }
  core_tokenize(input, grammar, new Spans({ collect_history: false }));
  return spans;
};

// what starts a statement, and what in a value ends one word and starts the
// next, so a url may start where the look-ahead reads on in a name
const STATEMENT_PIECES = [
  ...["a:", ".m", "#ns", ".m(", "@x:", "...", ".5", ".a.5", "5-", "-url(", "url(", ")-", "]-"],
  ...["x[", "#abc-5", "1px-", "U+5-", "#ns .m(", "a", "(", ")", "//", "/*", "{", "}", ";", " "],
  ...["`", "U+5-b-c", "! ", "progid:", "[", "]", "\\@{", '"', "@@{"],
];

describe("the statement look-ahead", () => {
  // inputs random runs found, where the states end the statement first
  const found: Record<string, string> = {
    backticks_in_at_rule_preludes: "@x:[`{ a: b; }`{",
    unicode_ranges_before_urls: "a:U+5-b-curl(//({ a: b; }",
    unicode_ranges_after_flags: "a:! U+5-b-curl(//)\n{ a: b; }",
    urls_after_lookups: "a:@m[k]url(a\\@{//)\n{ a: b; }",
    urls_after_detached_ruleset_calls: "a:@r()url(a\\@{//)\n{ a: b; }",
    urls_in_selectors: 'a:url(//)"\n{ a: b; }"{',
    urls_in_selector_brackets: 'a:b(url(//)"\n{ a: b; }"{',
    unicode_ranges_after_unicode_ranges: "a:1px-U+U+5-b-curl(/*({ a: b; }",
  };
  for (const [name, input] of Object.entries(found)) {
    it(`reads no further than the states it picks on ${name.replace(/_/g, " ")}`, () => {
      for (const { start, ahead, end } of statement_spans(input)) {
        expect([start, ahead <= end + 1]).toEqual([start, true]);
      }
    });
  }
  const pools: Record<string, string[]> = { pieces: PIECES, statement_pieces: STATEMENT_PIECES };
  for (const [name, pieces] of Object.entries(pools)) {
    it(`reads no further than the states it picks, on 3000 seeded inputs of ${name.replace(/_/g, " ")}`, () => {
      for (let seed = 1; seed <= 3000; seed++) {
        const rand = random(seed);
        const input = generate(rand, 2 + Math.floor(rand() * 40), pieces);
        for (const { start, ahead, end } of statement_spans(input)) {
          expect([seed, input, start, ahead <= end + 1]).toEqual([seed, input, start, true]);
        }
      }
    });
  }
});

// a look-ahead passes an escape in a bounded number of reads, whatever
// character follows the `\`, so text full of escapes costs a bounded number of
// reads a character
describe("escapes in a look-ahead", () => {
  const runs: Record<string, [string, string, string, number?]> = {
    selectors: ["", "e\\", ""],
    names_in_a_block: ["x {", "e\\", "}"],
    words_in_values: ["x { a:b ", "c\\~", "}"],
    words_in_mixin_calls: ["x { .m(", "c\\~", "}"],
    urls: ["x { a: url(", "\\)\\x", "}"],
    strings: ["x { a:b ", '"\\~\\41 " ', "}"],
    hex_escapes_in_values: ["x { a:b ", "\\0", "}"],
    hex_escapes_in_class_names: [".", "\\0", " {}", 80],
    letter_escapes_in_class_names: [".", "\\g", " {}", 80],
    control_characters: ["x { a:b ", "e\\\x01", "}"],
  };
  for (const [name, [before, unit, after, bound = 48]] of Object.entries(runs)) {
    it(`reads escapes in ${name.replace(/_/g, " ")} in a bounded number of reads a character`, () => {
      const input = before + unit.repeat(Math.ceil(8000 / unit.length)) + after;
      expect(steps(input) / input.length).toBeLessThan(bound);
    });
  }
});

// core's state stack starts with 256 states and grows, so deep nesting closes
// back to where it opened and the tail reads as it would alone
describe("past the state stack", () => {
  const tail = ".x { y: z; .m(1) { a: b; } }\n// c\n@v: @m[k];\n".repeat(80);
  const shapes: Record<string, (depth: number) => string> = {
    blocks: (d) => "a {".repeat(d) + "}".repeat(d),
    selectors_and_declarations: (d) => "a { b: c; ".repeat(d) + "}".repeat(d),
    parens: (d) => "a: " + "(".repeat(d) + ")".repeat(d) + ";\n",
    mixin_args: (d) => ".m" + "(".repeat(d) + ")".repeat(d) + ";\n",
    pseudo_args: (d) => "a" + ":not(".repeat(d) + ")".repeat(d) + " {}\n",
    detached_rulesets: (d) => "@r: { ".repeat(d) + "}".repeat(d) + "\n",
    custom_braces: (d) => "a { --b: " + "{".repeat(d) + "}".repeat(d) + " }\n",
    braces_in_args: (d) => ".m(" + "{ ".repeat(d) + "}".repeat(d) + ");\n",
  };
  for (const [name, shape] of Object.entries(shapes)) {
    for (const depth of [256, 300]) {
      it(`reads a tail after ${depth} nested ${name.replace(/_/g, " ")} as alone, in linear time`, () => {
        const head = shape(depth);
        const deep = counted_read(head + tail);
        const alone = tokens_of(read(tail)).map(([type, start, end]) => [
          type,
          (start as number) + head.length,
          (end as number) + head.length,
        ]);
        const all = tokens_of(deep.result);
        expect(all.slice(all.length - alone.length)).toEqual(alone);
        // four times the tail takes four times the reads
        const more = steps(head + tail.repeat(4)) - steps(head);
        expect(more / (deep.reads - steps(head))).toBeLessThan(4.4);
      });
    }
  }
});

// a watcher stops once more than 100 states are open, so a look-ahead keeps its
// stack as deep at the end of a long statement as at its start, escapes and all
const watched = (input: string) => {
  let deepest = 0;
  class Deepest extends TokenizerIntrospector {
    before_char(event: Parameters<TokenizerIntrospector["before_char"]>[0]) {
      deepest = Math.max(deepest, event.stack_ptr);
      super.before_char(event);
    }
  }
  const tokens = Array.from(core_tokenize(input, grammar, new Deepest()).tokens);
  return { tokens, deepest };
};
const plain = (input: string) => Array.from(core_tokenize(input, grammar).tokens);

describe("a watched run", () => {
  const escapes = "\\,\\41 \\{\\\\";
  const statements: Record<string, [string, string, string]> = {
    escapes_in_selectors: ["a", escapes, " {}"],
    escapes_in_class_names: [".a", escapes, " {}"],
    escapes_in_words_after_colons: [".x { a:b", escapes, "}"],
    escapes_in_urls_after_colons: ["x { a:b url(", escapes, ")}"],
    escapes_in_mixin_names: ["x { .a", escapes, "(); }"],
    escapes_in_words_in_values: ["@v: a", escapes, ";"],
    escapes_in_strings_after_colons: ['x { a:b "', escapes, '"}'],
    line_ends_in_strings: ['x { a:b "', "c\\\n", '"}'],
    words_in_values: ["x { a:b ", "c ", "}"],
    strings_in_values: ["x { a:b ", "\"c\" 'd' ", "}"],
    brackets_in_values: ["x { a:b ", "(c) [d] ", "}"],
    bracket_runs_in_values: ["x { a:b ", "((c)) ", "}"],
    interpolations_in_values: ["x { a:b ", "@{c} ", "}"],
    interpolations_in_names: ["x { a", "@{b}c", ":d}"],
    urls_in_values: ["x { a:b url(", "c;", ")}"],
    mixin_args: ["x { .m(", "a; b, ", "); }"],
    mixin_namespaces: ["x { ", "#a > ", ".m(); }"],
    selectors_with_classes: ["", ".a ", "{}"],
  };
  for (const [name, [before, unit, after]] of Object.entries(statements)) {
    it(`gives the tokens a plain run does on long ${name.replace(/_/g, " ")}`, () => {
      const short = watched(before + unit.repeat(3) + after);
      const input = before + unit.repeat(150) + after;
      const long = watched(input);
      expect(long.tokens).toEqual(plain(input));
      expect(long.deepest).toBe(short.deepest);
    });
  }
  const nests: Record<string, string> = {
    blocks: "a{".repeat(90) + "b:c" + "}".repeat(90),
    parens: "a{b:" + "(".repeat(90) + ")".repeat(90) + "}",
    selectors_and_declarations: "a{b:c;".repeat(90) + "}".repeat(90),
  };
  for (const [name, input] of Object.entries(nests)) {
    it(`gives the tokens a plain run does past 90 nested ${name.replace(/_/g, " ")}`, () => {
      expect(watched(input).tokens).toEqual(plain(input));
    });
  }
});
