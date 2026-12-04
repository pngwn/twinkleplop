import { describe, it, expect, test } from "vitest";
import { tokenize } from "@twinkleplop/core";
import { verify } from "@twinkleplop/core/compile";
import { grammar, raw_grammar } from "./index.js";
import fs from "node:fs";
import path from "node:path";

const test_dir = path.join(import.meta.dirname, "..", "test");
const input_files = fs
  .readdirSync(test_dir)
  .filter((file) => file.endsWith(".svx"))
  .map((file) => [file, fs.readFileSync(path.join(test_dir, file), "utf-8")]);

const output_modules = import.meta.glob("../test/*.output.js", {
  eager: true,
}) as Record<string, { test: string }>;

const output_files = Object.entries(output_modules).map((module) => [
  path.basename(module[0]),
  module[1].test,
]);

input_files.sort((a, b) => a[0].localeCompare(b[0]));
output_files.sort((a, b) => a[0].localeCompare(b[0]));

function get_tokens(input: string) {
  const result = tokenize(input, grammar);
  const tokens = [];
  for (let i = 0; i < result.tokens.length / 3; i++) {
    const type = result.token_types[result.tokens[i * 3]];
    const start = result.tokens[i * 3 + 1];
    const end = result.tokens[i * 3 + 2];
    const match = input.substring(start, end);
    tokens.push({ type, start, end, match });
  }
  return tokens;
}

const pairs = (input: string) => get_tokens(input).map((token) => [token.type, token.match]);

describe("mdsvex grammar", () => {
  test("verify", () => {
    const issues = verify(raw_grammar);
    expect(issues).toEqual([]);
  });

  test("every fixture has a snapshot", () => {
    expect(output_files.map(([file]) => file)).toEqual(
      input_files.map(([file]) => file.replace(".svx", ".output.js")),
    );
  });

  for (let i = 0; i < input_files.length; i++) {
    const test_name = input_files[i][0].replace(".svx", "");
    it(`should tokenize ${test_name}`, () => {
      const tokens = get_tokens(input_files[i][1]);
      expect(tokens).toEqual(output_files[i][1]);
    });
  }
});

describe("emphasis", () => {
  it("keeps the two delimiters apart", () => {
    expect(pairs("_a_ *b*")).toEqual([
      ["italic_open", "_"],
      ["italic", "a"],
      ["italic_close", "_"],
      ["bold_open", "*"],
      ["bold", "b"],
      ["bold_close", "*"],
    ]);
  });

  it.each(["snake_case_word", "2*3*4", "a * b * c", "_ a _", "_never closed", "a*b* c"])(
    "reads %s as text",
    (input) => {
      expect(pairs(input)).toEqual([]);
    },
  );

  it("closes strong before an underscore", () => {
    expect(pairs("_*a*_ b").map(([type]) => type)).toEqual([
      "italic_open",
      "bold_open",
      "bold",
      "bold_close",
      "italic_close",
    ]);
  });

  it("nests a doubled delimiter", () => {
    expect(pairs("**a** __b__ ***c***")).toEqual([
      ["bold_open", "**"],
      ["bold", "a"],
      ["bold_close", "**"],
      ["italic_open", "__"],
      ["italic", "b"],
      ["italic_close", "__"],
      ["bold_open", "***"],
      ["bold", "c"],
      ["bold_close", "***"],
    ]);
    expect(pairs("_a _b_ c_").map(([type]) => type)).toEqual([
      "italic_open",
      "italic",
      "italic_open",
      "italic",
      "italic_close",
      "italic",
      "italic_close",
    ]);
  });

  it("does not close after whitespace", () => {
    expect(pairs("_foo bar _")).toEqual([]);
  });

  it("runs over a line end", () => {
    expect(pairs("*a\nb* c")).toEqual([
      ["bold_open", "*"],
      ["bold", "a\nb"],
      ["bold_close", "*"],
    ]);
    expect(pairs("_a\\\nb_").map(([type]) => type)).toEqual([
      "italic_open",
      "italic",
      "hard_break",
      "italic",
      "italic_close",
    ]);
  });

  it.each(["*a\n\nb*", "*a\n- b*", "*a\n# b*", "*a\n> b*", "*a\n| b* |", "# *a\nb*", "*a *b c\nd"])(
    "ends with the paragraph in %j",
    (input) => {
      expect(pairs(input).map(([type]) => type)).not.toContain("bold_open");
    },
  );

  it("opens a nested delimiter only when both can close", () => {
    expect(pairs("*a *b c* d").map(([type]) => type)).toEqual(["bold_open", "bold", "bold_close"]);
  });
});

