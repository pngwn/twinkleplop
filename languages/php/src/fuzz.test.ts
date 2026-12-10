import { describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";

// the reads of every input the tokenizer and the passes look at, a count of
// their work: while `counting` is on, core's tokenize gets a stand-in for the
// string that counts each character a member reads. The heredoc pass calls
// tokenize on slices of the input, so those reads are counted too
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

// the reads of the whole pipeline: the grammar, the heredoc pass, the names
// pass and the HTML's embedding (but not the passes of the embedded
// languages, which read their own copy)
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

const PIECES = [
  "<?php ",
  "<?php\n",
  "<?= ",
  "<? ",
  "?>",
  "<?xml",
  "<",
  ">",
  "</",
  "<a ",
  "<b>",
  "</b>",
  "<!--",
  "-->",
  "<script>",
  "</script>",
  "<style>",
  "</style>",
  'c="',
  "'",
  '"',
  "`",
  "$",
  "$a",
  "$$",
  "${",
  "{$",
  "{",
  "}",
  "[",
  "]",
  "(",
  ")",
  "->",
  "?->",
  "::",
  "\\",
  "//",
  "#",
  "#[",
  "/*",
  "*/",
  "/**",
  "*",
  "/",
  "\\n",
  "\\x4",
  "\\u{",
  "\\0",
  "\\$",
  "<<<",
  "<<<A\n",
  "<<<'A'\n",
  '<<<"A"\n',
  "A",
  "A;",
  " A",
  "\nA;\n",
  "B;",
  "a",
  "b2",
  "0x",
  "0b",
  "0o",
  "1",
  "_",
  ".",
  "e",
  "1.5e3",
  "(int)",
  "(",
  "int",
  "string",
  ")",
  "function",
  "fn",
  "class",
  "new",
  "match",
  "enum",
  "use",
  "namespace",
  "yield",
  "from",
  "__halt_compiler",
  ";",
  ",",
  ":",
  "=",
  "?",
  "&",
  "|",
  "@",
  "TRUE",
  "null",
  "self",
  " ",
  " ",
  "\n",
  "\n",
  "\t",
  "\r\n",
  "\r",
  "é",
  "名",
  "😀",
  "\ud800",
  "\udc00",
  "\0",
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
  .filter((f) => f.endsWith(".php"))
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

function check_tokens(label: string, input: string, result = read(input)) {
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

type Result = ReturnType<typeof read>;
const tokens_of = ({ tokens, token_types }: Result) =>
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
      check_tokens(`seed ${seed} grammar`, input, core_tokenize(input, grammar));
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
      "<?php " + '"{$a['.repeat(5000),
      "<?php " + '"${'.repeat(5000),
      "<?php " + "#[A(".repeat(5000),
      "<?php " + "#[A([".repeat(5000),
      "<?php " + "<<<A\n".repeat(5000),
      "<?php " + "<<<A\nB;\n".repeat(5000),
      "<?php " + "(".repeat(20000),
      "<?php " + "( int".repeat(20000),
      "<?php " + "$".repeat(20000),
      "<?php " + "'".repeat(20001),
      "<?php " + "/*".repeat(20000),
      "<?php " + "a".repeat(200000),
      "<?php $a = '" + "b".repeat(200000) + "';",
      "<?php $a = <<<EOT\n" + "b".repeat(200000) + "\nEOT;",
      "<?php\n" + "x\n".repeat(20000),
      '<a b="<?= 1 ?>">'.repeat(5000),
      "<?php ?>".repeat(5000),
      "<?php ".repeat(5000),
      "\ud800".repeat(1000) + "<?php $\udc00 = '\ud800' . \"\udc00{$\ud800}\";",
    ];
    for (const input of inputs) {
      check_tokens(input.slice(0, 20), input);
      expect(decode(render(input))).toBe(input);
    }
  });
});

