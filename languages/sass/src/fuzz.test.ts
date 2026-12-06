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
  "@import",
  "@return",
  "using",
  "as",
  "with",
  "from",
  "through",
  "hover",
  " ",
  " ",
  "  ",
  "\t",
  "\n",
  "\n",
  "\n  ",
  "\n    ",
  "\n\t",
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
  "=",
  "+",
  "{",
  "}",
  "(",
  ")",
  "[",
  "]",
  ">",
  "~",
  "*",
  "/",
  "-",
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
  .filter((f) => f.endsWith(".sass"))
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
  const { result } = counted_read(input);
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
const blank = (c: string | undefined) => c === " " || c === "\t";

// the end of the line break at `k`, a `\r\n` taken whole
const past_line_end = (input: string, k: number) => (input.startsWith("\r\n", k) ? k + 2 : k + 1);

// a string from its quote at `at`, as dart-sass reads it: to its quote or
// its line end, a hex escape taking the one space or line end after it.
// returns where it ends
function string_end(input: string, at: number, out: string[]) {
  const quote = input[at];
  out[at] = "string";
  let i = at + 1;
  while (i < input.length) {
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
    } else if (input[i] === quote) {
      out[i++] = "string";
      return i;
    } else if (at_line_end(input, i)) return i;
    else out[i++] = "string";
  }
  return i;
}

// where `important`, `IMPORTANT` or `Important` follows the `!` at `at` past
// spaces, line ends and comments, as dart-sass's _importantExpression reads
// them, when a line end comes before it, else -1
function important_after(input: string, at: number) {
  let k = at + 1;
  let lines = false;
  for (;;) {
    if (blank(input[k])) k++;
    else if (at_line_end(input, k)) {
      lines = true;
      k++;
    } else if (input.startsWith("/*", k)) {
      const end = input.indexOf("*/", k + 2);
      if (end < 0) return -1;
      k = end + 2;
    } else if (input.startsWith("//", k)) {
      while (k < input.length && !at_line_end(input, k)) k++;
    } else break;
  }
  const word = ["important", "IMPORTANT", "Important"].some((w) => input.startsWith(w, k));
  return lines && word ? k : -1;
}

// `#{` and a plain name and `}`, the one interpolation the reference reads,
// in a loud comment
const PLAIN_INTERPOLATION = /^#\{[^"'#{}*/\\\n\r\f]*\}/;

