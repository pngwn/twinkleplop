// seeded property tests for the grammars whose quoted text ends at the line
// break. FUZZ_RUNS, FUZZ_SEED and FUZZ_LONG widen a local run, CI keeps the
// defaults.

import { describe, expect, test } from "vitest";
import fc from "fast-check";
import { make_token_view, to_html, tokenize as run_grammar, visible_text } from "@twinkleplop/core";
import type { CompiledGrammar, LanguageFn, RenderOptions } from "@twinkleplop/core";
import * as bash from "@twinkleplop/bash";
import * as css from "@twinkleplop/css";
import * as go from "@twinkleplop/go";
import * as javascript from "@twinkleplop/javascript";
import * as json from "@twinkleplop/json";
import * as markdown from "@twinkleplop/markdown";
import * as mdsvex from "@twinkleplop/mdsvex";
import * as python from "@twinkleplop/python";
import * as svelte from "@twinkleplop/svelte";
import * as toml from "@twinkleplop/toml";
import * as tsx from "@twinkleplop/tsx";
import * as typescript from "@twinkleplop/typescript";

const RUNS = Number(process.env.FUZZ_RUNS ?? 40);
const SEED = Number(process.env.FUZZ_SEED ?? 190);
const params = { numRuns: RUNS, seed: SEED };
// long inputs cost more per run
const few = { numRuns: Math.max(4, Math.ceil(RUNS / 8)), seed: SEED };

interface Package {
  tokenize: () => LanguageFn;
  language: () => (input: string) => string;
  grammar: CompiledGrammar;
}

const PACKAGES: Readonly<Record<string, Package>> = {
  bash,
  css,
  go,
  javascript,
  json,
  markdown,
  mdsvex,
  python,
  svelte,
  toml,
  tsx,
  typescript,
};

const run = new Map<string, LanguageFn>();
const render = new Map<string, (input: string) => string>();
for (const [name, pkg] of Object.entries(PACKAGES)) {
  run.set(name, pkg.tokenize());
  render.set(name, pkg.language());
}

interface Token {
  type: string;
  text: string;
  start: number;
  end: number;
}

// the tokens that start at or after `cut`
function tokens(tokenize: LanguageFn, input: string, cut = 0): Token[] {
  const result = tokenize(input);
  const out: Token[] = [];
  for (let i = 0; i < result.tokens.length; i += 3) {
    const start = result.tokens[i + 1];
    const end = result.tokens[i + 2];
    if (start < cut) continue;
    out.push({
      type: result.token_types[result.tokens[i]],
      text: input.slice(start, end),
      start,
      end,
    });
  }
  return out;
}

// positions differ between the inputs compared, so compare type and text
const read = (list: Token[]) => list.map((token) => [token.type, token.text]);

// type and text with every line break read as a lf, joining same-type neighbours
function read_lf(list: Token[]) {
  const out: [string, string][] = [];
  for (const token of list) {
    const text = token.text.replace(/\r\n?/g, "\n");
    if (text === "") continue;
    const last = out.at(-1);
    if (last?.[0] === token.type) last[1] += text;
    else out.push([token.type, text]);
  }
  return out;
}

// ---------------------------------------------------------------------------
// inputs
// ---------------------------------------------------------------------------

const HIGH = "\ud83d";
const LOW = "\ude00";
const ASTRAL = "😀";

// code that opens, closes and escapes things in at least one of the grammars
const PIECES: readonly string[] = [
  "'",
  '"',
  "`",
  "'''",
  "\\",
  "\n",
  "\r\n",
  "\r",
  "\t",
  " ",
  "{",
  "}",
  "(",
  ")",
  "[",
  "]",
  "<",
  ">",
  "</",
  "${",
  "$(",
  '$"',
  "$'",
  "//",
  "/*",
  "*/",
  "#",
  "<!--",
  "=",
  ":",
  ";",
  ",",
  "*",
  "_",
  "-",
  "f'",
  "a",
  "Z",
  "0",
  "1.",
  "é",
  ASTRAL,
  "\\" + ASTRAL,
  HIGH,
  LOW,
  "&",
  "<script>",
  "</script>",
  "<p>",
  "<div>",
  "[a](",
  "# ",
  "> ",
  "const ",
];
const code = fc.oneof(
  fc.array(fc.constantFrom(...PIECES), { maxLength: 40 }).map((parts) => parts.join("")),
  fc.string({ unit: "grapheme-ascii", maxLength: 60 }),
  fc.string({ unit: "binary", maxLength: 60 }),
);