describe("lookahead", () => {
  it.each([
    ["[text] alone", []],
    ["AT&T", []],
    ["a :tada: b", []],
    ["a < b", []],
    ["x^2 + y^2", []],
    ["~ 5", []],
  ])("reads %s as text", (input, expected) => {
    expect(pairs(input)).toEqual(expected);
  });

  it("gives a rejected delimiter the heading token", () => {
    expect(pairs("# a: b & c [d] e_f")).toEqual([
      ["heading_marker", "# "],
      ["heading", "a: b & c [d] e_f"],
    ]);
  });

  it("tells a tag from an autolink", () => {
    expect(pairs("<svelte:head>").map(([type]) => type)).toEqual([
      "punctuation",
      "keyword",
      "punctuation",
      "tag_name",
      "punctuation",
    ]);
    expect(pairs("<https://a.b/c>")).toEqual([
      ["autolink_open", "<"],
      ["autolink", "https://a.b/c"],
      ["autolink_close", ">"],
    ]);
    expect(pairs('<a href="https://a.b">')[1]).toEqual(["tag_name", "a"]);
  });
});

describe("code spans", () => {
  it("runs over a line end but not a blank line", () => {
    expect(pairs("a `b\nc` d")).toEqual([
      ["code_open", "`"],
      ["code", "b\nc"],
      ["code_close", "`"],
    ]);
    expect(pairs("a `b\n\nc` d")).toEqual([]);
  });

  it("closes on a run of the same length", () => {
    const tokens = pairs("` `` ` b");
    expect(tokens.map(([type]) => type).join(" ")).toMatch(/^code_open (code )+code_close$/);
    expect(tokens.map(([, text]) => text).join("")).toBe("` `` `");
  });
});

describe("directives", () => {
  it("reads a directive in a label, in link text and in emphasis", () => {
    for (const input of [":a[x :b[y](k=v) z]", "[x :b[y](k=v) z](/u)", "_x :b[y](k=v) z_"]) {
      expect(pairs(input)).toContainEqual(["function", "b"]);
      expect(pairs(input)).toContainEqual(["parameter", "k"]);
    }
  });

  it.each([
    "::name some text",
    "::name:",
    ":::name [x]",
    "::name(k=v) junk",
    ":: name",
    "::1name",
    ":d[unclosed",
    "see ::toc and :tada: at 10:30 with std::vector",
  ])("reads %s as text", (input) => {
    expect(pairs(input)).toEqual([]);
  });

  it("keeps a text colon in the style around it", () => {
    expect(pairs("*a: b*")).toEqual([
      ["bold_open", "*"],
      ["bold", "a: b"],
      ["bold_close", "*"],
    ]);
  });
});

describe("blocks", () => {
  it("tells a thematic break from strong", () => {
    expect(pairs("***\n")).toEqual([["hr", "***\n"]]);
    expect(pairs("***a***\n")[0]).toEqual(["bold_open", "***"]);
    expect(pairs("---a\n")).toEqual([]);
  });

  it("reads imports after a blank line but not after content", () => {
    const scripts = (input: string) =>
      pairs(input)
        .filter(([type]) => type === "raw_script")
        .map(([, text]) => text.trim());
    expect(scripts("import a from 'a'\n\nimport b from 'b'\n")).toEqual([
      "import a from 'a'",
      "import b from 'b'",
    ]);
    expect(pairs("# a\n\nimport b from 'b'\n").map(([type]) => type)).not.toContain("raw_script");
  });
});

