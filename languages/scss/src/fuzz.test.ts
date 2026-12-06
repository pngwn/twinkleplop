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
  "$x",
  "$map-1",
  "math.div",
  "map.$x",
  "true",
  "null",
  "and",
  "not",
  "in",
  "!default",
  "!important",
  "@use",
  "@include",
  "@mixin",
  "@if",
  "@else",
  "@each",
  "@for",
  "@extend",
  "@at-root",
  "@media",
  "@return",
  "@content",
  "using",
  "as",
  "with",
  "from",
  "through",
  " ",
  " ",
  "\t",
  "\n",
  "\n",
  "\r\n",
  "\r",
  ":",
  "::",
  ";",
  ",",
  ".",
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
  "~",
  "*",
  "/",
  "-",
  "=",
  "==",
  "!",
  "#{",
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
  .filter((f) => f.endsWith(".scss"))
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

const SPACE_CHARS = " \t\n\r\f";
const HEX_CHARS = "0123456789abcdefABCDEF";
const at_line_end = (input: string, k: number) => "\n\r\f".includes(input[k]);

const NAME_CHAR = /[\w\-\u0080-\uffff]/;
const URL_CHAR = /[!%&#*-~\u0080-\uffff]/;

// where dart-sass's _tryUrlContents ends the url `url(` opens at `at`, -1
// when it reads a call instead, or -2 at interpolation, which the reference
// does not read in a url. the grammar ends a url at `{` or `}` and at the
// input's end, and the reference does too
function url_end(input: string, at: number) {
  let k = at + 4;
  while (k < input.length && SPACE_CHARS.includes(input[k])) k++;
  while (k < input.length) {
    const c = input[k];
    if (input.startsWith("#{", k)) return -2;
    if (c === "{" || c === "}") return k;
    if (c === ")") return k + 1;
    if (c === "\\") {
      k++;
      if (k < input.length && HEX_CHARS.includes(input[k])) {
        for (let n = 0; n < 6 && k < input.length && HEX_CHARS.includes(input[k]); n++) k++;
        if (k < input.length && SPACE_CHARS.includes(input[k])) k++;
      } else if (k === input.length) return k;
      else if (!at_line_end(input, k)) k++;
      else return -1;
    } else if (SPACE_CHARS.includes(c)) {
      while (k < input.length && SPACE_CHARS.includes(input[k])) k++;
      if (k === input.length) return k;
      return input[k] === ")" ? k + 1 : -1;
    } else if (URL_CHAR.test(c)) k++;
    else return -1;
  }
  return k;
}

// whether `url(` at `at` starts a url wherever the grammar meets it: a name
// before it holds it, and a reference that does not know the context returns
// null, for `url(` after a sign that starts a name in some contexts and not in
// others, in an attribute, in a mixin's, function's or module's prelude, and
// with interpolation in it
function url_at(input: string, at: number): boolean | null {
  const before = input[at - 1] ?? "";
  if (input[at - 2] === "\\") return null;
  if (NAME_CHAR.test(before)) return false;
  if (before !== "" && "$!@%.&#\\=".includes(before)) return null;
  const head = input.slice(0, at);
  if (/\[|@include|@mixin|@function|@use|@forward/.test(head)) return null;
  return url_end(input, at) === -2 ? null : true;
}

// what may start a statement, which the grammar reads on in a state of its
// own up to the statement's end
const STATEMENT_START = /[\w\-\u0080-\uffff$@&%[>+~|,*.#:\\]/;

// the start of an `@if`, `@elseif` or `@else if` statement, whose block
// dart-sass's scanElse looks past for `@else`, and one the grammar reads as a
// keyword where Sass reads a longer name, which the reference does not know
const IF_HEAD =
  /^@(?:if|elseif|else(?:\s|\/\*[^]*?\*\/|\/\/[^\n\r\f]*[\n\r\f])*if)(?![\w\-\u0080-\uffff\\])/;
const IF_HEAD_DASHED =
  /^@(?:if|elseif|else(?:\s|\/\*[^]*?\*\/|\/\/[^\n\r\f]*[\n\r\f])*if)[\-\u0080-\uffff\\]/;

// whether `@else` or `@elseif` follows the spaces and comments from `at`, as
// a whole word, as scanElse reads them
function else_follows(input: string, at: number) {
  let k = at;
  for (;;) {
    while (k < input.length && SPACE_CHARS.includes(input[k])) k++;
    if (input.startsWith("/*", k)) {
      const end = input.indexOf("*/", k + 2);
      if (end < 0) return false;
      k = end + 2;
    } else if (input.startsWith("//", k)) {
      while (k < input.length && !at_line_end(input, k)) k++;
    } else break;
  }
  return /^@else(?:if)?(?![\w\-\u0080-\uffff\\])/.test(input.slice(k));
}

// comments, strings, interpolations and urls as dart-sass reads them, or null
// for input the reference does not know, for input without `--`, whose
// contents Sass reads raw. a `\` escapes the character after it in code, and a
// `*/` unwinds the interpolations a loud comment holds, as the grammar's nests
// give it back. a comment that starts a statement is loud and reads `#{}`, one
// inside a statement does not, nor one between an `@if` or `@else if` block
// and `@else`. the reference does not know a comment with `#{` in it inside a
// statement Sass rejects, one that starts with a sign that starts none, or a
// variable with no colon after it
function reference_extents(input: string) {
  const out = new Array<string>(input.length).fill("code");
  type Frame = "comment" | "loud" | "interpolation" | '"' | "'";
  const stack: Frame[] = [];
  let i = 0;
  // the statement's first character at the top, and its text so far
  let first = "";
  let statement = "";
  // where the statement starts, whether each open block is an `@if` block,
  // and whether the last thing at the top closed one
  let start = -1;
  const blocks: boolean[] = [];
  let after_if = false;
  let unknown = false;
  const top = () => stack[stack.length - 1];
  const in_code = () => stack.length === 0 || top() === "interpolation";
  const at_top = (text: string) => {
    if (stack.length !== 0) return;
    after_if = false;
    if (text === "{" || text === "}" || text === ";") {
      if (text === "{") {
        const head = start < 0 ? "" : input.slice(start, i);
        if (IF_HEAD_DASHED.test(head)) unknown = true;
        blocks.push(IF_HEAD.test(head));
      } else if (text === "}") after_if = blocks.pop() === true;
      first = "";
      statement = "";
      start = -1;
    } else {
      if (first === "") {
        first = text[0];
        start = i;
      }
      statement += text;
    }
  };
  const odd = () =>
    !STATEMENT_START.test(first) ||
    ((first === "$" || statement.includes(".$")) && !statement.includes(":"));
  while (i < input.length) {
    const frame = top();
    if (frame === "comment") {
      if (input.startsWith("*/", i)) {
        out[i++] = "comment";
        out[i++] = "comment";
        stack.pop();
      } else out[i++] = "comment";
    } else if (frame === "loud") {
      if (input.startsWith("*/", i)) {
        out[i++] = "comment";
        out[i++] = "comment";
        stack.pop();
      } else if (input.startsWith("#{", i)) {
        i += 2;
        stack.push("interpolation");
      } else out[i++] = "comment";
    } else if (frame === '"' || frame === "'") {
      if (input[i] === "\\") {
        out[i++] = "string";
        if (input.startsWith("\r\n", i)) {
          out[i++] = "string";
          out[i++] = "string";
        } else if (i < input.length && HEX_CHARS.includes(input[i])) {
          for (let n = 0; n < 6 && i < input.length && HEX_CHARS.includes(input[i]); n++) {
            out[i++] = "string";
          }
          if (i < input.length && SPACE_CHARS.includes(input[i])) out[i++] = "string";
        } else if (i < input.length) out[i++] = "string";
      } else if (input[i] === frame) {
        out[i++] = "string";
        stack.pop();
      } else if (input.startsWith("#{", i)) {
        i += 2;
        stack.push("interpolation");
      } else if (at_line_end(input, i)) {
        stack.pop();
      } else out[i++] = "string";
    } else if (in_code()) {
      if (input[i] === "\\") {
        // an escape, the character after it starts nothing
        at_top("\\");
        i += i + 1 < input.length && !at_line_end(input, i + 1) ? 2 : 1;
      } else if (input.startsWith("*/", i) && frame === "interpolation") {
        // the nests unwind to the comment or string that holds them
        while (top() === "interpolation") stack.pop();
        if (stack.length === 0) at_top(input[i++]);
      } else if (input.startsWith("url(", i)) {
        at_top("url(");
        const url = url_at(input, i);
        if (url === null) return null;
        const end = url ? url_end(input, i) : -1;
        i += 4;
        if (end >= 0) {
          for (; i < end; i++) {
            if (!(input[i] === ")" && i === end - 1)) out[i] = "string";
          }
        }
      } else if (input.startsWith("//", i)) {
        while (i < input.length && !at_line_end(input, i)) out[i++] = "comment";
      } else if (input.startsWith("/*", i)) {
        const loud = stack.length === 0 && first === "" && !(after_if && else_follows(input, i));
        if (!loud && stack.length === 0 && first !== "" && odd()) {
          const end = input.indexOf("*/", i + 2);
          if (input.slice(i + 2, end < 0 ? input.length : end).includes("#{")) return null;
        }
        // a loud comment is a statement of its own, so no `@else` joins the
        // chain after it
        if (loud) after_if = false;
        out[i++] = "comment";
        out[i++] = "comment";
        stack.push(loud ? "loud" : "comment");
      } else if (input.startsWith("#{", i)) {
        at_top("#{");
        i += 2;
        stack.push("interpolation");
      } else if (input[i] === "}" && frame === "interpolation") {
        i++;
        stack.pop();
        at_top("#{}");
      } else if (input[i] === '"' || input[i] === "'") {
        at_top(input[i]);
        out[i] = "string";
        stack.push(input[i++] as Frame);
      } else {
        if (!SPACE_CHARS.includes(input[i])) at_top(input[i]);
        i++;
      }
    }
  }
  return unknown ? null : out;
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
    for (let seed = 1; seed <= 600; seed++) {
      const input = generate(random(seed), 1 + (seed % 120));
      check_tokens(`seed ${seed}`, input);
      expect([seed, decode(render(input))]).toEqual([seed, input]);
    }
  });

  it("never throws on mutated fixtures, and keeps every character once", () => {
    for (let seed = 1; seed <= 300; seed++) {
      const rand = random(seed);
      const input = mutate(rand, FIXTURES[seed % FIXTURES.length]);
      check_tokens(`seed ${seed}`, input);
      expect([seed, decode(render(input))]).toEqual([seed, input]);
    }
  });

  // `@if` and `@else` chains with spaces and comments between their blocks
  const pick = (rand: () => number, from: string[]) => from[Math.floor(rand() * from.length)];
  const if_chain = (rand: () => number) => {
    let out = "";
    for (let n = 1 + Math.floor(rand() * 3); n > 0; n--) {
      out += pick(rand, ["@if $x ", "@else if $y ", "@elseif $y ", "@else ", ".q "]) + "{ a: b; }";
      for (let m = Math.floor(rand() * 4); m > 0; m--) {
        out += pick(rand, [" ", "\n", "/* #{$z} */", '/* #{"z */', "// c #{\n", "/* a */", "/*/"]);
      }
    }
    out += pick(rand, [
      "@else { a: c; }",
      "@else if $y { }",
      "@elsea { }",
      "@ELSE { }",
      ".e { }",
      "",
    ]);
    out += pick(rand, ["", "@else", "/* #{", '"', "}"]);
    return rand() < 0.5 ? `.a { ${out} }` : out;
  };
  for (const [name, generated] of [
    ["", (rand: () => number, size: number) => generate(rand, size)],
    [" after `@if` blocks", (rand: () => number) => if_chain(rand)],
  ] as const) {
    it(`ends comments, strings, interpolations and urls where Sass ends them${name}`, () => {
      let checked = 0;
      for (let seed = 1; checked < 600; seed++) {
        const input = generated(random(seed), 1 + (seed % 80));
        if (input.includes("--")) continue;
        const want = reference_extents(input);
        if (want === null) continue;
        checked++;
        const got = extents(input);
        for (let k = 0; k < input.length; k++) {
          if (/\s/.test(input[k])) continue;
          if (got[k] !== want[k]) {
            throw new Error(
              `seed ${seed}: offset ${k} is ${got[k]}, Sass reads ${want[k]} in ${JSON.stringify(input)}`,
            );
          }
        }
      }
    });
  }

  it("never lets an unclosed string or line comment color the next line", () => {
    for (let seed = 1; seed <= 300; seed++) {
      let prefix = generate(random(seed), 1 + (seed % 30));
      while (/\/\*|#\{|url\(|--|\{/.test(prefix)) {
        prefix = prefix.replace(/\/\*|#\{|url\(|--|\{/g, "");
      }
      const eol = ["\n", "\r\n", "\r"][seed % 3];
      for (const opener of ['"open', "'open", "// open"]) {
        // two line ends, as an escaped one carries a string on
        const input = `${prefix}${eol}${eol}}}}}.r {${eol}a: ${opener}${eol};b: c;`;
        const result = read(input);
        const n = result.tokens.length;
        const last = [n - 12, n - 9, n - 6, n - 3].map((t) => result.token_types[result.tokens[t]]);
        expect([seed, opener, last]).toEqual([
          seed,
          opener,
          ["property", "punctuation", "identifier", "punctuation"],
        ]);
      }
    }
  });

  it("gives a block's closing brace back from any nest inside it", () => {
    // text that opens nothing a line end or a closing brace would not end,
    // also where two pieces meet
    const opens = /\/\*|#\{|url\(|--|\{|\}/;
    const pieces = PIECES.filter((p) => !opens.test(p));
    for (let seed = 1; seed <= 300; seed++) {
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
});

describe("linear time", () => {
  const units: Record<string, string> = {
    rules: ".a { color: red; &:hover { b: c } }\n",
    compact: "a{color:red;b:hover{x:y}}",
    selector_words: "a b c d e f ",
    selector_parts: "a.b c#d e:f g::h i>j k+l m~n o[p] &-q %r ",
    ambiguous: "a:b c d ",
    ambiguous_strings: "a:b \"x{\" 'y;' ",
    ambiguous_interpolations: 'a:b #{c} #{"}"} ',
    ambiguous_comments: "a:b /* { */ // ;\n",
    ambiguous_string_interpolations: "a:b \"#{c}\" '#{d}' ",
    colon_names: "a:",
    colon_dashes: "a:-",
    interpolated_names: "#{a}-b: c; ",
    interpolated_name_strings: '#{"a"}-b: c; ',
    declarations: "a: b; c : d; e:f; ",
    open_interpolations: "#{",
    braces_in_open_interpolations: "#{--{",
    open_interpolations_in_values: "a: #{",
    open_strings: '"a\n',
    open_strings_in_values: "a: 'b\n",
    open_strings_in_interpolations: 'a: #{"b\n',
    comments: "/* a */ // b\n",
    open_comments: "/* a ",
    open_parens: "a: b(",
    open_brackets: "a: [",
    values: "a: math.div(1px, 2) map.$x -$y -1 --z #fff 1.5e3 !important; ",
    maps: "$m: (a: 1, 'b': (c: 2)); ",
    keys_after_spaces: "a: (b    : c); ",
    urls: "a: url(x.png) url( 'y' ) url($z) url(a;b); ",
    open_urls: "a: url(",
    url_words: "a: url(x y ",
    url_interpolations: "a: url(#{x}/y.png) ",
    urls_in_url_interpolations: "a: url(#{",
    escaped_quotes_in_url_interpolations: "url(#{\\'.",
    escaped_quotes_in_url_interpolations_after_colons: 'a:url(#{\\".',
    urls_in_interpolations: "}{#{url(//",
    urls_in_calls_after_colons: "{a:url(URL(/*",
    interpolations_in_strings_in_url_interpolations: "url(#{'//#{",
    comment_ends_in_url_interpolations: "{url(#{*//",
    comment_ends_in_urls_in_interpolations: "{#{url(*/\n",
    urls_in_string_interpolations: "#{\"//#{uRl(\\'",
    urls_in_custom_property_interpolations: "--#{url(//",
    urls_after_colons: ".a{b:url(http://x/a.png)}",
    urls_in_selectors: ".a { b:url(//x) { c: d } }\n",
    dashes: "-",
    minus_runs: "a: - - -1 -a -$b; ",
    words_in_values: "a: b c d e; ",
    pseudo_args: "a:not(b:not(c)) ",
    open_pseudo_args: ":not(",
    attributes: '[a="b"] ',
    open_attributes: "[a",
    parents: "&-x &__y &:hover & ",
    at_rules:
      "@use 'a' as b; @include c.d(1) using ($e) { } @if $a == b { } @else if c { } @else { } ",
    if_chains: "@if a { } /* #{b} */ @else if c { } // d\n@else { } ",
    comments_after_if_blocks: "@if a { } /* #{b} */ ",
    open_comments_after_if_blocks: "@if a { } /* ",
    loops: "@each $a, $b in $c { } @for $i from 1 through 3 { } @while $i > 0 { } ",
    media: "@media screen and (min-width: $a + 1px) { a { b: c } } ",
    forwards: '@forward "a" as b-* show c, $d hide e; ',
    custom_properties: "--a: { b: c; } $d; ",
    open_custom_braces: "--a: {",
    comment_interpolations: "/* #{a} */ ",
    open_comment_interpolations: "/* #{ ( ",
    module_variables: "a.$b: c; ",
    escapes: '.a\\:b "\\41 x\\"" ',
    quotes: '"',
    single_quotes: "'",
    braces: "{",
    closing_braces: "}",
    semicolons: ";",
    colons: ":",
    hashes: "#",
    dollars: "$",
    dots: ".",
    ats: "@",
    bangs: "!",
    backslashes: "\\",
    non_ascii: "é ü 😀 ",
  };
  // runs that need text around them, [before, unit, after]
  const framed: Record<string, [string, string, string]> = {
    words_in_a_block: ["x {", "b c d ", "}"],
    ambiguous_in_a_block: ["x {", "a:b ", "}"],
    word_before_spaces: ["a: (b", " ", ": c)"],
    name_before_spaces: ["x { a", " ", ": b }"],
    name_before_comments: ["x { a", "/* c */", ": b }"],
    colon_before_spaces: ["x { a: ", " ", "b }"],
    long_name: ["x { ", "a", ": b }"],
    long_url: ["a: url(", "a", ")"],
    long_value: ["a: ", "b ", ";"],
    long_string: ['a: "', "b", '"'],
    long_comment: ["/*", " ", "*/"],
    hex_escapes_before_line_ends_in_ambiguous_strings: ["x {", 'a:b "\\41\n"c; ', "}"],
    escaped_interpolations_in_ambiguous_strings: ["x {", "a:b '\\#{' ; ", "}"],
    line_comment_openers_in_urls_after_colons: ["x {", "b:url(//x);", "}"],
    block_comment_openers_in_urls_after_colons: ["x {", "b:url(/*x);", "}"],
    urls_after_interpolated_names: ["x {", "#{a}:url(//x);", "}"],
    urls_after_interpolations_after_colons: ["x {", "b:#{a}url(//x);", "}"],
    calls_after_semicolons_in_urls: ["x { a:b ", ';$c"b:url(', "}"],
    escaped_quotes_in_url_interpolations_after_semicolons: ["x {", "a:url(x;#{\\'.", "}"],
    escaped_quotes_in_strings_in_url_interpolations: ["x {", "a:url(#{\"#{\\'.", "}"],
    comment_ends_in_interpolated_names: ["x {", "#{a(*/{'", "}"],
    comment_ends_in_interpolated_names_with_escapes: ["x {", '#{*a:*/\\"{', "}"],
    comment_ends_in_value_interpolations: ["x {", "a:#{b(*/{'", "}"],
    property_hacks: ["x {", "*zoom: 1; .a:b { } #c:d; :e { } ", "}"],
    property_hacks_before_names: ["x {", "*a .b #c :d ", "}"],
    long_custom_name: ["x { --", "a", ": b }"],
    custom_names_before_selectors: ["x {", "--a b ", "}"],
    comments_before_else: ["x { @if a { } ", "/* #{b} */ // c\n", "@else { } }"],
    comments_after_if_blocks_in_a_block: ["x { @if a { } ", "/* #{b} */ ", "}"],
    comment_ends_in_string_interpolations: ["x {", 'a:b "#{c(*/"{\'', "}"],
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

// a look-ahead passes an escape in at most a read for each character its state
// does something with, whatever character follows the `\`, so text full of
// escapes costs a bounded number of reads a character. a run of hex escapes in a
// value costs the most, about 76 reads a character, so it has its own bound
describe("escapes in a look-ahead", () => {
  const runs: Record<string, [string, string, string, number?]> = {
    names: ["x {", "e\\", "}"],
    top_level_names: ["", "e\\", ""],
    names_before_colons: ["x {", "a\\a:b ", "}"],
    words_in_values: ["x { a:b ", "c\\~", "}"],
    urls: ["x {", "b:url(\\x:y", "}"],
    strings: ["x { a:b ", '"\\~\\41 " ', "}"],
    interpolations: ["x {", "#{\\~", "}"],
    words_in_expressions: ["x { a: ", "b\\~ ", "}"],
    control_characters_in_names: ["x {", "e\\\x01", "}"],
    hex_escapes_in_values: ["x { a:b ", "\\0", "}", 80],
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
  const tail = ".x { y: z; @include m(1) { a: b; } }\n// c\n$v: map.get($m, k);\n".repeat(80);
  const shapes: Record<string, (depth: number) => string> = {
    blocks: (d) => "a {".repeat(d) + "}".repeat(d),
    selectors_and_declarations: (d) => "a { b: c; ".repeat(d) + "}".repeat(d),
    interpolations: (d) => "a: " + "#{".repeat(d) + "}".repeat(d) + ";\n",
    parens: (d) => "a: " + "(".repeat(d) + ")".repeat(d) + ";\n",
    pseudo_args: (d) => "a" + ":not(".repeat(d) + ")".repeat(d) + " {}\n",
    comment_interpolations: (d) => "/* " + "#{(".repeat(d) + ")}".repeat(d) + " */\n",
    nested_properties: (d) => "a { " + "b: {".repeat(d) + "}".repeat(d) + " }\n",
    if_blocks: (d) => "@if a { ".repeat(d) + "} /* #{b} */ ".repeat(d) + "\n",
    strings_in_interpolations: (d) => 'a: "' + '#{"'.repeat(d) + '"}'.repeat(d) + '";\n',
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
    escapes_in_top_level_names: ["a", escapes, " {}"],
    escapes_in_names: ["x { a", escapes, ": b; }"],
    escapes_in_hacked_names: ["x { *a", escapes, ": b; }"],
    escapes_in_name_interpolations: ["x { a#{", escapes, "}: b; }"],
    escapes_in_words_after_colons: [".x { a:b", escapes, "}"],
    escapes_in_urls_after_colons: ["x { a:b url(", escapes, ")}"],
    escapes_in_url_bodies: ["x { a:b url(#{url(c)}", escapes, ")}"],
    escapes_in_value_interpolations: ["x { a:#{", escapes, "}}"],
    escapes_in_custom_names: ["x { --a", escapes, ":b}"],
    escapes_in_custom_name_interpolations: ["x { --a#{", escapes, "}:b}"],
    escapes_in_words_in_values: ["$v: a", escapes, ";"],
    escapes_in_urls_in_values: ["$v: url(", escapes, ");"],
    escapes_in_included_mixins: ["@include a", escapes, ";"],
    escapes_in_strings_after_colons: ['x { a:b "', escapes, '"}'],
    escapes_in_strings_in_name_interpolations: ['x { a#{"', escapes, '"}:b}'],
    escapes_in_strings_in_value_interpolations: ['x { a:#{"', escapes, '"}}'],
    escapes_in_strings_in_url_interpolations: ['x { a:b url(#{"', escapes, '"})}'],
    escapes_in_strings_in_value_urls: ['$v: url(#{"', escapes, '"});'],
    line_ends_in_strings: ['x { a:b "', "c\\\n", '"}'],
    words_in_values: ["x { a:b ", "c ", "}"],
    strings_in_values: ["x { a:b ", "\"c\" 'd' ", "}"],
    interpolations_in_values: ["x { a:b ", "#{c} ", "}"],
    interpolations_in_names: ["x { a", "#{b}c", ":d}"],
    urls_in_values: ["x { a:b url(", "c;", ")}"],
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
    interpolations: "a{b:" + "#{".repeat(90) + "}".repeat(90) + "}",
    selectors_and_declarations: "a{b:c;".repeat(90) + "}".repeat(90),
  };
  for (const [name, input] of Object.entries(nests)) {
    it(`gives the tokens a plain run does past 90 nested ${name.replace(/_/g, " ")}`, () => {
      expect(watched(input).tokens).toEqual(plain(input));
    });
  }
});