// comments and strings as dart-sass reads them, or null for input that
// holds what may carry a statement over a line end (brackets,
// interpolation outside a comment, a trailing comma or operator, a variable,
// an at-rule or `!` other than before line ends and `important`) or reads raw
// (`--`, `url(`). a comment that starts a line
// goes on over the lines indented deeper than it, past blank lines, and
// reads `#{}`; one inside a statement ends at its line end or at `*/`, and
// reads none. `!` before line ends, comments and `important` carries a
// declaration over the line ends, and the comments are inside it. `\` before
// a statement makes it a style rule and escapes nothing, inside one it
// escapes the character after it
function reference_extents(input: string) {
  if (/[([$@;]|url\(|--/.test(input)) return null;
  for (const line of input.split(/\r\n|\r|\n|\f/)) {
    if (/([,+\-*/%<>=:]|\band|\bor|\bnot)\s*(?:\/\/.*)?$/.test(line)) return null;
    // a stray bracket or `/` leaves a statement unstarted, which Sass refuses
    if (/^\s*(?:[{}\])]|\/(?![/*]))/.test(line)) return null;
  }
  const out = new Array<string>(input.length).fill("code");
  let i = 0;
  let line_start = true;
  while (i < input.length) {
    if (line_start) {
      let k = i;
      while (blank(input[k])) k++;
      if (k >= input.length) break;
      if (at_line_end(input, k)) {
        i = past_line_end(input, k);
        continue;
      }
      line_start = false;
      const column = k - i;
      const loud = input.startsWith("/*", k);
      if (!loud && !input.startsWith("//", k)) {
        i = input[k] === "\\" ? k + 1 : k;
        continue;
      }
      // the comment's lines, each read from its text to its line end
      let from = k;
      let closed = -1;
      for (;;) {
        let end = from;
        while (end < input.length && !at_line_end(input, end)) {
          if (loud && input.startsWith("*/", end) && end >= k + 2) {
            closed = end + 2;
            break;
          }
          if (loud && input.startsWith("#{", end)) {
            const interpolation = PLAIN_INTERPOLATION.exec(input.slice(end));
            if (interpolation === null) return null;
            for (let n = from; n < end; n++) out[n] = "comment";
            end += interpolation[0].length;
            from = end;
            continue;
          }
          end++;
        }
        for (let n = from; n < (closed >= 0 ? closed : end); n++) out[n] = "comment";
        i = end;
        if (closed >= 0 || end >= input.length) break;
        // past blank lines to the next line's text
        let next = past_line_end(input, end);
        let indent = 0;
        for (;;) {
          indent = 0;
          while (blank(input[next + indent])) indent++;
          if (next + indent < input.length && at_line_end(input, next + indent)) {
            next = past_line_end(input, next + indent);
          } else break;
        }
        if (next + indent >= input.length || indent <= column) break;
        from = next + indent;
      }
      // a comment that ends at a line end starts the next statement there
      if (closed >= 0) {
        // text after `*/` on its line is an error in Sass
        let after = closed;
        while (blank(input[after])) after++;
        if (after < input.length && !at_line_end(input, after)) return null;
        i = closed;
        // and the lines indented deeper than the comment, past blank lines,
        // hold only spaces and comments, which read no `#{}`
        for (;;) {
          let next = i;
          while (next < input.length && (blank(input[next]) || at_line_end(input, next))) next++;
          const start = input.lastIndexOf("\n", next - 1) + 1;
          if (next >= input.length || start <= i || next - start <= column) break;
          if (/[\r\f]/.test(input.slice(i, next))) return null;
          const line_end = input.slice(next).search(/[\n\r\f]/);
          const stop = line_end < 0 ? input.length : next + line_end;
          const text = input.slice(next, stop);
          if (!/^(?:[ \t]|\/\*(?:(?!\*\/)[^])*\*\/|\/\/.*)*$/.test(text)) return null;
          for (let n = next; n < stop; n++) out[n] = "comment";
          i = stop;
        }
      }
      continue;
    }
    const c = input[i];
    if (at_line_end(input, i)) {
      i = past_line_end(input, i);
      line_start = true;
    } else if (input.startsWith("#{", i)) {
      return null;
    } else if (c === "!" && important_after(input, i) < 0) {
      // a `!` the reference does not know, one with no line end before
      // `important` or outside a declaration
      return null;
    } else if (c === "!") {
      // only a declaration's value reads `!important`, so the reference
      // knows a `!` carried over a line end in an indented `name: value` line
      const line = input.lastIndexOf("\n", i) + 1;
      if (!/^[ \t]+[a-z][a-z-]*[ \t]*:[ \t]/.test(input.slice(line, i))) return null;
      if (/[\r\f]/.test(input.slice(line, i))) return null;
      const to = important_after(input, i);
      if (/[\w-]/.test(input[to + 9] ?? "")) return null;
      for (let k = i + 1; k < to; ) {
        if (input.startsWith("/*", k)) {
          const end = input.indexOf("*/", k + 2) + 2;
          while (k < end) out[k++] = "comment";
        } else if (input.startsWith("//", k)) {
          while (k < input.length && !at_line_end(input, k)) out[k++] = "comment";
        } else k++;
      }
      i = to + 9;
    } else if (input.startsWith("//", i)) {
      while (i < input.length && !at_line_end(input, i)) out[i++] = "comment";
    } else if (input.startsWith("/*", i)) {
      const end = input.indexOf("*/", i + 2);
      const stop = end < 0 ? input.length : end + 2;
      while (i < stop) out[i++] = "comment";
    } else if (c === '"' || c === "'") {
      const from = i;
      i = string_end(input, i, out);
      if (input.slice(from, i).includes("#{")) return null;
    } else if (c === "\\") {
      i += i + 1 < input.length && !at_line_end(input, i + 1) ? 2 : 1;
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
// a run past a thousand reads a character throws, so a loop that would never
// end fails the test that finds it
const counted_read = (input: string) => {
  let reads = 0;
  const count = (n: number) => {
    reads += n;
    if (reads > 1000 * (input.length + 1)) {
      throw new Error(`no end after ${reads} reads of ${JSON.stringify(input.slice(0, 200))}`);
    }
  };
  const members: Record<string, unknown> = {
    length: input.length,
    charCodeAt: (index: number) => {
      count(1);
      return input.charCodeAt(index);
    },
    codePointAt: (index: number) => {
      count(1);
      return input.codePointAt(index);
    },
    charAt: (index: number) => {
      count(1);
      return input.charAt(index);
    },
    startsWith: (search: string, from?: number) => {
      count(search.length);
      return input.startsWith(search, from);
    },
    indexOf: (search: string, from = 0) => {
      const at = input.indexOf(search, from);
      count((at < 0 ? input.length : at + search.length) - from);
      return at;
    },
    lastIndexOf: (search: string, from = input.length) => {
      const at = input.lastIndexOf(search, from);
      count(from - (at < 0 ? 0 : at) + 1);
      return at;
    },
    includes: (search: string, from = 0) => {
      const at = input.indexOf(search, from);
      count((at < 0 ? input.length : at + search.length) - from);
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
        count(1);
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

  it("ends a `!` whose line end and blank lines end the input", () => {
    for (const input of ["$a: b!\n", ".a\n  b: c!\n  \n\n", "@for a!\r\n", "$a: b ! \n "]) {
      const { result } = counted_read(input);
      expect([input, tokens_of(result).at(-1)?.[0]]).toEqual([input, "keyword"]);
    }
  });

  it("ends at the input's end anywhere in a fixture, with a line end or a blank line after it", () => {
    for (const fixture of FIXTURES) {
      for (let k = 0; k <= fixture.length; k++) {
        for (const end of ["", "\n", "\n\n  "]) {
          const input = fixture.slice(0, k) + end;
          expect(steps(input) / Math.max(input.length, 1)).toBeLessThan(64);
        }
      }
    }
  });

  // rules whose declarations end in `!` with comments, some with `#{` in
  // them, and line ends before `important` or the next line
  const pick = (rand: () => number, from: string[]) => from[Math.floor(rand() * from.length)];
  const flags = (rand: () => number) => {
    let out = ".a\n";
    for (let n = 1 + Math.floor(rand() * 4); n > 0; n--) {
      out += pick(rand, ["  b: c", "  b: c !", "  b: c ! ", "  /* #{x} */", "  // #{x"]);
      for (let m = Math.floor(rand() * 5); m > 0; m--) {
        out += pick(rand, [
          " ",
          "\n",
          "\n  ",
          "\n    ",
          "/* #{x} */",
          '/* #{"x */',
          "// #{x",
          "/* a\n  */",
          "/* #{x}",
        ]);
      }
      out += pick(rand, ["important", "importanta", "e: f", "IMPORTANT", "Important", ""]) + "\n";
    }
    return out;
  };
  for (const [name, generated] of [
    ["", (rand: () => number, size: number) => generate(rand, size)],
    [", between `!` and `important` too", (rand: () => number) => flags(rand)],
  ] as const) {
    it(`ends comments and strings where Sass ends them, by indentation too${name}`, () => {
      let checked = 0;
      for (let seed = 1; checked < 600; seed++) {
        const input = generated(random(seed), 1 + (seed % 80));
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
      while (/\/\*|#\{|url\(|--|[([]/.test(prefix)) {
        prefix = prefix.replace(/\/\*|#\{|url\(|--|[([]/g, "");
      }
      const eol = ["\n", "\r\n", "\r"][seed % 3];
      for (const opener of ['"open', "'open", "// open"]) {
        const input = `${prefix}${eol}${eol}.r${eol}  a: ${opener}${eol}  b: c`;
        const result = read(input);
        const n = result.tokens.length;
        const last = [n - 9, n - 6, n - 3].map((t) => result.token_types[result.tokens[t]]);
        expect([seed, opener, last]).toEqual([
          seed,
          opener,
          ["property", "punctuation", "identifier"],
        ]);
      }
    }
  });

  it("reads a line at the top level as alone after any line that ends", () => {
    // text that opens nothing a line end would not end, also where two pieces
    // meet, and that ends no line where a statement goes on
    const opens =
      /\/\*|#\{|url\(|--|[([$@!]|^\s*\/\/|\n\s*\/\/|(?:[,+\-*/%<>=:\\]|\band|\bor|\bnot)\s*(?:\/\/.*)?$/;
    // `=` and `+` declare and include mixins, whose names may come on the
    // next line
    const pieces = PIECES.filter((p) => !/\/\*|#\{|url\(|--|[([$@!=+]/.test(p));
    for (let seed = 1; seed <= 300; seed++) {
      const rand = random(seed);
      let line = generate(rand, 1 + (seed % 40), pieces);
      while (opens.test(line) || /[\n\r]/.test(line)) {
        line = generate(rand, 1 + (seed % 40), pieces);
      }
      const input = `.a\n  ${line}\n\n.x\n  y: z`;
      const result = read(input);
      const n = result.tokens.length;
      const last = Array.from({ length: 4 }, (_, i) => {
        const t = n - 12 + 3 * i;
        return [
          result.token_types[result.tokens[t]],
          input.slice(result.tokens[t + 1], result.tokens[t + 2]),
        ];
      });
      expect([seed, line, last]).toEqual([
        seed,
        line,
        [
          ["selector_class", ".x"],
          ["property", "y"],
          ["punctuation", ":"],
          ["identifier", "z"],
        ],
      ]);
    }
  });
});

describe("linear time", () => {
  const units: Record<string, string> = {
    rules: ".a\n  color: red\n  &:hover\n    b: c\n",
    selector_words: "a b c d e f ",
    selector_parts: "a.b c#d e:f g::h i>j k+l m~n o[p] &-q %r ",
    selectors_after_commas: ".a,\n",
    declarations: ".a\n  b: c\n  d:e f\n  g :h\n",
    colon_hacks: ".a\n  :b c\n  :hover d\n",
    open_interpolations: "#{",
    open_strings: '"a\n',
    comments: "// a\n  b\n/* c\n  d */\n",
    deep_comments: "        // a\n          b\n",
    blank_lines_after_comments: "// a\n\n",
    blank_indented_lines_after_comments: "// a\n      \n",
    indentation: "                                        a\n",
    tabs: "\t\t\t\t\t\t\t\t\t\t\t\t\t\t\t\t\t\t\t\t\t\t\t\t\t\t\t\t\t\t\t\t\t\t\t\ta\n",
    open_comments: "/* a ",
    open_parens: "$a: b(",
    open_brackets: "$a: [",
    values: "$a: math.div(1px, 2) map.$x -$y -1 --z #fff 1.5e3 !important\n",
    operators_at_line_ends: "$a: 1 +\n  2 -\n",
    maps: "$m: (a: 1,\n  'b': (c: 2))\n",
    urls: "$a: url(x.png) url( 'y' ) url($z) url(a;b)\n",
    open_urls: "$a: url(",
    escaped_quotes_in_url_interpolations: "url(#{\\'.",
    interpolations_in_strings_in_url_interpolations: "url(#{'//#{",
    comment_ends_in_url_interpolations: "{url(#{*//",
    urls_in_string_interpolations: "#{\"//#{uRl(\\'",
    flags_before_line_ends: ".a\n  b: c!\n  d: e!\n    important\n",
    minus_runs: "$a: - - -1 -a -$b\n",
    at_rules: "@use 'a' as b\n+c.d(1) using ($e)\n=f\n@if $a == b\n@else if c\n@else\n",
    loops: "@each $a, $b in $c\n@for $i from 1 through 3\n@while $i > 0\n",
    open_loops: "@each $a",
    imports: "@import a b, 'c' screen and (d: 1), print, url(e) f\n",
    media: "@media screen and (min-width: $a + 1px)\n  a\n    b: c\n",
    custom_properties: ".a\n  --b: { c; } $d\n",
    open_custom_braces: ".a\n  --b: {",
    escapes: '.a\\:b "\\41 x\\"" ',
    quotes: '"',
    single_quotes: "'",
    colons: ":",
    hashes: "#",
    plus: "+",
    equals: "=",
    backslashes: "\\",
    non_ascii: "é ü 😀 ",
  };
  // runs that need text around them, [before, unit, after]
  const framed: Record<string, [string, string, string]> = {
    long_name: [".x\n  ", "a", ": b\n"],
    long_selector_line: [".x\n  ", "a", "\n"],
    long_value: [".x\n  a: ", "b ", "\n"],
    comments_before_important: [".x\n  a: b !\n", "  /* #{c} */ // d\n", "  important\n"],
    comments_after_flags: [".x\n  a: b !\n", "  /* #{c} */ // d\n", ""],
    flags_before_comments: [".x\n", "  a: b !\n  /* #{c} */\n", ""],
    flags_before_open_comments: [".x\n", "  a: b !\n/*\n", ""],
    flags_before_open_comments_at_the_top: ["", "a!\n/*\r\n", ""],
    long_string: ['$a: "', "b", '"'],
    long_comment: ["// ", "a", "\n"],
    long_comment_line: ["/*", " ", "*/"],
    long_indentation_before_comments: ["", " ", "// a\n b\n"],
    long_indentation_after_comments: ["// a\n", " ", "b\n"],
    long_blank_runs_after_comments: ["  // a\n", "\n", "    b\n"],
    long_colon_hack_name: [".x\n  :", "a", " b\n"],
    long_hack_name: [".x\n  *", "a", ": b\n"],
    long_url: ["$a: url(", "a", ")"],
    long_interpolated_name: [".x\n  ", "#{a}b", ": c\n"],
    long_nested_interpolated_name: [".x\n  ", "#{a#{b}c}d", ": e\n"],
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
// escapes costs a bounded number of reads a character
describe("escapes in a look-ahead", () => {
  const runs: Record<string, [string, string, string]> = {
    names: [".x\n  ", "e\\", "\n"],
    top_level_names: ["", "e\\", ""],
    names_before_colons: [".x\n  ", "a\\a:b ", "\n"],
    interpolations: [".x\n  ", "#{\\~", "\n"],
    words_in_values: ["$a: ", "b\\~ ", ""],
    urls: ["$a: url(", "\\x:y", ""],
    control_characters_in_names: [".x\n  ", "e\\\x01", "\n"],
  };
  for (const [name, [before, unit, after]] of Object.entries(runs)) {
    it(`reads escapes in ${name.replace(/_/g, " ")} in a bounded number of reads a character`, () => {
      const input = before + unit.repeat(Math.ceil(8000 / unit.length)) + after;
      expect(steps(input) / input.length).toBeLessThan(48);
    });
  }
});

// core's state stack starts with 256 states and grows, so deep nesting closes
// back to where it opened and the tail reads as it would alone
describe("past the state stack", () => {
  const tail = ".x\n  y: z\n  +m(1)\n    a: b\n// c\n  d\n$v: map.get($m, k)\n".repeat(80);
  const shapes: Record<string, (depth: number) => string> = {
    interpolations: (d) => "$a: " + "#{".repeat(d) + "}".repeat(d) + "\n",
    parens: (d) => "$a: " + "(".repeat(d) + ")".repeat(d) + "\n",
    parens_over_lines: (d) => "$a: " + "(\n".repeat(d) + ")".repeat(d) + "\n",
    pseudo_args: (d) => "a" + ":not(".repeat(d) + ")".repeat(d) + "\n",
    comment_interpolations: (d) => "/* " + "#{(".repeat(d) + ")}".repeat(d) + " */\n",
    strings_in_interpolations: (d) => '$a: "' + '#{"'.repeat(d) + '"}'.repeat(d) + '"\n',
    custom_braces: (d) => ".a\n  --b: " + "{".repeat(d) + "}".repeat(d) + "\n",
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
// stack as deep at the end of a long statement as at its start, and the
// indentation a line or a comment counts adds no state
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
    escapes_in_top_level_names: ["a", escapes, "\n"],
    escapes_in_names: [".x\n  a", escapes, ": b\n"],
    escapes_in_hacked_names: [".x\n  *a", escapes, ": b\n"],
    escapes_in_name_interpolations: [".x\n  a#{", escapes, "}: b\n"],
    escapes_in_custom_names: [".x\n  --a", escapes, ":b\n"],
    escapes_in_words_in_values: ["$v: a", escapes, "\n"],
    escapes_in_urls_in_values: ["$v: url(", escapes, ")\n"],
    escapes_in_included_mixins: ["+a", escapes, "\n"],
    escapes_in_strings_in_name_interpolations: ['.x\n  a#{"', escapes, '"}:b\n'],
    words_in_values: [".x\n  a: b ", "c ", "\n"],
    interpolations_in_names: [".x\n  a", "#{b}c", ":d\n"],
    nested_interpolations_in_names: [".x\n  a", "#{b#{c}}d", ":e\n"],
    escapes_in_nested_name_interpolations: [".x\n  a#{b#{", escapes, "}}: c\n"],
    indentation: ["", " ", "a\n"],
    indentation_in_a_comment: ["// a\n", " ", "b\n"],
    blank_lines_in_a_comment: ["  // a\n", "\n   ", "b\n"],
    lines_of_a_comment: ["// a", "\n  b", "\n"],
    colon_hack_names: [".x\n  :a", "b", " c\n"],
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
    parens: "$a: " + "(".repeat(90) + ")".repeat(90),
    interpolations: "$a: " + "#{".repeat(90) + "}".repeat(90),
    indentation: Array.from({ length: 90 }, (_, i) => " ".repeat(i) + "a").join("\n"),
  };
  for (const [name, input] of Object.entries(nests)) {
    it(`gives the tokens a plain run does past 90 nested ${name.replace(/_/g, " ")}`, () => {
      expect(watched(input).tokens).toEqual(plain(input));
    });
  }
});