describe("fences", () => {
  it("closes on at least as many backticks as opened it", () => {
    const input = "````md\n```js\nx\n```\n`````\nafter _a_\n";
    expect(pairs(input)).toEqual([
      ["code_fence", "````"],
      ["code_language", "md"],
      ["raw_code_block", "\n```js\nx\n```\n"],
      ["code_fence", "`````\n"],
      ["italic_open", "_"],
      ["italic", "a"],
      ["italic_close", "_"],
    ]);
  });

  it("keeps a line with text after the backticks as code", () => {
    const input = "```\n``` js\n```\n";
    expect(pairs(input)).toEqual([
      ["code_fence", "```"],
      ["raw_code_block", "\n``` js\n"],
      ["code_fence", "```\n"],
    ]);
  });

  it("runs an unclosed fence to the end", () => {
    expect(pairs("```js\nlet x\n").at(-1)).toEqual(["raw_code_block", "\nlet x\n"]);
  });
});

describe("stack balance", () => {
  // the stack has 256 slots, a frame leaked per line sends a later close to the wrong state
  it("tokenizes the tail after 300 of every line form", () => {
    const unit = [
      "# heading _a_ *b* `c` [d](e) :f[g](h=i) &amp; <J k={l} /> {m}",
      "para _a *b ~~c `d [e](f",
      "_unclosed *nested [link text",
      "a_b c*d [x] y & z : w < v ^ u ~ t",
      "x^2^ H~2~O $`m`$ ``c`` `#!js x`",
      "- [ ] task",
      "- # heading in item",
      "12. ordered *item",
      "> quote _a",
      "> > nested",
      "| a | *b | `c |",
      "| - | :-: |",
      "[ref]: /url 'title'",
      "[^note]: text _a",
      "::leaf[label *a](k=v, q='r'",
      "::leaf(k=",
      ":::container[open [nested",
      ":::",
      ":inline[label _a [b](c=",
      "![alt [x](y",
      "[![img](a)](b)",
      "<https://example.com",
      "<b>bold</b> <Component a='b {c}' {d} />",
      "{#if a}{:else}{/if}{@html b}",
      "```js",
      "code _a [b {c",
      "```",
      "````",
      "```",
      "````",
      "---",
      "text\\",
      "",
    ].join("\n");
    const input = `${unit}\n`.repeat(300) + "_a_ :b[c](d=e) <F g={h} />";
    const tail = get_tokens(input)
      .slice(-21)
      .map((token) => [token.type, token.match]);
    expect(tail).toEqual([
      ["italic_open", "_"],
      ["italic", "a"],
      ["italic_close", "_"],
      ["punctuation", ":"],
      ["function", "b"],
      ["link_text_open", "["],
      ["link_text", "c"],
      ["link_text_close", "]"],
      ["punctuation", "("],
      ["parameter", "d"],
      ["operator", "="],
      ["string", "e"],
      ["punctuation", ")"],
      ["punctuation", "<"],
      ["tag_name", "F"],
      ["attr_name", "g"],
      ["operator", "="],
      ["expression", "{"],
      ["raw_svelte_expression", "h"],
      ["expression", "}"],
      ["punctuation", "/>"],
    ]);
  });
});

