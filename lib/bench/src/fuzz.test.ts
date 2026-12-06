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
  // what ends the quote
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
const STRING = ["string", "string_escape"];
const TEMPLATE = fc.oneof(
  opens(["<p>{", "{#if a === ", "{@html "], QUOTES, "}</p>\n"),
  opens(["<button onclick={() => f(", "<a href={x + "], QUOTES, ")}>x</a>\n"),
);
// what ends a markdown link title in a paragraph: a blank line, or a line
// that starts a block. a paragraph may be in a block quote or list item,
// where a line without the markers may be lazy, so a setext underline and a
// `>` line do not end it
const TITLE_ENDS = [
  "\n\n",
  "\r\n\r\n",
  "\n \n",
  "\n\t\n",
  "\n>\n",
  "\n> \n",
  "\r\n>\r\n",
  "\n# ",
  "\n```js\n",
  "\n~~~",
  "\n- ",
  "\n1. a",
  "\n---\n",
  "\n* * *\n",
  "\n> # ",
];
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
  markdown: {
    run: markdown.tokenize(),
    opens: opens(
      ["[a](http://x ", "![a](b.png ", "> [a](/u ", "- [a](/u ", "1. [a](/u "],
      [...QUOTES, "("],
    ),
    types: ["url_title"],
    ends: TITLE_ENDS,
    continues: false,
  },
  "markdown heading": {
    run: markdown.tokenize(),
    opens: opens(["# [a](http://x ", "## ![a](b.png ", "### *[a](/u "], [...QUOTES, "("]),
    types: ["url_title", "italic url_title"],
    ends: ["\n", "\r\n"],
    continues: false,
  },
  mdsvex: {
    run: mdsvex.tokenize(),
    opens: opens(["[a](http://x ", "[a]: /u ", "> [a](/u ", "| [a](/u "], [...QUOTES, "("]),
    types: ["url_title"],
    ends: TITLE_ENDS,
    continues: false,
  },
  "mdsvex heading": {
    run: mdsvex.tokenize(),
    opens: opens(["# [a](http://x ", "## ![a](b.png "], [...QUOTES, "("]),
    types: ["url_title"],
    ends: ["\n", "\r\n"],
    continues: false,
  },
  toml: {
    run: toml.tokenize(),
    opens: opens(["a = ", "a = [1, ", "", "a.", "t = { k = "], QUOTES),
    types: [...STRING, "property"],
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
            // and from the break on, the input reads as if the quote were
            // closed. a `(` that does not close on its line is url text, so
            // it reads as a url char there
            if (open.endsWith("(")) {
              const plain = open.slice(0, -1) + "x" + text + slash + end + after + tail;
              expect(read(tokens(run, input, line.length))).toEqual(
                read(tokens(run, plain, line.length)),
              );
              return;
            }
            const closed = open + text + open.at(-1)! + end + after + tail;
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
// its lines and escapes. One with a `${ }` hole reads the old way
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
const template_literal = fc
  .array(template_text, { maxLength: 8 })
  .map((parts) => "`" + parts.join("") + "`");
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
  ["typeof ", ""],
  // after a regex and its flags `/` divides
  ["x, ", " / 2"],
  ["x, ", "gi / 2"],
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

// where the `{…}` of a template expression closes when quotes pair across
// lines and comments and braces are skipped, as the svelte grammar read it
// before it told regexes apart. -1 when it does not close, and when a quote
// pairs over a raw line break: in valid code that quote is text in a regex,
// so such a close is luck
function close_before_regexes(input: string, from: number): number {
  let depth = 0;
  let i = from;
  while (i < input.length) {
    const char = input[i];
    if (char === "}") {
      if (depth === 0) return i;
      depth -= 1;
    } else if (char === "{") depth += 1;
    else if (char === "'" || char === '"') {
      i += 1;
      while (i < input.length && input[i] !== char) {
        if (input[i] === "\n" || input[i] === "\r") return -1;
        i += input[i] === "\\" ? 2 : 1;
      }
    } else if (input.startsWith("/*", i)) {
      const end = input.indexOf("*/", i + 2);
      if (end === -1) return -1;
      i = end + 1;
    } else if (input.startsWith("//", i)) {
      const end = input.indexOf("\n", i);
      if (end === -1) return -1;
      i = end;
    }
    i += 1;
  }
  return -1;
}

// a valid regex literal with quotes, backticks, braces, parens and slashes in
// its text, its classes and its escapes
const valid_regex = fc
  .tuple(
    fc.constantFrom("a", "'", '"', "`", "}", "[`]", "\\/", "(a)", "(`)"),
    fc.array(
      fc.oneof(
        fc.constantFrom("a", " ", "'", '"', "`", "}", "$", "(?:')", "(`)", "\\(", "\\)", ASTRAL),
        fc
          .array(fc.constantFrom("a", "'", '"', "`", "}", "/", "(", ")", "{"), { maxLength: 4 })
          .map((parts) => "[" + parts.join("") + "]"),
        regex_escape,
      ),
      { maxLength: 6 },
    ),
    fc.constantFrom("", "g", "gi"),
  )
  .map(([first, parts, flags]) => "/" + first + parts.join("") + "/" + flags);

// places where a regex may stand, among them those the grammar reads as a
// division: after a `}`, a `>`, `+-` or `of`
const EITHER_PLACES: readonly [string, string][] = [
  ["a > ", ".test(b)"],
  ["a >= ", ".source.length"],
  ["a +-", ".lastIndex"],
  ["a -+", ".lastIndex"],
  ["a++ > ", ""],
  ["{ a: 1 }.a > ", ""],
  ["() => { if (x) {} ", ".test(s) }"],
  ["() => { if (x) {}\n ", ".test(s) }"],
  ["() => { if (a) b; else ", ".test(s) }"],
  ["() => { do ", ".test(s); while (a) }"],
  ["async () => { for await (const x of y) ", ".test(s) }"],
  ["() => { for (const x of ", ".exec(s)) x }"],
  ["() => { if (a > ", ".test(b)) x }"],
  ["() => { while (f(a > ", ")) x }"],
  ["f(a > ", ")"],
  ["[a > ", "]"],
  ["s.replace(", ", '')"],
  ["a ? ", " : b"],
  ["x, ", " / 2"],
  ["a / 2 > ", ""],
  ["a > b ? ", " : c"],
];
const EITHER_RESTS = [
  "",
  " || c > /'/.test(d)",
  "\n || c > /'/.test(d)",
  '\n || c > /"/.test(d)',
  " + '}'.length",
  "\n + `}`.length",
  " / 2",
  " + `a${b}c`.length",
  "\n + /`/.source",
];
const EITHER_HOSTS: readonly [string, string][] = [
  ...TEMPLATE_HOSTS,
  ['<p class="a {', '} b">q</p>'],
  ["{#if a}{@const v = ", "}{/if}"],
];

const is_javascript = (expression: string) => {
  try {
    new Function("a", "b", "c", "d", "f", "s", "x", "y", `return (${expression}\n);`);
    return true;
  } catch {
    return false;
  }
};

describe("a template expression with regexes closes wherever it did before regexes were told apart", () => {
  test.each(["svelte", "mdsvex"])("%s", (name) => {
    const language = run.get(name)!;
    fc.assert(
      fc.property(
        fc.constantFrom(...EITHER_HOSTS),
        fc.constantFrom(...EITHER_PLACES),
        valid_regex,
        fc.constantFrom(...EITHER_RESTS),
        fc.constantFrom("\n", "\r\n"),
        ([open, close], [before, after], regex, rest, eol) => {
          const expression = before + regex + after + rest;
          fc.pre(is_javascript(expression));
          const head = (open + expression).replaceAll("\n", eol);
          const tail = eol + "<p>{b}</p>" + eol + "<p>{c}</p>";
          const input = head + close + tail;
          if (close_before_regexes(input, open.length) !== head.length) return;
          const plain = open + "x";
          expect(read(tokens(language, input, head.length))).toEqual(
            read(tokens(language, plain + close + tail, plain.length)),
          );
        },
      ),
      params,
    );
  });
});

// a member or private name spelled like a keyword, after a gap, then a `/`
// that divides
const MEMBER_HOSTS: readonly [string, string][] = [
  ...TEMPLATE_HOSTS,
  ['<p class="a {', '} b">q</p>'],
  ["{#if a}{@const y = ", "}{/if}"],
  ["<button onclick={() => { ", " }}>x</button>"],
  ["<p>{() => ", "}</p>"],
  ["<p>{`a ${", "} b`}</p>"],
];
const member_name = fc
  .tuple(
    fc.constantFrom("x", "this", "a()", "b[0]"),
    fc.constantFrom(".", "?."),
    fc.array(fc.constantFrom(" ", "\t", "\n", "\r\n"), { maxLength: 3 }),
    fc.constantFrom("", "#"),
    fc.constantFrom(
      "if",
      "for",
      "while",
      "with",
      "return",
      "typeof",
      "in",
      "of",
      "new",
      "void",
      "delete",
      "case",
      "do",
      "else",
      "yield",
      "await",
      "instanceof",
      "iff",
    ),
    fc.constantFrom(" / 2", "(a) / 2", " (y) / 2", "/2/x"),
  )
  .map(([object, dot, gap, hash, word, rest]) => object + dot + gap.join("") + hash + word + rest);

describe("a member named like a keyword does not hold a template expression open", () => {
  test.each(["svelte", "mdsvex"])("%s", (name) => {
    const language = run.get(name)!;
    fc.assert(
      fc.property(
        fc.constantFrom(...MEMBER_HOSTS),
        member_name,
        fc.constantFrom("\n", "\r\n"),
        code,
        ([open, close], member, eol, tail) => {
          const head = open + member + close;
          const input = head + eol + eol + tail;
          const plain = open + "x" + close;
          expect(read(tokens(language, input, head.length))).toEqual(
            read(tokens(language, plain + eol + eol + tail, plain.length)),
          );
        },
      ),
      params,
    );
  });
});

// ---------------------------------------------------------------------------
// markdown link titles
// ---------------------------------------------------------------------------

const TITLE_LANGUAGES = ["markdown", "mdsvex"];

// a line that may interrupt a paragraph: a list item, a block quote, a heading,
// a fence, a thematic break or a setext underline
const starts_block = (line: string) =>
  /^ {0,3}(?:[-*+](?:[ \t]|$)|\d{1,9}[.)](?:[ \t]|$)|>|#{1,6}(?:[ \t]|$)|```|~~~|(?:[-*_][ \t]*){3,}$|=+[ \t]*$|-+[ \t]*$)/.test(
    line,
  );

