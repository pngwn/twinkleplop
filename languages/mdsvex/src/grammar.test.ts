import { describe, it, expect, test } from "vitest";
import { tokenize } from "@twinkleplop/core";
import { verify } from "@twinkleplop/core/compile";
import { grammar, raw_grammar, tokenize as make_language } from "./index.js";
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
    ["<p>{", "x. if (a) / 2", "}</p>"],
    ["<p>{", "x.\nif (a) / 2", "}</p>"],
    ["<p>{", "a. return / 2", "}</p>"],
    ["<p>{", "a. typeof / 2", "}</p>"],
    ["<p>{", "x?. for (y) / 2", "}</p>"],
    ["<p>{", "a.\twith (b) / 2", "}</p>"],
    ["<p>{", "this.#if(a) / 2", "}</p>"],
    ["<p>{", "this.#return / 2", "}</p>"],
    ["<p class={", "x. if (a) / 2", "}>q</p>"],
    ['<p class="a {', "a. return / 2", '} b">q</p>'],
    ["{@html ", "this.#if(a) / 2", "}"],
    ["{#if a}{@const y = ", "a.\twith (b) / 2", "}{/if}"],
    ["<p>{() => ", "x.\nif (a) / 2", "}</p>"],
    ["<button onclick={() => { ", "x?. for (y) / 2", " }}>x</button>"],
    ["<p>{`a ${", "a. typeof / 2", "} b`}</p>"],
    ["<p>{", "a./* c */return / 2", "}</p>"],
    ["<p>{", "a./* c */if(b) / 2", "}</p>"],
    ["<p>{", "a.\n// c\nreturn / 2", "}</p>"],
    ["<p>{", "a?./* c */in / 2", "}</p>"],
    ["<p>{", "a > /`/.test(b)", "}</p>"],
    ["<p>{", "a +-/`/.test(b)", "}</p>"],
    ["<p>{", "a++ / `a\nb`.length", "}</p>"],
    ["<div class={", "a > /`/.test(b)", "}>q</div>"],
    ["{#if a}{@const v = ", "a > /`/.test(b)", "}{/if}"],
    ["<p>{", "() => { if (x) {} /`/.test(s) }", "}</p>"],
    ["<p>{", "a > /'/.test(b) ||\n c > /'/.test(d)", "}</p>"],
    ["<p>{", "() => { if (a) b; else /`/.test(s) }", "}</p>"],
    ["<p>{", "() => { for await (const x of y) /`/.test(s) }", "}</p>"],
    ["<p>{", "() => { if (a > /[(]/.test(b)) /`/.test(s) }", "}</p>"],
    ["{#if a}x", "{:else  if (a) / 2 > 1", "}{/if}"],
    ["{#if a}x", "{:else\tif (a + b) / 2 > c", "}{/if}"],
    ["{#if a}x", "{:else\nif (a) / 2 > 1", "}{/if}"],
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

  it.each([["[a](/u "], ["[a]: /u "], ["> [a](/u "]])(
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
    ['> para\n    lazy\n[a](/u "t\n> u") after'],
    ['- > [a](/u "t\n  > u") after'],
    ['1. > see [a](/u "t\n   > u") after'],
  ])(
    "a title in a block quote goes on past the next line's `>`, in a list item or a lazy line (%j)",
    (input) => {
      const eol = input.includes("\r\n") ? "\r\n" : "\n";
      expect(titles(input).join("")).toBe(`"t${eol}u"`);
      const close = input.lastIndexOf(")");
      expect(get_tokens(input).find((token) => token.start === close)?.type).toBe("url_link");
    },
  );

  it.each([
    ['> [a](/u "t\n===\nx") after'],
    ["> [a](/u 't\n==\nx') after"],
    ['> [a](/u "t\n--\nx") after'],
    ['- [a](/u "t\n--\nx") after'],
    ["1. [a](/u 't\n=\nx') after"],
    ['> > [a](/u "t\n  ==\nx") after'],
    ['> a\n[b](/u "t\n==\nx") after'],
    ['> [d]: /u "t\n===\nx"'],
  ])(
    "in a block quote or list item, a lazy line that would be a setext underline does not end a title (%j)",
    (input) => {
      const quote = input.includes("'") ? "'" : '"';
      const start = input.indexOf(quote);
      const end = input.lastIndexOf(quote) + 1;
      expect(titles(input).join("")).toBe(input.slice(start, end));
    },
  );

  it.each([
    ['> [a](/u "t\n1234567890. x\nz") *b*'],
    ['- [a](/u "t\n1234567890) x\nz") *b*'],
    ['1234567890. [a](/u "t\n*\nz") *b*'],
    ['x\n2. [a](/u "t\n*\nz") *b*'],
    ['x\n2) [a](/u "t\n+\nz") *b*'],
    ['x\n10. y\n[a](/u "t\n*\nz") *b*'],
    ['[^1]: see [a](/u "t\n===\nz") *b*'],
    ['[^1]: see [a](/u "t\n--\nz") *b*'],
  ])(
    "a title goes on over a line after a ten digit marker, an ordered item from 2 after text, or a footnote definition (%j)",
    (input) => {
      const close = input.lastIndexOf(")");
      const list = get_tokens(input);
      expect(list.filter((token) => token.type === "url_title").at(-1)?.end).toBe(close);
      expect(list.find((token) => token.start === close)?.type).toBe("url_link");
      expect(from(input, close + 2)).toEqual(from("*b*", 0));
    },
  );

  it.each([
    ['[a](/u\r"t") after', '"t"'],
    ['[a](/u \r"t") after', '"t"'],
    ["[a](\r/u) after", ""],
  ])("a lone cr in a link destination does not end the link (%j)", (input, title) => {
    expect(titles(input).join("")).toBe(title);
    const close = input.lastIndexOf(")");
    expect(get_tokens(input).find((token) => token.start === close)?.type).toBe("url_link");
  });

  it("a lone cr in a link definition's destination may come before its title", () => {
    expect(titles('[d]: /u\r"t"').join("")).toBe('"t"');
  });

  it("a link definition's title in a block quote goes on past the next line's `>`", () => {
    expect(titles('> [a]: /u "t\n> u"').join("")).toBe('"t\nu"');
  });

  it.each([["| [a](/u "], ["| x | ![a](/u "]])(
    "a `|` line may be a paragraph, so a title after %j runs on and stops at a blank line",
    (head) => {
      for (const eol of ["\n", "\r\n"]) {
        const next = "next _b_";
        const input = `${head}"t |${eol}| u |${eol}${eol}${next}`;
        expect(titles(input).join("")).toBe(`"t |${eol}| u |`);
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

  // mdsvex blocks and script or style tags start a block, which ends the
  // paragraph and the title in it
  it.each([["{#if x}"], ["{:else}"], ["{/if}"], ["::note"], ["<script>"], ["<style>"]])(
    "an unclosed title stops at a line that starts with %j",
    (start) => {
      for (const head of ["[a](/u ", "> [a](/u ", '[a](/u"x" ', "[a]: /u "]) {
        for (const eol of ["\n", "\r\n"]) {
          const next = `${start}${eol}*e*`;
          const input = `${head}"t${eol}x${eol}${next}`;
          expect(titles(input), input).toEqual([`"t${eol}x`]);
          expect(from(input, input.length - next.length), input).toEqual(pairs(next));
        }
      }
    },
  );

  it.each([
    ["[a](http://x/it's) after", "http://x/it's"],
    ['[a](/u"t") after', '/u"t"'],
    ['[a]("t") after', '"t"'],
    ['[a]( "t") after', '"t"'],
    ["[a](/u(t)) after", "/u(t"],
    ["[a]: http://x/it's", "http://x/it's"],
    ['[a]: /u"t"', '/u"t"'],
  ])("a quote or paren that cannot start a title is url text (%j)", (input, url) => {
    expect(titles(input)).toEqual([]);
    expect(
      get_tokens(input)
        .filter((token) => token.type === "url")
        .map((token) => token.match)
        .join("")
        .trim(),
    ).toBe(url);
  });

  it.each([
    ['[a](/u "t") after', '"t"'],
    ["[a](/u (t)) after", "(t)"],
    ["[a](/u (a \\) b)) after", "(a \\) b)"],
    ["[a]: /u (t)", "(t)"],
  ])("a title after a space in %j is url_title", (input, title) => {
    expect(titles(input).join("")).toBe(title);
  });

  it.each([
    ["[a](/u (t\nx)) after"],
    ["[a](/u\t(t\nx)) after"],
    ["[a](/u (t\r\nx)) after"],
    ["[a](/u (t\nx\n\nnext _b_"],
    ["[a](/u (t\n===\nx))"],
    ["> [a](/u (t\n*\nx))"],
    ["- [a](/u (t\n> x\nx))"],
    ["  [a](/u (t\n===\nx))"],
    ["[a]: /u (t\nx)"],
  ])("a paren title that does not close on its line is url text, as before (%j)", (input) => {
    expect(titles(input)).toEqual([]);
    const line = input.search(/\r?\n|$/);
    const head = get_tokens(input).filter((token) => token.start < line && token.type === "url");
    expect(head.map((token) => token.match).join("")).toContain("(t");
    // the lines after it read as they do after a link with no title
    const plain = input.replace(" (t", "").replace("\t(t", "");
    const cut = input.slice(line).length;
    expect(from(input, input.length - cut)).toEqual(from(plain, plain.length - cut));
  });

  it.each([
    ["# h"],
    ["## h"],
    ["```js"],
    ["~~~"],
    ["- item"],
    ["* item"],
    ["+ item"],
    ["1. item"],
    ["---"],
    ["- - -"],
    ["***"],
    ["* * *"],
    ["___"],
    ["-"],
    ["  # h"],
    ["> # h"],
    ["> - item"],
    ["** *"],
    ["-- -"],
    ["_ _ _"],
  ])("a title ends before a line that starts a block (%j)", (line) => {
    for (const eol of ["\n", "\r\n"]) {
      const head = line.startsWith(">") ? '> [a](/u "t' : '[a](/u "t';
      const input = `${head}${eol}${line}${eol}"`;
      expect(titles(input)).toEqual(['"t']);
    }
  });

  it.each([
    ["#hashtag"],
    ["####### seven"],
    ["```a`b"],
    ["-x"],
    ["--x"],
    ["**bold**"],
    ["*"],
    ["+"],
    ["2. item"],
    ["1."],
    ["__x"],
    ["=x"],
    ["    # code"],
    ["\t- code"],
    ["> text"],
    ["__"],
    ["**"],
    ["-- x"],
    ["* "],
  ])("a title goes on over a line that does not start a block (%j)", (line) => {
    for (const eol of ["\n", "\r\n"]) {
      const input = `[a](/u "t${eol}${line}${eol}u") after`;
      const close = input.lastIndexOf(")");
      expect(get_tokens(input).find((t) => t.start === close)?.type).toBe("url_link");
      expect(titles(input).join("").endsWith('u"')).toBe(true);
    }
  });

  it.each([
    ['[a](/u "t" x) after', "x) after"],
    ["[a](/u (t)\r\r## h", "## h"],
    ["[a](/u 't'x) after", "x) after"],
  ])("after a closed title only spaces and the `)` belong to the link (%j)", (input, rest) => {
    const cut = input.length - rest.length;
    expect(get_tokens(input).filter((token) => token.end > cut && /url/.test(token.type))).toEqual(
      [],
    );
  });
  it.each([
    ["[](' '\n>'", ["'"]],
    ['[](" "\n> x\ny"', ['"']],
    ['[](" "\n===\nx"', ['"']],
    ["> [](' '\n*\nx'", ["'"]],
    ["> [](' '\n2. y\nx'", ["'"]],
    ['[a]: it\'s "t\n> x"', ['"t']],
    ["[a](/u'x 't\n- - -\ny'", ["'t"]],
    ['[](" "\n<p>\nx"', ['"']],
    ["[](' '\n<!-- c -->", ["'"]],
  ])(
    "a title after a destination that holds a quote ends at a line that may end its paragraph (%j)",
    (input, expected) => {
      expect(titles(input)).toEqual(expected);
    },
  );

  it.each([['[a](/u "t\n*\nx")'], ['[a](/u "t\n===\nx")'], ['> [a](/u "t\n> u")']])(
    "a title after a destination with no quote goes on over a line that may be lazy, as before (%j)",
    (input) => {
      const close = input.lastIndexOf(")");
      expect(get_tokens(input).find((token) => token.start === close)?.type).toBe("url_link");
    },
  );

  it.each([["#"], ["###"]])("a title ends before a `#` line at the end of input (%j)", (line) => {
    expect(titles(`[a](/u "t\n${line}`)).toEqual(['"t']);
  });

  it.each(
    ["#", "##", "###", "####", "#####", "######"].flatMap((hashes) =>
      [
        `${hashes} h\r[a](/u "t\rz") *b*`,
        `${hashes} h\r[a](/u 't\rz') *b*`,
        `${hashes} h\rx\r[a](/u "t\rz") *b*`,
        `${hashes} h\r> [a](/u 't\rz') *b*`,
        `${hashes} h\r- [a](/u "t\rz") *b*`,
        `${hashes} h\r[a](<u v> "t\rz") *b*`,
      ].map((input) => [input]),
    ),
  )(
    "a title after a heading in a file with lone cr line ends goes on over a cr, as before (%j)",
    (input) => {
      const close = input.lastIndexOf(")");
      expect(titles(input).join("")).toBe(/["']t\rz["']/.exec(input)?.[0]);
      expect(get_tokens(input).find((t) => t.start === close)?.type).toBe("url_link");
      expect(get_tokens(input).find((t) => t.start === input.lastIndexOf("b"))?.type).toBe("bold");
    },
  );
  it.each([
    ['[a](<u "x"> "t") after', '"t"'],
    ['[a](<u)> "t") after', '"t"'],
    ["[a](<u (x)> (t)) after", "(t)"],
    ['[a]: <u "x"> "t"', '"t"'],
    ['# [a](<u "x"> "t") after', '"t"'],
  ])("an angle bracket destination may hold spaces, quotes and parens (%j)", (input, title) => {
    expect(titles(input).join("")).toBe(title);
  });

  it.each([
    ['[a](<u "x" _e_', "_e_"],
    ["[a](<u) _e_", "_e_"],
    ["[a](<b)c> _e_", "_e_"],
    ["[a](<b)c>\n_e_", "_e_"],
  ])("an angle bracket that does not close on its line reads as before (%j)", (input, rest) => {
    expect(from(input, input.length - rest.length)).toEqual(pairs(rest));
  });
  it.each([
    ["[a](<u>"],
    ["[a](<u v>"],
    ["[a](<u> "],
    ["[a](<u"],
    ['[a](< "t'],
    ["[a](<u) x"],
    ["[a](/u (t"],
    ["[a](/u ( t"],
    ["# [a](<u v>"],
    ["# [a](/u (t"],
    ["*[a](<u v>"],
    ["*[a](/u (t"],
    ["> [a](<u v>"],
    ["- [a](/u (t"],
    ["[r]: <u>"],
    ["[r]: <u v"],
    ["[r]: <u> "],
    ["[r]: /u (t"],
    ["[r]: <u> (t"],
  ])(
    "a `<` or `(` in a destination at the end of input reads as at the end of its line (%j)",
    (input) => {
      expect(pairs(input)).toEqual(pairs(`${input}\n`));
    },
  );

  it.each([
    ['# h\r[b](/u "t\nz")\n'],
    ["## h\r[b](/u 't\r\nz')\n"],
    ['# *a\r[b](/u "t\nz")*\n'],
    ['# **a\r[b](/u "t\nz")**\n'],
    ['# ~~a\r[b](/u "t\nz")~~\n'],
    ['# *a\rb* [c](/u "t\nz")\n'],
    ['# [a\rb](/u "t\nz")\n'],
    ['# [a](/u\r"t\nz")\n'],
    ['# [a](\r/u "t\nz")\n'],
    ['# [a](/u "t\rx\nz")\n'],
    ['# h x\r[b](/u "t\nz")\n'],
    ['# h_x\r[b](/u "t\nz")\n'],
    ['# h\r> [b](/u "t\nz")\n'],
    ['# h\r[b](<u> "t\nz")\n'],
    ['# h\r![b](/u "t\nz")\n'],
  ])("a title after a lone cr in a heading goes on over a line break, as before (%j)", (input) => {
    const tokens = get_tokens(input);
    const type_at = (at: number) => tokens.find((t) => t.start <= at && at < t.end)?.type ?? "";
    const open = input.search(/["']t/);
    const close = input.lastIndexOf(input[open]);
    for (let at = open; at <= close; at++) {
      if (input[at] !== "\n" && input[at] !== "\r") expect(type_at(at)).toMatch(/url_title/);
    }
    expect(type_at(input.lastIndexOf(")"))).toMatch(/url_link/);
  });

  it.each([["# \r\nq *b*"], ["# \nq *b*"], ["### \r\nq *b*"]])(
    "an empty heading ends at its line break (%j)",
    (input) => {
      expect(from(input, input.indexOf("q"))).toEqual(pairs("q *b*"));
    },
  );
});

describe("emphasis of the same kind nests in emphasis (#220)", () => {
  const language = make_language();
  // "e" marks a char with an emphasis class, "." one without
  const emphasis = (input: string) => {
    const result = language(input);
    const marks = [...input].map(() => ".");
    for (let i = 0; i < result.tokens.length; i += 3) {
      if (/\b(italic|bold|strike)\b/.test(result.token_types[result.tokens[i]])) {
        marks.fill("e", result.tokens[i + 1], result.tokens[i + 2]);
      }
    }
    return marks.join("");
  };

  it.each([
    ["*a **b** c*", "eeeeeeeeeee"],
    ["_a __b__ c_", "eeeeeeeeeee"],
    ["_a ~b~ c_", "eeeeeeeee"],
    ["_a *b* c_", "eeeeeeeee"],
    ["*a _b_ c*", "eeeeeeeee"],
  ])("emphasis keeps its style past a closed inner one (%j)", (input, marks) => {
    expect(emphasis(input)).toBe(marks);
  });

  it.each([
    ['*a [b](/u "t\nz") [*c*](/v) d*', "eeeeeeeeeeeeeeeeeeeeeeeeeeeee"],
    ['**see [d](/u "t\nz") and *it***', "eeeeeeeeeeeeeeeeeeeeeeeeeeeeee"],
    ['*[](u "\n")*q**', "eeeeeeeeeeeeee"],
    ['*a [d](/u "t\nz") x *c* y* end', "eeeeeeeeeeeeeeeeeeeeeeeee...."],
    ['*a [d](/u "t\nz") _c_*', "eeeeeeeeeeeeeeeeeeeee"],
  ])("emphasis after a title over two lines keeps its style (%j)", (input, marks) => {
    expect(emphasis(input)).toBe(marks);
  });

  it.each([
    ["**_本_z**__", "eeeeeeee.."],
    ["_*~a_~*", "eeeee.."],
    ["**_~~_a**_~~", "eeeeeeeee..."],
    ["**x***~~***~~", "eeeeeeeee...."],
    ["**_*) _**_*", "eeeeeeeee.."],
    ["***`c`****_****_", "eeeeeeeeeeee...."],
    ["_\\*~本_~", "eeeeee."],
    ["**_a__a**__", "eeeeeeeee.."],
    ["__*_*a__*", "eeeeeeee."],
    ["*_*本_**_*", "eeeeeeee."],
    ["*_a\r*_**_*", "eeeeeeeee."],
  ])("runs the grammar pairs where commonmark does not read as before (%j)", (input, marks) => {
    expect(emphasis(input)).toBe(marks);
  });

  const types = (input: string) => {
    const result = language(input);
    const out: string[] = [];
    for (let i = 0; i < result.tokens.length; i += 3) {
      out.push(result.token_types[result.tokens[i]]);
    }
    return out;
  };

  it.each([
    [
      "[![<b>](]()",
      [
        "link_text",
        "link_text",
        "punctuation",
        "tag_name",
        "punctuation",
        "",
        "url_link",
        "url",
        "url_link",
      ],
    ],
    [
      "_*[*<v>]()*_",
      [
        "italic",
        "italic bold",
        "italic bold link_text",
        "italic bold link_text",
        "italic punctuation",
        "italic tag_name",
        "italic punctuation",
        "italic bold",
        "italic",
      ],
    ],
    ["_[~<b>]()_~", ["italic", "italic link_text", "italic link_text", "italic", ""]],
  ])("html in link text inside emphasis reads as before (%j)", (input, expected) => {
    expect(types(input)).toEqual(expected);
  });

  it.each([
    ["*[](u '\n')[*]()*", "eeeeeeeeeeeeeee."],
    ["___*[](u '\n')~~a_*~~___", "eeeeeeeeeeeeeeeeeeeee.."],
    ["___*[](u '')~~a_*~~___", "eeeeeeeeeeeeeeeeeeee.."],
    ["*~~_*\r\n&amp;,&amp;本_*b _***", "e..e.eeeeeeeeeeeeeeeeee...."],
    ["<x-y>~~**__\n_**!b c._b c___", ".......eeee.e..eeeeeeeee..."],
    [
      "_*[x1www.a.b<b>]()\t*_b*~~')*____\r\n***__~~~,",
      "eeeeeeeeeeeeeeeeeeeeeee..ee.......ee.......",
    ],
    [
      '**x [*foo* bar][]  [*foo* bar]: /url "title"  y**',
      "eeeeeeeee........ee.eeeeeeeeeeeeeeeeeeeeeeeeeee..",
    ],
    ['*[*a*](a"b(<b>\\\\() x)* c', "eeee..............eee..."],
    ['*[*a*](  " <b>")* c', "eeee..............."],
    ["*[*a*]({x})* c", "eeee.........."],
    ['# **b [*a*](/u "t\nz")** c', "..eeeeeee................"],
    ['######\t**b [*a*](/u\t" "\r\n)** _a_', ".......eeeeeee.........eee...eee"],
  ])("runs that do not surely pair close down the open style as before (%j)", (input, marks) => {
    expect(emphasis(input)).toBe(marks);
  });

  it.each([
    ["*a 「*b*」 c*", "eeeeeeeeeee"],
    ["*a\u00a0*b* c*", "eeeeeeeee"],
  ])("a run reads unicode punctuation and whitespace around it (%j)", (input, marks) => {
    expect(emphasis(input)).toBe(marks);
  });
});

// a cr before a line feed is part of the line break, not url text
describe("a crlf ends a link destination or title as an lf does", () => {
  const read = (input: string) =>
    get_tokens(input).map((token) => [token.type, token.match.replace(/\r\n/g, "\n")]);
  it.each([
    ['[a](u "t\nx\n\nc'],
    ['[a](u "t\n\n# c'],
    ["[a](u\nc"],
    ["[a](u \nc"],
    ['[a]: u "t\n\nc'],
    ['> [a](u "t\n> x\n\nc'],
  ])("%j", (input) => {
    expect(read(input.replace(/\n/g, "\r\n"))).toEqual(read(input));
  });
});