describe("quotes end where they should", () => {
  // positions differ between the two inputs, so compare type and text
  const from = (input: string, cut: number) =>
    get_tokens(input)
      .filter((token) => token.start >= cut)
      .map((token) => [token.type, token.match]);
  const titles = (input: string) =>
    get_tokens(input)
      .filter((token) => token.type === "url_title")
      .map((token) => token.match);

  it.each([
    ["<p>{'oops", "}</p>"],
    ['<p>{"oops', "}</p>"],
    ["<button onclick={() => f('oops", ")}>x</button>"],
    ["{#if a === 'oops", "}x{/if}"],
  ])("an unclosed string in %j ends at the line break, not the expression", (first, second) => {
    const quote = first.includes('"') ? '"' : "'";
    for (const eol of ["\n", "\r\n"]) {
      const rest = `${eol}${second}\n<p>hi</p>`;
      const open = `${first}${rest}`;
      const closed = `${first}${quote}${rest}`;
      expect(from(open, first.length)).toEqual(from(closed, first.length + 1));
    }
  });

  it.each([
    ['<p>{`a "b\nc" d`}</p>'],
    ["<p class={`x 'y\nz' w`}>q</p>"],
    ["<p>{`Don't\nstop`}</p>"],
    ['<p>{`a \\` "b\nc" d`}</p>'],
    ["<p>{`a ${`b}`} c`}</p>"],
    ["<p>{`a ${f({ b: `'c\n${d}` })} e`}</p>"],
    ["{#if `a 'b\nc'`}x{/if}"],
  ])("a template literal in %j closes where its backtick does", (src) => {
    for (const eol of ["\n", "\r\n"]) {
      const head = src.replaceAll("\n", eol);
      const close = head.lastIndexOf("`") + 1;
      const next = "<p>{y}</p> _b_";
      const input = `${head}${eol}${eol}${next}`;
      expect(get_tokens(input).find((token) => token.start === close)).toMatchObject({
        type: "expression",
        match: "}",
      });
      expect(from(input, input.length - next.length)).toEqual(pairs(next));
    }
  });

  it.each([
    ["<p>{", "s.replace(/`/g, '')", "}</p>"],
    ["<p>{", "s.split(/[`'/}]/)", "}</p>"],
    ["", "{a ? /`/ : /'/", "}"],
    ["<p class={", "/'/.test(s) ? 'a' : 'b'", "}>q</p>"],
    ["{#if ", "/`/.test(s)", "}x{/if}"],
    ["<p>{", "(a + b) / 2 / c", "}</p>"],
    ["<p>{", "count++ / 2", "}</p>"],
    ["<p>{", "of / 2", "}</p>"],
    ["<p>{", "xéin / 2", "}</p>"],
    ["<p>{", "x as Foo<Bar> / 2", "}</p>"],
    ["<p>{", "f<T> / 2", "}</p>"],
    ["<p>{", "x, /a/ / 2", "}<b>{z}</b>"],
    ["<p>{", "x, /a/gi / 2", "}<b>{z}</b>"],
  ])("a regex or a division in %j%j%j ends where it should", (open, body, close) => {
    for (const eol of ["\n", "\r\n"]) {
      const next = "<div>hi</div>\n\n# Title\n\n*text* _b_";
      const input = `${open}${body}${close}${eol}${next}`;
      expect(from(input, input.length - next.length)).toEqual(pairs(next));
    }
  });

  it.each([["[a](/u "], ["[a]: /u "]])("a title after %j may run over a line break", (head) => {
    for (const quote of ['"', "'"]) {
      expect(titles(`${head}${quote}t\nx${quote} after`)).toEqual([`${quote}t\nx${quote}`]);
    }
  });

  it.each([['- [a](/u "t\n  u") after'], ['[a](/u "t\r\n \tu") after'], ['[a]: /u "t\n   u"']])(
    "a title whose next line starts with spaces is one url_title (%j)",
    (input) => {
      const start = input.indexOf('"');
      expect(titles(input)).toEqual([input.slice(start, input.lastIndexOf('"') + 1)]);
    },
  );

  it.each([[':a[b](c="oops'], [":a[b](c='oops"], ['::a[b](c="oops']])(
    "an unclosed directive value in %s ends at the line break",
    (head) => {
      for (const eol of ["\n", "\r\n"]) {
        const next = "next _b_";
        const input = `${head}${eol}${next}`;
        expect(from(input, input.length - next.length)).toEqual(pairs(next));
      }
    },
  );

  it.each([
    ["[a](/u "],
    ["[a]: /u "],
    ["x [a](/u "],
    ["- [a](/u "],
    ["- > [a](/u "],
    ["1. > see [a](/u "],
    ["> para\n    lazy\n[a](/u "],
  ])("outside a block quote too, a title after %j goes on past the next line's `>`", (head) => {
    for (const eol of ["\n", "\r\n"]) {
      for (const indent of ["", "  ", "   "]) {
        const input = `${head}"t${eol}${indent}> u") after`;
        expect(titles(input).join("")).toBe(`"t${eol}u"`);
        expect(
          get_tokens(input).filter(
            (token) => token.start > head.length && token.type === "blockquote_marker",
          ),
        ).toHaveLength(1);
      }
    }
  });

  it.each([["[a](/u "], ["[a]: /u "], ["- [a](/u "], ["1. [a](/u "], ["> [a](/u "]])(
    "a `>` after 4 or more columns of indent stays title text after %j",
    (head) => {
      for (const eol of ["\n", "\r\n"]) {
        const quote = head.startsWith(">") ? ">" : "";
        for (const indent of ["    ", "\t", "  \t", "       ", `${quote}     `, `${quote}\t\t`]) {
          const input = `${head}"t${eol}${indent}> u") after`;
          const last = input.lastIndexOf(">");
          expect(
            get_tokens(input).find((token) => token.start <= last && last < token.end)?.type,
          ).toBe("url_title");
          const close = input.lastIndexOf('"') + 1;
          expect(get_tokens(input).find((token) => token.end === close)?.type).toBe("url_title");
        }
      }
    },
  );

  it.each([
    ['> [a](/u "t\n> u") after'],
    ['> x [a](/u "t\r\n> u") after'],
    ['> - [a](/u "t\n>   u") after'],
    ['> 1. [a](/u "t\n>    u") after'],
    ['> *[a](/u "t\n> u")* after'],
    ['> [^1]: [a](/u "t\n> u") after'],
    ['> a\n[a](/u "t\n> u") after'],
    ['> - a\n[a](/u "t\n> u") after'],
    ['> a\\\n[a](/u "t\n> u") after'],
  ])(
    "a title in a block quote goes on past the next line's `>`, in a list item or a lazy line (%j)",
    (input) => {
      const eol = input.includes("\r\n") ? "\r\n" : "\n";
      expect(titles(input).join("")).toBe(`"t${eol}u"`);
      const close = input.lastIndexOf(")");
      expect(get_tokens(input).find((token) => token.start === close)?.type).toBe("url_link");
    },
  );

  it("a link definition's title in a block quote goes on past the next line's `>`", () => {
    expect(titles('> [a]: /u "t\n> u"').join("")).toBe('"t\nu"');
  });

  it.each([["| [a](/u "], ["| x | ![a](/u "]])(
    "a title in a table row after %j ends at the row's end, a row is one line",
    (head) => {
      for (const eol of ["\n", "\r\n"]) {
        const next = "| b | c _d_ |";
        const input = `${head}"t |${eol}${next}`;
        expect(titles(input)).toEqual(['"t |']);
        expect(from(input, input.length - next.length)).toEqual(pairs(next));
      }
    },
  );

  it("a title in a heading ends at the line break, a heading is one line", () => {
    const next = 'more" _b_';
    const input = `# [a](/u "t\n${next}`;
    expect(titles(input)).toEqual(['"t']);
    expect(from(input, input.length - next.length)).toEqual(pairs(next));
  });

  it.each([["\n\n"], ["\r\n\r\n"], ["\n \t\n"], ["\n>\n"]])(
    "an unclosed title stops at a blank line (%j)",
    (gap) => {
      for (const head of ["[a](/u ", "[a]: /u "]) {
        const next = "next _b_";
        const input = `${head}"t\nx${gap}${next}`;
        expect(titles(input)).toEqual(['"t\nx']);
        expect(from(input, input.length - next.length)).toEqual(pairs(next));
      }
    },
  );

  it("a link definition's destination ends at a cr, so the cr of a crlf is not url text", () => {
    const input = "[a]: /u\r\nnext _b_";
    expect(
      get_tokens(input)
        .filter((token) => token.type === "url")
        .map((t) => t.match),
    ).toEqual(["/u"]);
  });
});