// lone halves, and astral chars cut apart by other text. fc.string never
// makes these, it only builds whole code points
const astral = fc.integer({ min: 0x10000, max: 0x10ffff }).map((cp) => String.fromCodePoint(cp));
const split = fc
  .tuple(astral, fc.constantFrom("", "'", '"', "\\", "\n", "`", "{", "<"))
  .map(([char, between]) => char[0] + between + char[1]);
const surrogates = fc
  .array(
    fc.oneof(
      astral,
      split,
      astral.map((char) => "\\" + char),
      astral.map((char) => "\\" + char[0]),
      fc.constantFrom(HIGH, LOW, LOW + HIGH, "'", '"', "`", "\\", "\n", "\r", " ", "a"),
    ),
    { maxLength: 30 },
  )
  .map((parts) => parts.join(""));

// openers that push a state in some grammar, repeated past the 256 deep stack
const OPENERS: readonly string[] = [
  "(",
  "[",
  "{",
  "${",
  "`${",
  "<a>",
  "<p>{",
  "{#if a}",
  "**",
  "*_",
  "[a](",
  '"$(',
  "$(",
  "f'{",
  "<",
  "a<",
  "[[",
  "((",
  '[a](/u "',
  "> ",
];
const deep = fc
  .tuple(fc.constantFrom(...OPENERS), fc.integer({ min: 257, max: 1200 }), code)
  .map(([opener, count, tail]) => opener.repeat(count) + tail);

// one line of max / 3 to max chars. some lines cost time quadratic in their
// length in go and mdsvex (an old cost, listed in the pull request), so the
// default stays short enough for ci, and mdsvex gets a third of it.
// FUZZ_LONG raises both
const LONG = Number(process.env.FUZZ_LONG ?? 12_000);
const long_line = (max: number) =>
  fc
    .tuple(
      fc.array(fc.constantFrom(...PIECES.filter((piece) => !/[\r\n]/.test(piece))), {
        minLength: 1,
        maxLength: 6,
      }),
      fc.integer({ min: Math.ceil(max / 3), max }),
    )
    .map(([parts, length]) => {
      const unit = parts.join("");
      return unit.repeat(Math.ceil(length / unit.length));
    });
const long = long_line(LONG);
const LONG_FOR: ReadonlyMap<string, fc.Arbitrary<string>> = new Map([
  ["mdsvex", long_line(Math.ceil(LONG / 3))],
]);

// ---------------------------------------------------------------------------
// the bar every input has to meet
// ---------------------------------------------------------------------------

const ENTITIES: ReadonlyMap<string, string> = new Map([
  ["&amp;", "&"],
  ["&lt;", "<"],
  ["&gt;", ">"],
  ["&quot;", '"'],
  ["&#39;", "'"],
]);