// a destination without spaces, quotes and parens in it
const destination = fc
  .array(fc.constantFrom("a", "/", ".", ":", "'", '"', "é", ASTRAL, "-", "#", "?", "="), {
    minLength: 1,
    maxLength: 12,
  })
  .map((parts) => parts.join(""));

describe("markdown link titles", () => {
  test.each(TITLE_LANGUAGES)("%s: a quote in a link destination does not open a title", (name) => {
    const language = run.get(name)!;
    fc.assert(
      fc.property(fc.constantFrom("", "x ", "> ", "# ", "- "), destination, (head, url) => {
        const input = `${head}[a](${url}) after`;
        const list = tokens(language, input);
        expect(list.filter((token) => token.type.includes("url_title"))).toEqual([]);
        const close = input.lastIndexOf(")");
        expect(list.find((token) => token.start === close)?.type).toMatch(/url_link$/);
      }),
      params,
    );
  });

  test.each(TITLE_LANGUAGES)(
    "%s: a title in a block quote goes on past the next line's `>`",
    (name) => {
      const language = run.get(name)!;
      fc.assert(
        fc.property(
          fc.constantFrom(
            "> ",
            "> x ",
            "> - ",
            "> * x ",
            "> a\n",
            "> a\r\nb ",
            "> - a\n",
            "> a\n    lazy\n",
          ),
          body,
          body,
          fc.constantFrom("\n", "\r\n"),
          // one marker, as deep as the quote; a second one would open a quote
          fc.constantFrom("> ", ">", ">   ", " > ", "   >", "    > ", "\t> "),
          (head, first, second, eol, marker) => {
            // a line that is blank or starts a block ends the title, so the text starts with a letter
            const input = `${head}[a](/u "${first}${eol}${marker}u${second}") after`;
            const close = input.lastIndexOf(")");
            const list = tokens(language, input);
            expect(list.find((token) => token.start === close)?.type).toBe("url_link");
          },
        ),
        params,
      );
    },
  );

  test.each(TITLE_LANGUAGES)(
    "%s: outside a block quote too, a title goes on past the next line's `>`",
    (name) => {
      const language = run.get(name)!;
      fc.assert(
        fc.property(
          fc.constantFrom("", "x ", "a\n", "# h\n", "> a\n\n", "- a\n\n"),
          body,
          body,
          fc.constantFrom("\n", "\r\n"),
          fc.constantFrom("> ", ">", " > ", "   >"),
          (head, first, second, eol, marker) => {
            const input = `${head}[a](/u "${first}${eol}${marker}u${second}") after`;
            const at = input.indexOf(">", head.length);
            const close = input.lastIndexOf(")");
            const list = tokens(language, input);
            expect(list.find((token) => token.start === at)?.type).toBe("blockquote_marker");
            expect(list.find((token) => token.start === close)?.type).toBe("url_link");
          },
        ),
        params,
      );
    },
  );

  test.each(TITLE_LANGUAGES)(
    "%s: on a title's next line a `>` after 4 or more columns of indent is title text",
    (name) => {
      const language = run.get(name)!;
      // spaces and tabs that fill 4 or more columns, with a tab or not
      const indent = fc
        .tuple(fc.stringMatching(/^ {0,3}$/), fc.stringMatching(/^[ \t]{0,3}$/), fc.boolean())
        .map(([lead, rest, tab]) => (tab ? `${lead}\t${rest}` : `    ${lead}${rest}`));
      fc.assert(
        fc.property(
          // no more markers than the quote is deep, one more would open a
          // quote; and no list item, whose content a deep indent may be in
          fc.constantFrom(
            ["", ""],
            ["x ", ""],
            ["> ", ""],
            ["> ", ">"],
            ["> ", "> "],
            ["> x ", ">"],
            ["> > ", ""],
            ["> > ", ">"],
            ["> > ", ">  > "],
          ),
          body,
          fc.constantFrom("\n", "\r\n"),
          indent,
          ([head, markers], first, eol, gap) => {
            // after a marker its optional space is one more column
            const input = `${head}[a](/u "${first}${eol}${markers}${markers ? " " : ""}${gap}> u") after`;
            const at = input.lastIndexOf(">");
            const list = tokens(language, input);
            expect(list.find((token) => token.start <= at && at < token.end)?.type).toBe(
              "url_title",
            );
            const close = input.lastIndexOf(")");
            expect(list.find((token) => token.start === close)?.type).toBe("url_link");
          },
        ),
        params,
      );
    },
  );

  test.each(TITLE_LANGUAGES)(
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
          fc.constantFrom(['"', '"'], ["'", "'"]),
          word,
          fc.constantFrom("\n", "\r\n", "\r"),
          fc.stringMatching(/^[ \t]{0,3}$/),
          word,
          (head, [open, close], first, eol, indent, second) => {
            // the second line must not start a block, such as the list item `1) after`
            fc.pre(/^[A-Za-z0-9]/.test(second) && !starts_block(`${second}${close} after`));
            const title = `${open}${first}${eol}${indent}${second}${close}`;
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
});

describe("markdown paren titles", () => {
  test.each(TITLE_LANGUAGES)(
    "%s: a paren title that does not close on its line is no title",
    (name) => {
      const language = run.get(name)!;
      const text = body.map((value) => value.replace(/[()<]/g, ""));
      fc.assert(
        fc.property(
          fc.constantFrom(
            "",
            "x ",
            "> ",
            "- ",
            "  ",
            "*",
            ...(name === "mdsvex" ? ["[a]: /u "] : []),
          ),
          text,
          fc.constantFrom("\n", "\r\n"),
          text,
          (head, first, eol, second) => {
            const link = head === "[a]: /u " ? head : `${head}[a](/u `;
            const input = `${link}(${first}${eol}${second})) after`;
            expect(
              tokens(language, input).filter((token) => token.type.includes("url_title")),
            ).toEqual([]);
          },
        ),
        params,
      );
    },
  );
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
    ["mdsvex", ':a[b](c="x\n'],
    ["markdown", '[a](http://x "t\nu\n\n'],
    ["markdown", '> [a](http://x "t\n> u\n>\n'],
    ["markdown", '# [a](http://x "t\n'],
    ["markdown", '[a](http://x "t\n- - x\n'],
    ["markdown", "[a](http://x (t\n**x\n## h\n"],
    ["markdown", '> [a](http://x "t\n>     > u\n    > v\n'],
    ["markdown", "[a](http://x/it's) b\n"],
    ["mdsvex", '> [a](http://x "t\n>     > u\n\t> v\n'],
    ["mdsvex", '[a](http://x "t\nu\n\n'],
    ["mdsvex", '# [a](http://x "t\n'],
    ["mdsvex", '| [a](http://x "t |\n'],
    ["mdsvex", '[a]: /u "t\n---\n'],
  ];
  test.each(shapes)("%s: %j", (name, line) => {
    expect(growth(name, (lines) => line.repeat(lines))).toBeLessThan(2.5);
  });
  test('svelte script: "const a = \'x\\n"', () => {
    const make = (lines: number) => `<script>\n${"const a = 'x\n".repeat(lines)}</script>\n`;
    expect(growth("svelte", make)).toBeLessThan(2.5);
  });
});

// a read-ahead that runs to the end of the input picks the old reading, and
// the next one on the same line must not read the same rest again
describe("counted work grows linearly when unclosed text fills one line", () => {
  const shapes: [string, string][] = [
    ["svelte", "{(/[}"],
    ["svelte", "<p>{a + /x[}</p>"],
    ["svelte", "{f('x}"],
    ["svelte", '{f("x}'],
    ["svelte", "{a /re}"],
    ["mdsvex", "{(/[}"],
    ["mdsvex", "{f('x}"],
  ];
  test.each(shapes)("%s: %j", (name, unit) => {
    expect(growth(name, (count) => unit.repeat(count))).toBeLessThan(2.5);
  });
});

// an introspector turns off the tokenizer's run fast path, which a probe
// shares, so both ways must read alike
describe("a grammar reads the same with and without its runs skipped", () => {
  const quiet = new Proxy({}, { get: () => () => {} }) as never;
  const flat = (input: string, grammar: CompiledGrammar, introspector: never | null) =>
    Array.from(run_grammar(input, grammar, introspector).tokens).join();
  test.each(Object.keys(PACKAGES))("%s", (name) => {
    const { grammar } = PACKAGES[name];
    fc.assert(
      fc.property(code, fc.integer({ min: 1, max: 4 }), (text, times) => {
        const input = text.repeat(times);
        expect(flat(input, grammar, null)).toBe(flat(input, grammar, quiet));
      }),
      params,
    );
  });
});