describe("no color past the end", () => {
  const head = "<?php\n";
  const tail = '$after = f("x", 1) . <<<B\n  b\n  B; // c\n?>\n<p class="d">e</p>\n';
  const body_pieces = PIECES.filter((p) => !p.includes("\0"));
  const name = /[A-Za-z0-9_\u0080-\uffff]/;

  // a construct with a random body that does not end it, then the tail: the
  // tail must read as it reads alone. `closes` says when a body ends it early
  // or opens something PHP carries on
  const cases: Record<string, [(body: string) => string, (body: string) => boolean]> = {
    line_comments: [(b) => `// ${b}\n`, (b) => /[\n\r]|\?>/.test(b)],
    hash_comments: [(b) => `# ${b}\n`, (b) => /[\n\r]|\?>/.test(b)],
    block_comments: [(b) => `/* ${b}*/\n`, (b) => b.includes("*/") || b.endsWith("*")],
    single_quoted: [(b) => `'${b}';\n`, (b) => /['\\]/.test(b)],
    double_quoted: [(b) => `"${b}";\n`, (b) => /["\\{$]/.test(b)],
    backticks: [(b) => `\`${b}\`;\n`, (b) => /[`\\{$]/.test(b)],
    heredocs: [
      (b) => `<<<A\n${b}\nA;\n`,
      (b) =>
        /[\\{$]/.test(b) ||
        b.split(/\r\n|\n|\r/).some((line) => {
          const t = line.replace(/^[ \t]*/, "");
          return t.startsWith("A") && !name.test(t[1] ?? "");
        }),
    ],
    nowdocs: [
      (b) => `<<<'A'\n${b}\nA;\n`,
      (b) =>
        b.split(/\r\n|\n|\r/).some((line) => {
          const t = line.replace(/^[ \t]*/, "");
          return t.startsWith("A") && !name.test(t[1] ?? "");
        }),
    ],
  };
  for (const [kind, [wrap, closes]] of Object.entries(cases)) {
    it(`gives the text after random ${kind.replace(/_/g, " ")} back as alone`, () => {
      let checked = 0;
      for (let seed = 1; checked < 400; seed++) {
        const body = generate(random(seed), 1 + (seed % 40), body_pieces);
        if (closes(body)) continue;
        checked++;
        expect([seed, body, tail_tokens(head + wrap(body), tail)]).toEqual([
          seed,
          body,
          tail_tokens(head, tail),
        ]);
      }
    });
  }

  // unfinished constructs that end where PHP stops them: the tail after them
  // reads as alone
  const unfinished: Record<string, string> = {
    attribute_at_a_semicolon: "#[A(b, [c;\n",
    attribute_at_a_brace: "#[A(b\nfunction g() {}\n",
    cast_look_ahead: "(int\n",
    heredoc_opener_with_text_after_it: "<<<A x\n",
    heredoc_at_its_label: "<<<A\n  a\n  A\n",
    interpolation_at_its_brace: '"{$a[1}";\n',
    declaration_without_a_name: "function\n",
    halt_compiler_name_alone: "__halt_compilers;\n",
  };
  for (const [kind, text] of Object.entries(unfinished)) {
    it(`ends an unfinished ${kind.replace(/_/g, " ")}`, () => {
      expect(tail_tokens(head + text, tail)).toEqual(tail_tokens(head, tail));
    });
  }

  // a look-ahead cut off by the end of the input goes back to where it began
  // and reads on from there; `"$a->` at the end once looped there forever
  const cut_off: Record<string, string> = {
    property_arrow_in_a_string: '"$a->',
    nullsafe_arrow_in_a_string: '"$a?->',
    property_arrow_in_backticks: "`$a->",
    property_arrow_in_a_heredoc: "<<<A\n$a->",
    dollar_brace: '"${a',
    brace_in_a_string: '"{',
    cast: "( int ",
    heredoc_opener: "<<< ",
    quoted_heredoc_opener: '<<<"A',
    nowdoc_opener: "<<<'A",
    heredoc_closing_line: "<<<A\nb\n  A",
  };
  for (const [kind, text] of Object.entries(cut_off)) {
    it(`finishes when the input ends inside a ${kind.replace(/_/g, " ")}`, () => {
      check_tokens(kind, head + text);
      check_tokens(kind, head + text, core_tokenize(head + text, grammar));
      check_render(kind, head + text);
    });
  }
});

// PHP blocks inside a string, comment, regex or url() of a script or style,
// or inside an attribute or HTML comment: the code after the construct must
// read as it reads alone, however the blocks fall and whatever they hold
describe("no color past a block inside embedded code", () => {
  const TEXT = ["a", " ", "<", ">", "/", "{", "}", "(", ")", "$", "=", ";", ".", "é", "\t"];
  const TEXT_ENDERS = ['"', "'", "`", "\\", "\n", "*/", "-->"];
  const CODE = ["$a", " ", '"\\""', "'\"'", "'`'", '"\'"', "f(1)", "->b", "[0]", "/* */", "?? 0"];
  const CODE_MORE = ["\n", ".", '"*/"', "'</script>'", "'-->'", "' ) '"];
  const BLOCKS = [(c: string) => `<?= ${c} ?>`, (c: string) => `<?php ${c} ?>`];

  // a body of text and PHP blocks, with at least one block, and its text
  // outside the blocks
  const body_of = (rand: () => number, size: number): [string, string] => {
    let body = "";
    let outside = "";
    const at = Math.floor(rand() * size);
    for (let i = 0; i < size; i++) {
      if (i === at || rand() < 0.2) {
        const code = generate(rand, 1 + Math.floor(rand() * 4), [...CODE, ...CODE_MORE]);
        const wrap = BLOCKS[Math.floor(rand() * BLOCKS.length)];
        body += wrap(rand() < 0.2 ? code + " // c" : code);
      } else {
        const text = generate(rand, 1, [...TEXT, ...TEXT_ENDERS]);
        body += text;
        outside += text;
      }
    }
    return [body, outside];
  };

  const SCRIPT = ["<script>\n", 'foo(1);\nvar b = "x";\n</script>\n<p class="d">e</p>\n'];
  const STYLE = ["<style>\n", 'b { color: red; }\n</style>\n<p class="d">e</p>\n'];
  const HTML = ["", '<p class="d">e</p>\n'];
  // [head, tail], the construct, and what in the text outside the blocks
  // would end it early. html reads `</` in a script or style as the start of
  // its closing tag, so no body holds it, and javascript ends a regex with
  // an open `(` at a `;`
  const cases: Record<string, [string[], (body: string) => string, RegExp]> = {
    script_double_quoted: [SCRIPT, (b) => `var s = "${b}";\n`, /["\\\n]|<\//],
    script_single_quoted: [SCRIPT, (b) => `var s = '${b}';\n`, /['\\\n]|<\//],
    script_templates: [SCRIPT, (b) => `var s = \`${b}\`;\n`, /`|\\|\$\{|<\//],
    script_block_comments: [SCRIPT, (b) => `/* ${b} */\n`, /\*\/|<\//],
    script_line_comments: [SCRIPT, (b) => `// ${b}\n`, /\n|<\//],
    script_regexes: [SCRIPT, (b) => `var r = /a${b}/;\n`, /[/\\[\n();]|<$/],
    style_double_quoted: [STYLE, (b) => `a { content: "${b}"; }\n`, /["\\\n]|<\//],
    style_single_quoted: [STYLE, (b) => `a { content: '${b}'; }\n`, /['\\\n]|<\//],
    style_comments: [STYLE, (b) => `/* ${b} */\n`, /\*\/|<\//],
    style_urls: [STYLE, (b) => `a { background: url(${b}); }\n`, /[\s()"'\\]|<\//],
    attributes_double_quoted: [HTML, (b) => `<p title="${b}">x</p>\n`, /"/],
    attributes_single_quoted: [HTML, (b) => `<p title='${b}'>x</p>\n`, /'/],
    html_comments: [HTML, (b) => `<!-- ${b} -->\n`, /--/],
  };
  for (const [kind, [[head, tail], wrap, ends]] of Object.entries(cases)) {
    it(`gives the text after blocks in random ${kind.replace(/_/g, " ")} back as alone`, () => {
      let checked = 0;
      for (let seed = 1; checked < 200; seed++) {
        const [body, outside] = body_of(random(seed), 1 + (seed % 12));
        if (ends.test(outside)) continue;
        checked++;
        expect([seed, body, tail_tokens(head + wrap(body), tail)]).toEqual([
          seed,
          body,
          tail_tokens(head, tail),
        ]);
      }
    });
  }
});

// as text streams in, the tokens before stable_end never change and
// stable_end never moves back
describe("streaming", () => {
  const inputs = [
    ...FIXTURES,
    ...Array.from({ length: 60 }, (_, i) => generate(random(9000 + i), 40)),
  ];
  const settles = (label: string, full: Result, part: (k: number) => Result, length: number) => {
    const all = tokens_of(full);
    let last = 0;
    for (let k = 1; k <= length; k += 1 + (length >> 7)) {
      const open = part(k);
      const stable = open.stable_end!;
      expect([label, k, stable >= last]).toEqual([label, k, true]);
      last = stable;
      const before = tokens_of(open).filter(([, , end]) => (end as number) <= stable);
      expect([label, k, before]).toEqual([label, k, all.slice(0, before.length)]);
    }
  };

  it("keeps the grammar's tokens before stable_end as they are", () => {
    for (const input of inputs) {
      settles(
        input.slice(0, 30),
        core_tokenize(input, grammar),
        (k) => core_tokenize(input.slice(0, k), grammar, null, true),
        input.length,
      );
    }
  });

  it("keeps the tokens of the whole pipeline before stable_end as they are", () => {
    const low = tokenize({ fidelity: "low" });
    for (const input of inputs) {
      settles(
        input.slice(0, 30),
        low(input),
        (k) => low(input.slice(0, k), { open: true }),
        input.length,
      );
    }
  });
});

describe("linear time", () => {
  // [before, unit, after]: a run of the unit between the two
  const runs: Record<string, [string, string, string]> = {
    lts: ["", "<", ""],
    php_opens: ["", "<?php ", ""],
    short_opens: ["", "<?= ", ""],
    blocks: ["", "<?php $a ?>", ""],
    blocks_in_attributes: ['<a b="', "<?= $c ?>", '">'],
    blocks_in_comments: ["<!--", "<?php $c ?>", "-->"],
    blocks_in_scripts: ["<script>", "a(<?= $b ?>);", "</script>"],
    blocks_in_script_strings: ['<script>a = "', "<?= $b ?>", '";</script>'],
    touching_blocks_in_scripts: ["<script>a", "<?= $b ?><?php ?>", "</script>"],
    blocks_in_style_comments: ["<style>/*", "<?= $b ?> c", "*/</style>"],
    question_marks: ["<?php ", "?", ""],
    closes: ["", "?>", ""],
    variables: ["<?php ", "$a ", ""],
    dollars: ["<?php ", "$", ""],
    long_names: ["<?php ", "a", ""],
    names_and_calls: ["<?php ", "a(b, c: 1)->d::E ", ""],
    open_parens: ["<?php ", "(", ""],
    casts: ["<?php ", "(int) ", ""],
    cast_look_aheads: ["<?php ", "( int ", ""],
    spaces_in_parens: ["<?php (", " ", ")"],
    numbers: ["<?php ", "1_0.5e3 0x1F 0b1 ", ""],
    line_comments: ["<?php ", "// a\n", ""],
    comment_openers: ["<?php ", "/*", ""],
    attributes: ["<?php ", "#[A(1)] ", ""],
    open_attributes: ["<?php ", "#[A(", ""],
    single_quotes: ["<?php ", "'", ""],
    double_quotes: ["<?php ", '"', ""],
    interpolations: ['<?php "', '{$a["b"]} $c->d $e[0] ${f} ', '"'],
    open_interpolations: ['<?php "', "{$", '"'],
    dollar_braces: ['<?php "', "${a", '"'],
    braces_in_strings: ['<?php "', "{", '"'],
    arrows_in_strings: ['<?php "$a', "->", '"'],
    heredoc_openers: ["<?php ", "<<<", ""],
    open_heredocs: ["<?php ", "<<<A\n", ""],
    heredocs: ["<?php ", "<<<A\nb\nA;\n", ""],
    heredocs_with_false_ends: ["<?php ", "<<<A\nB;\nA;\n", ""],
    heredocs_with_late_ends: ["<?php ", "<<<A\nb\nA . 1;\n", ""],
    nowdocs: ["<?php ", "<<<'A'\nB;\nA;\n", ""],
    heredoc_bodies: ["<?php <<<A\n", "b {$c} $d\n", "A;"],
    false_ends_in_a_body: ["<?php <<<A\n", "B;\n", "A;"],
    long_heredoc_labels: ["<?php <<<", "A", "\nb\n"],
    heredocs_after_long_code: ["<?php ", "$a = 1; ".repeat(20) + "<<<A\nB;\nA;\n", ""],
    halts: ["<?php ", "__halt_compiler", ""],
  };
  // the work a run of n more units adds, from n units on to 2n, and from 2n
  // to 4n: twice as much when the work is linear, four times when quadratic.
  // Measured past the first 256 units, where a unit that nests has filled the
  // grammar's 256-frame stack and costs the same from then on
  const growth = (text: (n: number) => string, n: number) => {
    const one = steps(text(n));
    const two = steps(text(2 * n));
    const four = steps(text(4 * n));
    return (four - two) / (two - one);
  };

  for (const [kind, [before, unit, after]] of Object.entries(runs)) {
    it(`grows linearly on ${kind.replace(/_/g, " ")}`, () => {
      const ratio = growth((n) => before + unit.repeat(n) + after, 1024);
      expect([kind, ratio]).toEqual([kind, expect.closeTo(2, 0.2)]);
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