// the text of the html, checking that it is well formed: one pre and code,
// then only span tags with a plain class, all closed in order, and text with
// every special char escaped
function html_text(html: string): string {
  const open = /^<pre class="[a-z0-9_ -]+"><code>/.exec(html);
  expect(open).not.toBe(null);
  expect(html.endsWith("</code></pre>")).toBe(true);
  const body = html.slice(open![0].length, html.length - "</code></pre>".length);
  const part = /<span class="([a-z0-9_ -]+)">|<\/span>|&(?:amp|lt|gt|quot|#39);|[^<>&"']+/gy;
  let depth = 0;
  let text = "";
  let at = 0;
  while (at < body.length) {
    part.lastIndex = at;
    const found = part.exec(body);
    if (found === null)
      throw new Error(`bad html at ${at}: ${JSON.stringify(body.slice(at, at + 40))}`);
    const piece = found[0];
    if (piece.startsWith("<span")) depth++;
    else if (piece === "</span>") {
      depth--;
      if (depth < 0) throw new Error(`a </span> with nothing open at ${at}`);
    } else text += ENTITIES.get(piece) ?? piece;
    at = part.lastIndex;
  }
  expect(depth).toBe(0);
  return text;
}

// render options that take the overlay renderer instead of the plain one:
// a line overlay and a token overlay over the whole input
const overlay_options = (input: string): RenderOptions => ({
  overlays: [
    { line: 1, class: "hl" },
    { start: 0, end: input.length, class: "mark" },
  ],
});

function meets_the_bar(name: string, input: string) {
  const html = render.get(name)!(input);
  // the same input renders the same, again and from a new instance
  expect(render.get(name)!(input)).toBe(html);
  expect(PACKAGES[name].language()(input)).toBe(html);
  // the html holds the input exactly
  expect(html_text(html)).toBe(input);
  // tokens are in order, do not overlap, and stay inside the input
  const result = run.get(name)!(input);
  let last = 0;
  for (let i = 0; i < result.tokens.length; i += 3) {
    const start = result.tokens[i + 1];
    const end = result.tokens[i + 2];
    expect(start >= last && end > start && end <= input.length).toBe(true);
    last = end;
  }
  // the overlay renderer is well formed too, and holds the text core says is
  // visible (it drops the spaces that end a line)
  if (input.length > 0) {
    const options = overlay_options(input);
    const overlaid = to_html(input, run.get(name)!(input), options);
    expect(overlaid).not.toBe(html);
    expect(html_text(overlaid)).toBe(visible_text(input, run.get(name)!(input), options));
  }
}

describe("every input renders exact, well formed and escaped html, the same each time", () => {
  // these pass on main too: names on Object.prototype once broke a lookup
  // table in the test harness, so they guard the harness, not a grammar
  test.each([["valueOf"], ["__proto__"], ["constructor"]])(
    "%j, a name on Object.prototype, renders as text (a harness guard)",
    (input) => {
      for (const name of Object.keys(PACKAGES)) meets_the_bar(name, input);
    },
  );

  for (const name of Object.keys(PACKAGES)) {
    test.each([
      ["random code", code, params],
      ["lone surrogates and split astral chars", surrogates, params],
      ["nesting past 256 levels", deep, few],
      ["very long lines", LONG_FOR.get(name) ?? long, few],
    ] as const)(
      `${name}: %s`,
      (_kind, input, options) => {
        fc.assert(
          fc.property(input, (text) => meets_the_bar(name, text)),
          options,
        );
      },
      // far above the slowest case alone, so a busy full suite does not time out
      30_000,
    );
  }
});

// ---------------------------------------------------------------------------
// no color bleeds past the line break
// ---------------------------------------------------------------------------

// text inside a quote: no quote, escape, line break or brace of any grammar here
const NOT_IN_BODY: ReadonlySet<string> = new Set([
  "'",
  '"',
  "`",
  "\\",
  "\n",
  "\r",
  "\f",
  "{",
  "}",
  "$",
  String.fromCharCode(0x2028),
  String.fromCharCode(0x2029),
]);
const body = fc
  .string({ unit: "binary", maxLength: 30 })
  .map((text) => [...text].filter((char) => !NOT_IN_BODY.has(char)).join(""));

interface LineCase {
  run: LanguageFn;
  // the line up to its open quote, and fixed text that starts the next line
  // (it closes the expression the quote sat in)
  opens: fc.Arbitrary<[string, string]>;
  // the types the quoted text may have
  types: readonly string[];
  // what ends the quote: a line break, or a blank line for markdown titles
  ends: readonly string[];
  // a backslash before the line break carries the quote on to the next line
  continues: boolean;
}

const opens = (prefixes: string[], quotes: string[], after = "") =>
  fc.constantFrom(
    ...prefixes.flatMap((prefix) =>
      quotes.map((quote): [string, string] => [prefix + quote, after]),
    ),
  );
const QUOTES = ["'", '"'];
const JS = ["const a = ", "f(", "x = [1, ", "return "];
const LINE_ENDS = ["\n", "\r\n", "\r"];
const BLANK_LINES = ["\n\n", "\r\n\r\n", "\r\r", "\n \n", "\n\t\n", "\n>\n", "\n> \n", "\r\n>\r\n"];
const STRING = ["string", "string_escape"];
const TEMPLATE = fc.oneof(
  opens(["<p>{", "{#if a === ", "{@html "], QUOTES, "}</p>\n"),
  opens(["<button onclick={() => f(", "<a href={x + "], QUOTES, ")}>x</a>\n"),
);
const code_line = (run: LanguageFn, opens: LineCase["opens"]): LineCase => ({
  run,
  opens,
  types: STRING,
  ends: LINE_ENDS,
  continues: true,
});

const LINE_CASES: Readonly<Record<string, LineCase>> = {
  javascript: code_line(javascript.tokenize(), opens(JS, QUOTES)),
  typescript: code_line(typescript.tokenize(), opens(JS, QUOTES)),
  tsx: code_line(tsx.tokenize(), opens(JS, QUOTES)),
  "svelte script": code_line(
    svelte.tokenize(),
    opens(
      JS.map((js) => `<script>\n${js}`),
      QUOTES,
    ),
  ),
  "svelte template": code_line(svelte.tokenize(), TEMPLATE),
  "mdsvex template": code_line(mdsvex.tokenize(), TEMPLATE),
  "mdsvex directive": code_line(mdsvex.tokenize(), opens([":a[b](c=", ":a[b](c=1, d="], QUOTES)),
  css: code_line(css.tokenize(), opens(["a { content: ", "@import ", "a[title="], QUOTES)),
  json: code_line(json.tokenize(), opens(['{ "a": ', "[1, ", "{ "], ['"'])),
  python: code_line(
    python.tokenize(),
    opens(["a = ", "f(", "a = r", "a = b", "a = f", "a = rf"], QUOTES),
  ),
  // go bans only a lf in these strings, a raw cr is string text
  go: {
    ...code_line(go.tokenize(), opens(["a := ", "f("], QUOTES)),
    ends: ["\n"],
    continues: false,
  },
  toml: {
    run: toml.tokenize(),
    opens: opens(["a = ", "a = [1, ", "", "a.", "t = { k = "], QUOTES),
    types: [...STRING, "property"],
    ends: ["\n", "\r\n"],
    continues: false,
  },
  markdown: {
    run: markdown.tokenize(),
    opens: opens(["[a](http://x ", "![a](b.png ", "> [a](/u "], QUOTES),
    types: ["url_title"],
    ends: BLANK_LINES,
    continues: false,
  },
  "markdown heading": {
    run: markdown.tokenize(),
    opens: opens(["# [a](http://x ", "## ![a](b.png ", "### *[a](/u "], QUOTES),
    types: ["url_title", "italic url_title"],
    ends: ["\n", "\r\n"],
    continues: false,
  },
  mdsvex: {
    run: mdsvex.tokenize(),
    opens: opens(["[a](http://x ", "[a]: /u ", "> [a](/u "], QUOTES),
    types: ["url_title"],
    ends: BLANK_LINES,
    continues: false,
  },
  "mdsvex heading": {
    run: mdsvex.tokenize(),
    opens: opens(["# [a](http://x ", "## ![a](b.png "], QUOTES),
    types: ["url_title"],
    ends: ["\n", "\r\n"],
    continues: false,
  },
};

describe("an unclosed quote ends at its line break", () => {
  for (const [name, spec] of Object.entries(LINE_CASES)) {
    test(name, () => {
      const { run } = spec;
      const slash = fc.constantFrom("", "\\");
      const ends = fc.constantFrom(...spec.ends);
      fc.assert(
        fc.property(
          spec.opens,
          body,
          slash,
          ends,
          code,
          ([open, after], text, slash, end, tail) => {
            const line = open + text + slash;
            const input = line + end + after + tail;
            if (slash && spec.continues) {
              // carried on: a crlf or a cr reads the same as a lf (a cr with a
              // lf after it is a crlf, so the lf version would hold two breaks)
              fc.pre(!(end === "\r" && (after + tail).startsWith("\n")));
              expect(read_lf(tokens(run, input))).toEqual(
                read_lf(tokens(run, line + "\n" + after + tail)),
              );
              return;
            }
            // the quoted text never takes the line break
            const taking = tokens(run, input).filter(
              (token) =>
                spec.types.includes(token.type) &&
                token.start < line.length + end.length &&
                token.end > line.length,
            );
            expect(read(taking)).toEqual([]);
            // and from the break on, the input reads as if the quote were closed
            const quote = open.at(-1)!;
            const closed = open + text + quote + end + after + tail;
            expect(read(tokens(run, input, line.length))).toEqual(
              read(tokens(run, closed, open.length + text.length + 1)),
            );
          },
        ),
        params,
      );
    });
  }
});

// a template literal in a template expression, with quotes that pair across
// its lines, escapes, and `${ }` holes that nest further template literals
const template_text = fc.constantFrom(
  "a",
  " ",
  "'",
  '"',
  "\n",
  "\r\n",
  "}",
  "$",
  "\\`",
  "\\${",
  "\\\\",
  "//",
  "/*",
  "</p>",
  "<p>",
  ASTRAL,
);
const hole_text = fc.constantFrom("a", " ", "+", "'}'", '"`"', "{ b: 1 }", "f(", ")");
const { template_literal } = fc.letrec<{ template_literal: string; hole: string }>((tie) => ({
  template_literal: fc
    .array(fc.oneof({ maxDepth: 3, depthIdentifier: "tpl" }, template_text, tie("hole")), {
      maxLength: 8,
    })
    .map((parts) => "`" + parts.join("") + "`"),
  hole: fc
    .array(fc.oneof({ maxDepth: 3, depthIdentifier: "tpl" }, hole_text, tie("template_literal")), {
      maxLength: 4,
    })
    .map((parts) => "${" + parts.join("") + "}"),
}));
const TEMPLATE_HOSTS: readonly [string, string][] = [
  ["<p>{", "}</p>"],
  ["<p class={", "}>q</p>"],
  ["{#if ", "}x{/if}"],
  ["{@html ", "}"],
  ["<a href={x + ", "}>x</a>"],
];

describe("a template literal in a template expression closes where its backtick does", () => {
  test.each(["svelte", "mdsvex"])("%s", (name) => {
    const language = run.get(name)!;
    fc.assert(
      fc.property(
        fc.constantFrom(...TEMPLATE_HOSTS),
        template_literal,
        fc.constantFrom("\n", "\r\n"),
        code,
        ([open, close], literal, eol, tail) => {
          const head = open + literal;
          const input = head + close + eol + eol + tail;
          // from the `}` after the closing backtick on, the input reads as
          // it does after a plain expression
          const plain = open + "x";
          expect(read(tokens(language, input, head.length))).toEqual(
            read(tokens(language, plain + close + eol + eol + tail, plain.length)),
          );
        },
      ),
      params,
    );
  });
});

// a regex literal where an expression may start, with quotes, backticks,
// braces and slashes in its text, its classes and its escapes
const regex_text = fc.constantFrom("a", " ", "'", '"', "`", "}", "{", "$", "(", ")", "*", ASTRAL);
const regex_class = fc
  .array(fc.constantFrom("a", "'", '"', "`", "}", "/", "^", "-"), { maxLength: 4 })
  .map((parts) => "[" + parts.join("") + "]");
const regex_escape = fc.constantFrom("\\/", "\\`", "\\'", '\\"', "\\[", "\\]", "\\\\", "\\}");
const regex_literal = fc
  .tuple(
    fc.constantFrom("a", "'", '"', "`", "}", "[`]", "\\/"),
    fc.array(fc.oneof(regex_text, regex_class, regex_escape), { maxLength: 6 }),
    fc.constantFrom("", "g", "gi"),
  )
  .map(([first, parts, flags]) => "/" + first + parts.join("") + "/" + flags);
const REGEX_PLACES: readonly [string, string][] = [
  ["s.replace(", ", '')"],
  ["f(a, ", ")"],
  ["a ? ", " : b"],
  ["!", ".test(s)"],
  ["[", "]"],
  ["x = ", ""],
  ["() => { return ", " }"],
  ["typeof ", ""],
  // after a regex and its flags, and after a type argument, `/` divides
  ["x, ", " / 2"],
  ["x, ", "gi / 2"],
  ["f<T> / 2, ", ""],
  ["x as Foo<Bar> / 2 + ", ""],
];

describe("a regex in a template expression skips its quotes and backticks", () => {
  test.each(["svelte", "mdsvex"])("%s", (name) => {
    const language = run.get(name)!;
    fc.assert(
      fc.property(
        fc.constantFrom(...TEMPLATE_HOSTS),
        fc.constantFrom(...REGEX_PLACES),
        regex_literal,
        fc.constantFrom("\n", "\r\n"),
        code,
        ([open, close], [before, after], regex, eol, tail) => {
          const head = open + before + regex + after;
          const input = head + close + eol + eol + tail;
          // from the `}` after the expression on, the input reads as it does
          // after a plain expression
          const plain = open + "x";
          expect(read(tokens(language, input, head.length))).toEqual(
            read(tokens(language, plain + close + eol + eol + tail, plain.length)),
          );
        },
      ),
      params,
    );
  });
});

// a statement follows the `)` of these heads, so a `/` after it is a regex
const HEAD_PARENS: readonly string[] = [
  "if (ok)",
  "while (f(a, (b)))",
  "for (const x of xs)",
  "with (o)",
  "if (s === ')')",
  "if (/\\)/.test(s))",
  "if ((a) / 2 > c)",
  "if (`)`)",
  "if ({ a: 1 }.a)",
  "if (a) x(); else if (b)",
];

describe("a regex after the parens of an `if` head skips its quotes and backticks", () => {
  test.each(["svelte", "mdsvex"])("%s", (name) => {
    const language = run.get(name)!;
    fc.assert(
      fc.property(
        fc.constantFrom(...TEMPLATE_HOSTS),
        fc.constantFrom("() => { ", "() => { a()\n ", "() => { x = 1; "),
        fc.constantFrom(...HEAD_PARENS),
        regex_literal,
        fc.constantFrom("\n", "\r\n"),
        code,
        ([open, close], before, head_parens, regex, eol, tail) => {
          const head = `${open}${before}${head_parens} ${regex}.test(s) }`;
          const input = head + close + eol + eol + tail;
          const plain = open + "x";
          expect(read(tokens(language, input, head.length))).toEqual(
            read(tokens(language, plain + close + eol + eol + tail, plain.length)),
          );
        },
      ),
      params,
    );
  });
});

// code, a line comment, then the next line: that line reads as it does after
// the same code with no comment
const COMMENTS: readonly [string, LanguageFn, string, string][] = [
  ["javascript", javascript.tokenize(), "", "// "],
  ["typescript", typescript.tokenize(), "x(); ", "// "],
  ["tsx", tsx.tokenize(), "", "// "],
  ["svelte script", svelte.tokenize(), "<script>\n", "// "],
  ["python", python.tokenize(), "", "# "],
  ["go", go.tokenize(), "x := 1 ", "// "],
  ["toml", toml.tokenize(), "", "# "],
  ["bash", bash.tokenize(), "echo a ", "# "],
];

describe("a line comment ends at its line break", () => {
  test.each(COMMENTS)("%s", (_name, run, head, marker) => {
    fc.assert(
      fc.property(body, fc.constantFrom("\n", "\r\n"), code, (text, end, next) => {
        const input = head + marker + text + end + next;
        const cut = input.length - next.length;
        const alone = head + "\n" + next;
        expect(read(tokens(run, input, cut))).toEqual(read(tokens(run, alone, head.length + 1)));
      }),
      params,
    );
  });
});

test("bash: an escaped quote never opens a string, and a crlf continuation reads as a lf one", () => {
  const run = bash.tokenize();
  const word = fc
    .string({ unit: "grapheme-ascii", maxLength: 8 })
    .map((text) => text.replace(/[^A-Za-z0-9_]/g, ""));
  const escape = fc.constantFrom('\\"', "\\'", "\\`", "\\$", "\\\\", "\\\n", "\\\r\n");
  fc.assert(
    fc.property(fc.array(fc.tuple(word, escape), { maxLength: 6 }), (parts) => {
      const input = `echo ${parts.map(([text, esc]) => text + esc).join("")}\necho done`;
      const list = tokens(run, input);
      expect(read(list.filter((token) => token.type === "string"))).toEqual([]);
      expect(read_lf(list)).toEqual(read_lf(tokens(run, input.replaceAll("\\\r\n", "\\\n"))));
    }),
    params,
  );
});

test("bash: a backslash escapes ascii punctuation and leaves other chars whole", () => {
  const run = bash.tokenize();
  const after = fc.oneof(
    fc.string({ unit: "grapheme-ascii", minLength: 1, maxLength: 1 }),
    fc.string({ unit: "grapheme", minLength: 1, maxLength: 1 }),
  );
  fc.assert(
    fc.property(after, (char) => {
      fc.pre(char !== "\n" && char !== "\r");
      const input = `echo a\\${char}b ok`;
      const list = tokens(run, input);
      for (const token of list) {
        for (const at of [token.start, token.end]) {
          const unit = input.charCodeAt(at);
          expect(unit >= 0xdc00 && unit <= 0xdfff).toBe(false);
        }
      }
      const punctuation = /^[ \t!-/:-@[-`{-~]$/.test(char);
      expect(list.some((token) => token.type === "string_escape")).toBe(punctuation);
      if (punctuation) {
        expect(list.find((token) => token.start === 6)?.text).toBe(`\\${char}`);
      }
      expect(read(list.slice(-1))).toEqual([["identifier", "ok"]]);
    }),
    params,
  );
});

test("bash: a `$` before a closing quote closes the string", () => {
  const run = bash.tokenize();
  fc.assert(
    fc.property(body, fc.constantFrom('$"', "$'\"", '$$"'), (text, end) => {
      const input = `echo "${text}${end}\necho done`;
      expect(read(tokens(run, input).slice(-2))).toEqual([
        ["builtin", "echo"],
        ["keyword", "done"],
      ]);
    }),
    params,
  );
});

test.each(["markdown", "mdsvex"])(
  "%s: a title goes on past the next line's `>`, in or out of a block quote",
  (name) => {
    const language = run.get(name)!;
    fc.assert(
      fc.property(
        fc.constantFrom(
          "",
          "x ",
          "- ",
          "- > ",
          "1. > x ",
          "> ",
          "> x ",
          "> - ",
          "> * x ",
          "> a\n",
          "> a\r\nb ",
          "> - a\n",
        ),
        body,
        body,
        fc.constantFrom("\n", "\r\n"),
        fc.constantFrom("> ", ">", ">   ", " > ", "    > ", "\t> ", "> > "),
        (head, first, second, eol, marker) => {
          fc.pre(second.trim() !== "" && !second.trimStart().startsWith(">"));
          const input = `${head}[a](/u "${first}${eol}${marker}${second}") after`;
          const close = input.lastIndexOf(")");
          const list = tokens(language, input);
          expect(list.find((token) => token.start === close)?.type).toBe("url_link");
        },
      ),
      params,
    );
  },
);

test.each(["markdown", "mdsvex"])(
  "%s: on a title's next line a `>` after 4 or more columns of indent is title text",
  (name) => {
    const language = run.get(name)!;
    // spaces and tabs that fill 4 or more columns, with a tab or not
    const indent = fc
      .tuple(fc.stringMatching(/^ {0,3}$/), fc.stringMatching(/^[ \t]{0,3}$/), fc.boolean())
      .map(([lead, rest, tab]) => (tab ? `${lead}\t${rest}` : `    ${lead}${rest}`));
    fc.assert(
      fc.property(
        fc.constantFrom("", "x ", "- ", "1. ", "> ", "> x ", "> > "),
        body,
        fc.constantFrom("\n", "\r\n"),
        fc.constantFrom("", ">", "> ", ">  > "),
        indent,
        (head, first, eol, markers, gap) => {
          // after a marker its optional space is one more column
          const input = `${head}[a](/u "${first}${eol}${markers}${markers ? " " : ""}${gap}> u") after`;
          const at = input.lastIndexOf(">");
          const list = tokens(language, input);
          expect(list.find((token) => token.start <= at && at < token.end)?.type).toBe("url_title");
          const close = input.lastIndexOf(")");
          expect(list.find((token) => token.start === close)?.type).toBe("url_link");
        },
      ),
      params,
    );
  },
);

test.each(["markdown", "mdsvex"])(
  "%s: a closed title over two lines is one url_title, spaces at the line start included",
  (name) => {
    const language = run.get(name)!;
    const word = fc
      .string({ unit: "grapheme-ascii", minLength: 1, maxLength: 8 })
      .map((text) => text.replace(/[^A-Za-z0-9 ]/g, "") || "u");
    fc.assert(
      fc.property(
        // markdown does not read a definition's title
        fc.constantFrom(
          "[a](/u ",
          "- [a](/u ",
          "x ![a](b.png ",
          ...(name === "mdsvex" ? ["[a]: /u "] : []),
        ),
        word,
        fc.constantFrom("\n", "\r\n", "\r"),
        fc.stringMatching(/^[ \t]{0,3}$/),
        word,
        (head, first, eol, indent, second) => {
          fc.pre(second.trim() !== "");
          const title = `"${first}${eol}${indent}${second}"`;
          const list = tokens(language, `${head}${title} after`);
          expect(read(list.filter((token) => token.type === "url_title"))).toEqual([
            ["url_title", title],
          ]);
        },
      ),
      params,
    );
  },
);

// ---------------------------------------------------------------------------
// work grows linearly
// ---------------------------------------------------------------------------

// work done for an input, counted not timed: the tokenizer's steps (one per
// char it reads, probe reads included), and every call the reclassifier
// passes make into a TokenView. a pass that walks tokens some other way, and
// the tokenizer runs of an embedded language, are not counted here; the
// step-count table in the pull request covers those
function work(name: string, input: string): number {
  let steps = 0;
  const counter = new Proxy(
    {},
    {
      get: (_target, key) =>
        key === "before_char"
          ? () => {
              steps++;
            }
          : () => {},
    },
  );
  run_grammar(input, PACKAGES[name].grammar, counter as never);
  const proto = Object.getPrototypeOf(make_token_view("", new Uint32Array(0), []));
  const names = Object.getOwnPropertyNames(proto).filter((key) => key !== "constructor");
  const saved = names.map((key) => proto[key]);
  names.forEach((key, i) => {
    proto[key] = function (this: unknown, ...args: unknown[]) {
      steps++;
      return saved[i].apply(this, args);
    };
  });
  try {
    run.get(name)!(input);
  } finally {
    names.forEach((key, i) => {
      proto[key] = saved[i];
    });
  }
  return steps;
}

// doubling the input adds about twice the work of the last doubling when the
// work is linear, about four times when it is quadratic
function growth(name: string, make: (lines: number) => string): number {
  const [w400, w800, w1600] = [400, 800, 1600].map((lines) => work(name, make(lines)));
  return (w1600 - w800) / (w800 - w400);
}

// the shapes leave out unclosed parens, whose reclassifier walk is quadratic
// outside these counts (`params_find_matching_close`)
describe("counted work (tokenizer steps, TokenView calls) grows linearly with unclosed quotes", () => {
  const shapes: [string, string][] = [
    ["javascript", "const a = 'x\n"],
    ["javascript", "let a = 'x;\n"],
    ["javascript", "a(); // x\n"],
    ["typescript", "const a = 'x\n"],
    ["typescript", "let a: string = 'x;\n"],
    ["tsx", "const a = 'x\n"],
    ["svelte", "<p>{f('x\n)}</p>\n"],
    ["svelte", "<p>{() => { if (f((a))) /`/.test(s) }}</p>\n"],
    ["svelte", "<p>{x as Foo<Bar> / 2, /a/g / 2}</p>\n"],
    ["css", "a { content: 'x; }\n"],
    ["json", '{ "a": "x,\n'],
    ["python", "a = f'x\n"],
    ["go", 'a := "x\n'],
    ["toml", "a = 'x\r\n"],
    ["bash", 'echo it\\"s \\\r\n'],
    ["bash", 'echo "a$"\n'],
    ["markdown", '[a](http://x "t\nu\n\n'],
    ["markdown", '> [a](http://x "t\n> u\n>\n'],
    ["markdown", '# [a](http://x "t\n'],
    ["markdown", '[a](http://x "t\n- - x\n'],
    ["markdown", '> [a](http://x "t\n>     > u\n    > v\n'],
    ["mdsvex", '> [a](http://x "t\n>     > u\n\t> v\n'],
    ["mdsvex", '[a](http://x "t\nu\n\n'],
    ["mdsvex", '# [a](http://x "t\n'],
    ["mdsvex", '| [a](http://x "t |\n'],
    ["mdsvex", ':a[b](c="x\n'],
  ];
  test.each(shapes)("%s: %j", (name, line) => {
    expect(growth(name, (lines) => line.repeat(lines))).toBeLessThan(2.5);
  });
  test('svelte script: "const a = \'x\\n"', () => {
    const make = (lines: number) => `<script>\n${"const a = 'x\n".repeat(lines)}</script>\n`;
    expect(growth("svelte", make)).toBeLessThan(2.5);
  });
});
