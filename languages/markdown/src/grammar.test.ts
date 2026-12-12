import { describe, expect, it, test } from "vitest";
import { tokenize } from "@twinkleplop/core";
import type { TokenizerIntrospector } from "@twinkleplop/core";
import { verify } from "@twinkleplop/core/compile";
import fs from "node:fs";
import path from "node:path";
import { grammar, tokenize as make_language, raw_grammar } from "./index.js";

const language = make_language();

const md_path = path.join(import.meta.dirname, "..", "test");
const md_files = fs
  .readdirSync(md_path)
  .filter((file) => file.endsWith(".md"))
  .sort();

function get_tokens(input: string) {
  const result = language(input);
  const tokens: {
    type: string;
    start: number;
    end: number;
    match: string;
  }[] = [];
  for (let i = 0; i < result.tokens.length / 3; i++) {
    const type = result.token_types[result.tokens[i * 3]];
    const start = result.tokens[i * 3 + 1];
    const end = result.tokens[i * 3 + 2];
    const match = input.substring(start, end);
    tokens.push({ type, start, end, match });
  }
  return tokens;
}

describe("Markdown Grammar", () => {
  test("verify", () => {
    const issues = verify(raw_grammar);
    expect(issues).toEqual([]);
  });

  for (const file of md_files) {
    const test_name = file.replace(".md", "");
    it(`should tokenize ${test_name}`, async () => {
      const input = fs.readFileSync(path.join(md_path, file), "utf-8");
      const tokens = get_tokens(input);
      const snapshot_path = path.join(md_path, `${test_name}.output.js`);
      const payload = `export const test = ${JSON.stringify(tokens, null, "\t")};\n`;
      await expect(payload).toMatchFileSnapshot(snapshot_path);
    });
  }
});

describe("stack balance", () => {
  // the state stack has 256 slots, a pop past it rereads the rest of the line as a new block
  it("tokenizes the tail after 300 of every block and inline form", () => {
    const unit = [
      "# Heading **bold",
      "## Tom & Jerry [x] here",
      "- item *open",
      "- [x] done `code",
      "* [link] &amp tail",
      "```js",
      "const x = 1;",
      "```",
      "~~~",
      "raw",
      "~~~",
      "---",
      "***x",
      "**nested \\",
      "line** _a ~~b [c](d",
      "[text](url) and [ref][label] <auto",
      "    indented code",
      "",
    ].join("\n");
    const input = `${unit.repeat(300)}some **b** # not a heading\n`;
    const tail = get_tokens(input)
      .slice(-4)
      .map((t) => [t.type, t.match]);
    expect(tail).toEqual([
      ["code_block", "    indented code\n"],
      ["bold", "**"],
      ["bold", "b"],
      ["bold", "**"],
    ]);
  });

  it("resumes the enclosing state after an entity or bare link text", () => {
    const input = "# Tom & Jerry [x] here\n**a &amp b [c] d** e\n";
    const tokens = get_tokens(input).map((t) => [t.type, t.match]);
    expect(tokens).toEqual([
      ["heading_marker", "#"],
      ["heading", " Tom "],
      ["entity", "&"],
      ["heading", " Jerry "],
      ["link_text", "["],
      ["link_text", "x"],
      ["link_text", "]"],
      ["heading", " here"],
      ["bold", "**"],
      ["bold", "a "],
      ["bold entity", "&amp"],
      ["bold", " b "],
      ["bold link_text", "["],
      ["bold link_text", "c"],
      ["bold link_text", "]"],
      ["bold", " d"],
      ["bold", "**"],
    ]);
  });
});

describe("fidelity", () => {
  const input = "**a _b_ c** `d` [e](f)\n";
  const types = (fidelity: "low" | string[]) => {
    const result = make_language({ fidelity })(input);
    const out: [string, string][] = [];
    for (let i = 0; i < result.tokens.length; i += 3) {
      const type = result.token_types[result.tokens[i]];
      out.push([type, input.slice(result.tokens[i + 1], result.tokens[i + 2])]);
    }
    return out;
  };

  it("clears a style left out of the list and keeps the styles inside it", () => {
    expect(types(["italic", "code", "link_text"])).toEqual([
      ["", "**"],
      ["", "a "],
      ["italic", "_"],
      ["italic", "b"],
      ["italic", "_"],
      ["", " c"],
      ["", "**"],
      ["code", "`"],
      ["code", "d"],
      ["code", "`"],
      ["link_text", "["],
      ["link_text", "e"],
      ["link_text", "]"],
      ["url_link", "("],
      ["url", "f"],
      ["url_link", ")"],
    ]);
  });

  it("drops a cleared style from the composition around it", () => {
    expect(types(["bold"]).slice(0, 7)).toEqual([
      ["bold", "**"],
      ["bold", "a "],
      ["bold", "_"],
      ["bold", "b"],
      ["bold", "_"],
      ["bold", " c"],
      ["bold", "**"],
    ]);
  });

  it("clears every style at low", () => {
    const styled = types("low").filter(([type]) => type !== "");
    expect(styled).toEqual([
      ["url_link", "("],
      ["url", "f"],
      ["url_link", ")"],
    ]);
  });
});

describe("link titles end where the paragraph ends", () => {
  const titles = (input: string) =>
    get_tokens(input)
      .filter((t) => t.type === "url_title")
      .map((t) => t.match);
  // positions differ between the two inputs, so compare type and text
  const from = (input: string, cut: number) =>
    get_tokens(input)
      .filter((t) => t.start >= cut)
      .map((t) => [t.type, t.match]);

  it("a title may run over a line break and the link still closes", () => {
    for (const quote of ['"', "'"]) {
      const input = `[a](/u ${quote}t\nx${quote}) after`;
      expect(titles(input)).toEqual([`${quote}t\nx${quote}`]);
      const close = input.indexOf(")");
      expect(get_tokens(input).find((t) => t.start === close)?.type).toBe("url_link");
      expect(from(input, close + 1)).toEqual([]);
    }
  });

  it.each([
    ['- [a](/u "t\n  u") after'],
    ['[a](/u "t\r\n \tu") after'],
    ['x ![a](b.png "t\n   u")'],
  ])("a title whose next line starts with spaces is one url_title (%j)", (input) => {
    const start = input.indexOf('"');
    expect(titles(input)).toEqual([input.slice(start, input.lastIndexOf('"') + 1)]);
  });

  it.each([
    ["\n\n"],
    ["\r\n\r\n"],
    ["\n \t\n"],
    ["\n    \n"],
    ["\n>\n"],
    ["\n> \n"],
    ["\n>      \n"],
    ["\n> >\t \n"],
  ])("an unclosed title stops at a blank line (%j)", (gap) => {
    const next = "next *b*";
    const input = `[a](/u "t\nx${gap}${next}`;
    expect(titles(input)).toEqual(['"t\nx']);
    expect(from(input, input.length - next.length)).toEqual(from(next, 0));
  });

  it("an escape before a blank line does not carry the title over it", () => {
    const input = '[a](/u "t\\\n\nnext *b*';
    expect(titles(input)).toEqual(['"t\\']);
  });

  it.each([["\n"], ["\r\n"]])(
    "a title in a block quote goes on past the next line's `>` (%j)",
    (eol) => {
      const input = `> [a](/u "t${eol}> u") after`;
      const list = get_tokens(input).map((t) => [t.type, t.match]);
      expect(list.filter(([type]) => type === "blockquote_marker")).toEqual([
        ["blockquote_marker", ">"],
        ["blockquote_marker", ">"],
      ]);
      expect(titles(input).join("")).toBe(`"t${eol}u"`);
      const close = input.lastIndexOf(")");
      expect(get_tokens(input).find((t) => t.start === close)?.type).toBe("url_link");
    },
  );

  it.each([
    ['[a](/u "t\n> u") after'],
    ['[a](/u "t\n  > u") after'],
    ['[a](/u "t\r\n> u") after'],
    ['[a](/u "t\n>u") after'],
    ['x [a](/u "t\n   > u") after'],
  ])("outside a block quote too, a title goes on past the next line's `>` (%j)", (input) => {
    const eol = input.includes("\r\n") ? "\r\n" : "\n";
    expect(titles(input).join("")).toBe(`"t${eol}u"`);
    const at = input.lastIndexOf(">");
    expect(get_tokens(input).find((t) => t.start === at)?.type).toBe("blockquote_marker");
    const close = input.lastIndexOf(")");
    expect(get_tokens(input).find((t) => t.start === close)?.type).toBe("url_link");
  });

  it.each([
    ['> - [a](/u "t\n>   u") after'],
    ['> - [a](/u "t\n> u") after'],
    ['- > [a](/u "t\n  > u") after'],
    ['1. > see [a](/u "t\n   > u") end'],
    ['> para\n    lazy\n[a](/u "t\n> u") after'],
    ['> - [ ] [a](/u "t\n>   u") after'],
    ['> a\n[a](/u "t\n> u") after'],
    ['> a\r\nb [a](/u "t\r\n> u") after'],
    ['> - a\n[a](/u "t\n> u") after'],
    ['> a\\\n[a](/u "t\n> u") after'],
    ['> ---b [a](/u "t\n> u") after'],
    ['>#x [a](/u "t\n> u") after'],
  ])(
    "a title in a block quote goes on past the next line's `>`, in a list item or a lazy line (%j)",
    (input) => {
      const eol = input.includes("\r\n") ? "\r\n" : "\n";
      expect(titles(input).join("")).toBe(`"t${eol}u"`);
      const close = input.lastIndexOf(")");
      expect(get_tokens(input).find((t) => t.start === close)?.type).toBe("url_link");
    },
  );

  it.each([
    ['x [a](/u "t\n    > u") after'],
    ['[a](b "x\n\t> y")'],
    ['[a](/u "t\n  \t> u")'],
    ['1. [a](b "x\n       > y")'],
    ['> [a](b "x\n>     > y")'],
    ['> [a](b "x\r\n> >     > y")'],
  ])("a `>` after 4 or more columns of indent is title text (%j)", (input) => {
    const last = input.lastIndexOf(">");
    expect(get_tokens(input).find((t) => t.start <= last && last < t.end)?.type).toBe("url_title");
    const close = input.lastIndexOf(")");
    expect(get_tokens(input).find((t) => t.start === close)?.type).toBe("url_link");
  });

  it.each([["\n    >\n"], ["\n\t>\n"]])(
    "a line whose `>` is title text does not end the title (%j)",
    (gap) => {
      const input = `[a](/u "t\nx${gap}y") after`;
      const at = input.lastIndexOf(">");
      expect(get_tokens(input).find((t) => t.start <= at && at < t.end)?.type).toBe("url_title");
      const close = input.lastIndexOf(")");
      expect(get_tokens(input).find((t) => t.start === close)?.type).toBe("url_link");
    },
  );

  it("a title in a nested block quote goes on past `> >`", () => {
    const input = '> > [a](/u "t\n> > u") after';
    expect(titles(input).join("")).toBe('"t\nu"');
    expect(
      get_tokens(input)
        .filter((t) => t.type === "blockquote_marker")
        .map((t) => t.match),
    ).toEqual([">", ">", ">", ">"]);
  });

  it("a title in a heading ends at the line break, a heading is one line", () => {
    for (const head of ["# ", "## *", "### **x "]) {
      const next = 'more" *b*';
      const input = `${head}[a](/u "t\n${next}`;
      // inside emphasis the type is a class list, such as "italic url_title"
      expect(
        get_tokens(input)
          .filter((t) => t.type.split(" ").includes("url_title"))
          .map((t) => t.match),
      ).toEqual(['"t']);
      expect(from(input, input.length - next.length)).toEqual(from(next, 0));
    }
  });

  it.each([
    ["[a](http://x/it's) after", "http://x/it's"],
    ['[a](/u"t") after', '/u"t"'],
    ['[a]("t") after', '"t"'],
    ['[a]( "t") after', '"t"'],
    ["[a](/u(t)) after", "/u(t"],
    ['[a](/u\\"t) after', '/u\\"t'],
  ])("a quote or paren that cannot start a title is url text (%j)", (input, url) => {
    expect(titles(input)).toEqual([]);
    expect(
      get_tokens(input)
        .filter((t) => t.type === "url")
        .map((t) => t.match)
        .join("")
        .trim(),
    ).toBe(url);
    expect(from(input, input.indexOf(" after"))).toEqual([]);
  });

  it.each([
    ['[a](/u "t") after', '"t"'],
    ["[a](/u 't') after", "'t'"],
    ["[a](/u (t)) after", "(t)"],
    ['[a](/u  "it\'s") after', '"it\'s"'],
    ["[a](/u (a \\) b)) after", "(a \\) b)"],
    ['[a](<b c> "t") after', '"t"'],
  ])("a title after a space in %j is url_title and the link closes", (input, title) => {
    expect(titles(input).join("")).toBe(title);
    const close = input.lastIndexOf(")");
    expect(get_tokens(input).find((t) => t.start === close)?.type).toBe("url_link");
    expect(from(input, close + 1)).toEqual([]);
  });

  it.each([
    ["[a](/u (t\nx)) after"],
    ["[a](/u\t(t\nx)) after"],
    ["[a](/u (t\r\nx)) after"],
    ["[a](/u (t\nx\n\nnext *b*"],
    ["- [a](/u (t\n> x\nx))"],
    ["> [a](/u (t\n*\nx))"],
    ["> [a](/u (t\n+\nx))"],
    ["> [a](/u (t\n1.\nx))"],
    ["  [a](/u (t\n===\nx))"],
    ["- # [a](/u (t\nnext"],
    ["*[a](/u (t\nx))*"],
  ])("a paren title that does not close on its line is url text, as before (%j)", (input) => {
    expect(titles(input)).toEqual([]);
    const line = input.search(/\r?\n|$/);
    const head = get_tokens(input).filter(
      (t) => t.start < line && t.type.split(" ").includes("url"),
    );
    expect(head.map((t) => t.match).join("")).toContain("(t");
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
    ["__"],
    ["**"],
    ["-- x"],
    ["* "],
    ["==="],
    ["--"],
  ])("a title goes on over a line that does not start a block (%j)", (line) => {
    for (const eol of ["\n", "\r\n"]) {
      const input = `[a](/u "t${eol}${line}${eol}u") after`;
      const close = input.lastIndexOf(")");
      expect(get_tokens(input).find((t) => t.start === close)?.type).toBe("url_link");
      expect(titles(input).join("").endsWith('u"')).toBe(true);
    }
  });

  it.each([
    ['> [a](/u "t\n===\nx") after'],
    ["> [a](/u 't\n==\nx') after"],
    ['> [a](/u "t\n=  \nx") after'],
    ['> [a](/u "t\n--\nx") after'],
    ['> [a](/u "t\n  ===\n  x") after'],
    ['- [a](/u "t\n--\nx") after'],
    ['- [a](/u "t\n===\nx") after'],
    ["1. [a](/u 't\n=\nx') after"],
    ['> > [a](/u "t\n  ==\nx") after'],
    ['> a\n[b](/u "t\n==\nx") after'],
    ['- a\n[b](/u "t\n-- \nx") after'],
    ['> - a\n[b](/u "t\n===\nx") after'],
  ])(
    "in a block quote or list item, a lazy line that would be a setext underline does not end a title (%j)",
    (input) => {
      const start = input.lastIndexOf("](") + 5;
      const close = input.lastIndexOf(")");
      expect(titles(input).join("")).toBe(input.slice(start, close));
      expect(get_tokens(input).find((t) => t.start === close)?.type).toBe("url_link");
    },
  );

  it.each([
    ['[a](/u\r"t") after', '"t"'],
    ['[a](/u \r"t") after', '"t"'],
    ["[a](\r/u) after", ""],
  ])("a lone cr in a link destination does not end the link (%j)", (input, title) => {
    expect(titles(input).join("")).toBe(title);
    const close = input.lastIndexOf(")");
    expect(get_tokens(input).find((t) => t.start === close)?.type).toBe("url_link");
  });

  it.each([
    ['[a](/u "t" x) after', "x) after"],
    ["[a](/u (t)\r\r## h", "## h"],
    ["[a](/u 't'x) after", "x) after"],
  ])("after a closed title only spaces and the `)` belong to the link (%j)", (input, rest) => {
    const cut = input.length - rest.length;
    expect(get_tokens(input).filter((t) => t.end > cut && /url/.test(t.type))).toEqual([]);
  });

  it.each([
    [' [](" "\n>x', ['"']],
    [" [](' '\n> x\ny'", ["'"]],
    ["> [](' '\n*\nx'", ["'"]],
    ["> [](' '\n+\nx'", ["'"]],
    ["> [](' '\n1.\nx'", ["'"]],
    ["> [](' '\n2. y\nx'", ["'"]],
    ['  [](" "\n===\nx"', ['"']],
    ['  [](it\'s "t\n--\nx"', ['"t']],
    ['- [a](/u"x "t\n> y\nz"', ['"t']],
    [' [](" "\n<p>\nx"', ['"']],
    ["[*a*](' '\n<!-- c -->", ["'"]],
  ])(
    "a title after a destination that holds a quote ends at a line that may end its paragraph (%j)",
    (input, expected) => {
      expect(titles(input)).toEqual(expected);
    },
  );

  it.each([['  [a](/u "t\n*\nx")'], ['> [a](/u "t\n===\nx")'], ['> [a](/u "t\n> u")']])(
    "a title after a destination with no quote goes on over a line that may be lazy, as before (%j)",
    (input) => {
      const close = input.lastIndexOf(")");
      expect(get_tokens(input).find((t) => t.start === close)?.type).toBe("url_link");
    },
  );

  it.each([
    ['> [a](/u "t\n*\nx") after'],
    ['> [a](/u "t\nu\n+\nx") after'],
    ['- [a](/u "t\n1.\nx") after'],
    ['- [a](/u "t\n1)\nx") after'],
    ['1. [a](/u "t\n *\nx") after'],
    ['> a\nb [a](/u "t\n2.\nx") after'],
    ['> [a](/u "t\n> u\n+\nx") after'],
    ['- [a](/u "t\r\n*\r\nx") after'],
    ['> [a](/u "t\n* \nx") after'],
    ['> [a](/u "t\n10.\nx") after'],
    ['-\tx [a](/u "t\n*\nx") after'],
  ])(
    "in a block quote or list item, a lone `*`, `+` or ordered marker line does not end a title, as before (%j)",
    (input) => {
      const close = input.lastIndexOf(")");
      const list = get_tokens(input);
      expect(list.filter((t) => t.type === "url_title").at(-1)?.end).toBe(close);
      expect(list.find((t) => t.start === close)?.type).toBe("url_link");
    },
  );

  it.each([
    ['> [a](/u "t\n1234567890. x\nz") *b*'],
    ['- [a](/u "t\n1234567890) x\nz") *b*'],
    ['1234567890. [a](/u "t\n*\nz") *b*'],
    ['12345678901. [a](/u "t\n+\nz") *b*'],
    ['x\n2. [a](/u "t\n*\nz") *b*'],
    ['x\n2) [a](/u "t\n+\nz") *b*'],
    ['x\n7. [a](/u "t\n1.\nz") *b*'],
    ['x\n10. y\n[a](/u "t\n*\nz") *b*'],
    ['[^1]: see [a](/u "t\n===\nz") *b*'],
    ['[^1]: see [a](/u "t\n--\nz") *b*'],
    ['[^note]: [a](/u "t\n> q\nz") *b*'],
  ])(
    "a title goes on over a line after a ten digit marker, an ordered item from 2 after text, or a footnote definition (%j)",
    (input) => {
      const close = input.lastIndexOf(")");
      const list = get_tokens(input);
      expect(list.filter((t) => t.type === "url_title").at(-1)?.end).toBe(close);
      expect(list.find((t) => t.start === close)?.type).toBe("url_link");
      expect(from(input, close + 2)).toEqual(from("*b*", 0));
    },
  );

  it.each([['- [a](/u " \n 0 ") after'], ['> [a](/u "t\n12x\nu") after']])(
    "in a block quote or list item, a title over a line that starts with digits and no marker is one url_title (%j)",
    (input) => {
      expect(titles(input)).toEqual([input.slice(input.indexOf('"'), input.lastIndexOf('"') + 1)]);
    },
  );

  it.each([
    ['- \n[a](/u "t\n*\nx")'],
    ['>\n[a](/u "t\n*\nx")'],
    ['> \n[a](/u "t\n+\nx")'],
    ['- a\n   \n[a](/u "t\n*\nx")'],
    ['> a\\\n\n[a](/u "t\n*\nx")'],
    ['- [a](/u "t\n  *\nx")'],
    ['> [a](/u "t\n> *\nx")'],
    ['1.\n[a](/u "t\n*\nx")'],
    ['1. \n[a](/u "t\n*\nx")'],
    ['-  \n[a](/u "t\n1.\nx")'],
  ])(
    "a lone `*`, `+` or ordered marker line does not end a title in a paragraph that may be at the top level or holds the line (%j)",
    (input) => {
      const close = input.lastIndexOf(")");
      expect(get_tokens(input).find((t) => t.start === close)?.type).toBe("url_link");
    },
  );

  it.each([["#"], ["###"], ["#\n"]])(
    "a title ends before a `#` line at the end of input (%j)",
    (line) => {
      const input = `[a](/u "t\n${line}`;
      expect(titles(input)).toEqual(['"t']);
      expect(get_tokens(input).find((t) => t.start === input.indexOf("#"))?.type).toBe(
        "heading_marker",
      );
    },
  );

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
      expect(get_tokens(input).find((t) => t.start === input.lastIndexOf("b"))?.type).toMatch(
        /italic/,
      );
    },
  );

  it.each([
    ['[a](<u "x"> "t") after', '"t"', '<u "x">'],
    ['[a](<u)> "t") after', '"t"', "<u)>"],
    ["[a](<u (x)> (t)) after", "(t)", "<u (x)>"],
    ["[a](<u 'x'>) after", "", "<u 'x'>"],
    ['[a](<u \\> "x> "t") after', '"t"', '<u \\> "x>'],
    ['> [a](<u "x"> "t") after', '"t"', '<u "x">'],
  ])(
    "an angle bracket destination may hold spaces, quotes and parens (%j)",
    (input, title, url) => {
      expect(titles(input).join("")).toBe(title);
      const close = input.lastIndexOf(")");
      expect(get_tokens(input).find((t) => t.start === close)?.type).toBe("url_link");
      expect(
        get_tokens(input)
          .filter((t) => t.type === "url")
          .map((t) => t.match)
          .join("")
          .trim(),
      ).toBe(url);
    },
  );

  it.each([
    ['[a](<u "x" *e*', "*e*"],
    ["[a](<u) *e*", "*e*"],
    ["[a](<b)c> *e*", "*e*"],
    ["[a](<b)c>\n*e*", "*e*"],
    ['[a](<u <v> "t") *e*', "*e*"],
  ])("an angle bracket that does not close on its line reads as before (%j)", (input, rest) => {
    expect(from(input, input.length - rest.length)).toEqual(from(rest, 0));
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
  ])(
    "a `<` or `(` in a destination at the end of input reads as at the end of its line (%j)",
    (input) => {
      expect(from(input, 0)).toEqual(from(`${input}\n`, 0));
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
});

describe("emphasis of the same kind nests in emphasis (#220)", () => {
  // "e" marks a char with an emphasis class, "." one without
  const emphasis = (input: string) => {
    const marks = [...input].map(() => ".");
    for (const t of get_tokens(input)) {
      if (/\b(italic|bold|strike)\b/.test(t.type)) marks.fill("e", t.start, t.end);
    }
    return marks.join("");
  };

  it.each([
    ["_a *b* c_", "eeeeeeeee"],
    ["*a _b_ c*", "eeeeeeeee"],
    ["**a __b__ c**", "eeeeeeeeeeeee"],
    ["__a **b** c__", "eeeeeeeeeeeee"],
    ["# _a *b* c_", "..eeeeeeeee"],
    ["> *a _b_ c*", "..eeeeeeeee"],
  ])("emphasis keeps its style past a closed inner one (%j)", (input, marks) => {
    expect(emphasis(input)).toBe(marks);
  });

  it("an inner one keeps the italic class", () => {
    const tokens = get_tokens("_a *b* c_");
    for (const t of tokens) expect(t.type).toMatch(/\bitalic\b/);
  });

  it.each([
    ["_[*em*](/u)_ x", "eeeeeeeeeeee.."],
    ["[_a *b* c_](/u)", ".eeeeeeeee....."],
    ["_[*b*](/u) c_", "eeeeeeeeeeeee"],
    ["*[_b_](/u) c*", "eeeeeeeeeeeee"],
    ["**[__b__](/u) c**", "eeeeeeeeeeeeeeeee"],
  ])("emphasis in or around a link keeps its style (%j)", (input, marks) => {
    expect(emphasis(input)).toBe(marks);
  });

  it.each([
    ['_see [d](/u "t\nz") *it*_', "eeeeeeeeeeeeeeeeeeeeeeee"],
    ['*a [d](/u "t\nz") _c_*', "eeeeeeeeeeeeeeeeeeeee"],
    ['**a [d](/u "t\nz") x __c__ y**', "eeeeeeeeeeeeeeeeeeeeeeeeeeeee"],
    ['*a [b](/u "t\nz") [*c*](/v) d*', "eeeeeeeeeeeeeeeeeeeeeeeeeeeee"],
    ['_[d](/u "t\nz") *b* c_', "eeeeeeeeeeeeeeeeeeeee"],
    ["*[d](/u 't\nz') _b_ c*", "eeeeeeeeeeeeeeeeeeeee"],
    ['__[d](/u "t\nz") **b** c__', "eeeeeeeeeeeeeeeeeeeeeeeee"],
    ['**[d](/u "t\r\nz") __b__ c**', "eeeeeeeeeeeeeeeeeeeeeeeeee"],
  ])("emphasis after a title over two lines keeps its style (%j)", (input, marks) => {
    expect(emphasis(input)).toBe(marks);
  });

  it.each([["_a **** b_", "eeeeeeeeee"]])(
    "a run that holds its own close keeps the style around it (%j)",
    (input, marks) => {
      expect(emphasis(input)).toBe(marks);
    },
  );

  it.each([
    ['**see [d](/u "t\nz") and *it***', "eeeeeeeeeeeeeeeeeeeeeeeeeeeeee"],
    ['*[](u "\n")*q**', "eeeeeeeeeee.ee"],
    ["_[](u '\n')<v>_", "eeeeeeeeeeeeee"],
    ["_~~_ _", "eeeee."],
    ["*_*本**", "eeeeee"],
  ])("other runs read as before (%j)", (input, marks) => {
    expect(emphasis(input)).toBe(marks);
  });

  it.each([
    ["__**a__a__**", "eeeeeeeeee.."],
    ["**a\n__****", "eee.eeee.."],
  ])("runs the grammar pairs where commonmark does not read as before (%j)", (input, marks) => {
    expect(emphasis(input)).toBe(marks);
  });

  it.each([
    ["*[](u '\n')[*]()*", "eeeeeeeeeeeeeee."],
    ["__[](> '\n')****__", "eeeeeeeeeeeee...."],
    ['*[*a*](a"b(<b>\\\\() x)* c', "eeee..............eee..."],
    ["_[_a_](u (v) x)_ c", "eeee.........ee..."],
    ['*[*a*](  " <b>")* c', "eeee..............."],
  ])("runs that do not surely pair close down the open style as before (%j)", (input, marks) => {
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

// a lone cr is no line break for the grammar, but micromark ends a paragraph
// at one before a blank line or a block start, and a heading at every one
describe("same-kind emphasis over a lone cr that ends the paragraph does not nest", () => {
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
    ["_a *b\r\rc* d_ e", "eeeeeeee.ee..."],
    ["_a *b\r# c* d_ e", "eeeeeeeee.ee..."],
    ["# _a *b\rc* d_ e", "..eeeeeee.ee..."],
    ["**a __b\r\rc__ d**", "eeeeeeeeee..ee.."],
  ])("%j", (input, marks) => {
    expect(emphasis(input)).toBe(marks);
  });
});

describe("link reference definitions get url and title tokens (#242)", () => {
  const typed = (input: string, type: string) =>
    get_tokens(input)
      .filter((t) => t.type === type)
      .map((t) => t.match)
      .join("");

  it.each([["\n"], ["\r\n"]])("the issue's definition, line end %j", (eol) => {
    const input = `[a]: https://example.com "title"${eol}`;
    expect(get_tokens(input).map((t) => [t.type, t.match])).toEqual([
      ["link_text", "["],
      ["link_text", "a"],
      ["link_text", "]"],
      ["punctuation", ":"],
      ["url", "https://example.com"],
      ["url_title", '"title"'],
    ]);
  });

  it.each([["\n"], ["\r\n"]])("a title may run over a line break (%j)", (eol) => {
    const input = `[a]: /u "t${eol}u"${eol}after`;
    expect(typed(input, "url")).toBe("/u");
    expect(typed(input, "url_title")).toBe(`"t${eol}u"`);
  });

  it("a destination in angle brackets may hold spaces", () => {
    const input = "[a]: <x y> 't'\n";
    expect(typed(input, "url")).toBe("<x y>");
    expect(typed(input, "url_title")).toBe("'t'");
  });

  it("a label may hold an escaped bracket", () => {
    const input = '[a\\]b]: /u "t"\n';
    expect(typed(input, "url")).toBe("/u");
    expect(typed(input, "url_title")).toBe('"t"');
  });

  it.each([
    ['> [a]: /u "t"\n'],
    ['- [a]: /u "t"\n'],
    ['   [a]: /u "t"\n'],
    ['[a]:\n/u "t"\n'],
    ['[a]: /u\n"t"\n'],
    ["[a]: /u(b) (t)\n"],
    ['[x]: /v\n[a]: /u "t"\n'],
    ['p\n\n[a]: /u "t"\n'],
    ['# h\n[a]: /u "t"\n'],
  ])("a definition at the start of a block or after one (%j)", (input) => {
    expect(typed(input, "url")).toContain("/u");
    expect(typed(input, "url_title")).toMatch(/^["(]t[")]$/);
  });

  it.each([
    ['p\n[a]: /u "t"\n'],
    ['> p\n> [a]: /u "t"\n'],
    ['- p\n  [a]: /u "t"\n'],
    ['[a]: /u "t" x\n'],
    ['[a]: /u "t\n\nx"\n'],
    ["[a]: this is text\n"],
    ["[a]: /u(b\n"],
    ["[]: /u\n"],
    ["[^a]: /u\n"],
    ["[a]: <u>x\n"],
    ['[a]: /u "t"x\n'],
  ])("a line that is no definition reads as a paragraph (%j)", (input) => {
    expect(typed(input, "url")).toBe("");
    expect(typed(input, "url_title")).toBe("");
  });

  it.each([
    ["* [a]:\n* \n"],
    ["> [a]:\n> > q\n"],
    ['[a]: /u "t\n> u"\n'],
    ['[a]: /u "t\n# u"\n'],
    ['[a]: /u "t\n- u"\n'],
    ["[a]:\n[^f]: x\n"],
    ["    code\n[a]: /u\n"],
  ])("a definition over a line that may start a block reads as before (%j)", (input) => {
    expect(typed(input, "url")).toBe("");
    expect(typed(input, "url_title")).toBe("");
  });

  it("a title on the next line after a `>` is read as a new block", () => {
    const input = '[a]: /u\n> "t"\n';
    expect(typed(input, "url")).toBe("/u");
    expect(typed(input, "url_title")).toBe("");
  });

  it("a title on the next line that does not close leaves the definition without one", () => {
    const input = '[a]: /u\n"t\nx\n\nnext';
    expect(typed(input, "url")).toBe("/u");
    expect(typed(input, "url_title")).toBe("");
  });
});

// every character the tokenizer looks at, look-ahead included
const reads = (input: string) => {
  let count = 0;
  const counter = new Proxy(
    {},
    { get: (_, key) => (key === "before_char" ? () => count++ : () => undefined) },
  ) as TokenizerIntrospector;
  tokenize(input, grammar, counter);
  return count;
};

// each doubling of the input about doubles the characters read, a rescan per
// definition would quadruple them
describe("link reference definitions read in linear time", () => {
  test.each([
    ["one long line of labels", "[a]: "],
    ["one long line of unclosed labels", "[a "],
    ["unclosed titles", '[a]: /u "t\n'],
    ["unclosed titles in list items", '- [a]: /u "t\n'],
    ["unclosed titles of every kind in list items", "- [a]: /u \"t\n- [a]: /u 't\n- [a]: /u (t\n"],
    ["unclosed titles on the next line", '[a]: /u\n"t\n'],
    ["unclosed titles before blank lines", '[a]: /u "t\n\n'],
  ])("%s", (_, unit) => {
    const counts = [1, 2, 4, 8].map((times) => reads(unit.repeat(times * 100)));
    for (let i = 1; i < counts.length; i++) {
      expect(counts[i] / counts[i - 1]).toBeLessThan(2.2);
    }
  });
});

// commonmark ends a line at an lf, a crlf or a lone cr
describe("a lone cr is a line break, as an lf is (#201)", () => {
  // the tokens, with each lone cr in their text read as an lf
  const read = (input: string) =>
    get_tokens(input).map((t) => [t.type, t.match.replace(/\r(?!\n)/g, "\n")]);
  const with_cr = (input: string) => input.replace(/\r?\n/g, "\r");

  it.each([
    ["para\nnext *em*"],
    ["para\n# heading *em*"],
    ["para\n- item\n- [x] task"],
    ["para\n> quote *em*"],
    ["para\n\n```js\ncode *x*\n```\nafter *em*"],
    ["~~~\nraw *x*\n~~~\n"],
    ["    code *x*\npara *em*"],
    ["*a\nb* c"],
    ["a \\\nb *c*"],
    ["`a\nb`"],
    ["<a\nb>"],
    ["***\n# h"],
    ['# h\n[a](/u "t\nz")'],
    ['[a](/u "t\nz") *b*'],
    ['[a](/u "t\n\nz") *b*'],
    ['[a](/u\n"t") *b*'],
    ['[a]: /u "t"\n'],
    ['[a]: /u\n"t"\n'],
    ['[a]:\n/u "t\nz"\n'],
  ])("%j", (input) => {
    expect(read(with_cr(input))).toEqual(read(input));
  });

  it("mixed line ends read as lf line ends", () => {
    const input = "a *b\r\nc* d\r# h\n- [x] e\r\r```\rf\r```\r";
    expect(read(input)).toEqual(read(input.replace(/\r\n?/g, "\n")));
  });

  // front matter is read only with lf line ends, a known limit of the grammar
  for (const file of md_files.filter((name) => name !== "front_matter.md")) {
    it(`reads ${file} with lone cr line ends as with lf`, () => {
      const input = fs.readFileSync(path.join(md_path, file), "utf-8");
      expect(read(with_cr(input))).toEqual(read(input.replace(/\r\n/g, "\n")));
    });
  }
});

describe("lone cr line ends read in linear time", () => {
  test.each([
    ["paragraph lines", "a *b `c [d\r"],
    ["unclosed titles", '[a](/u "t\r'],
    ["unclosed definition titles", '[a]: /u "t\r'],
    ["unclosed definition titles in list items", '- [a]: /u "t\r'],
    ["unclosed titles before blank lines", '[a]: /u "t\r\r'],
    ["headings", "# h [a](/u 't\r"],
  ])("%s", (_, unit) => {
    const counts = [1, 2, 4, 8].map((times) => reads(unit.repeat(times * 100)));
    for (let i = 1; i < counts.length; i++) {
      expect(counts[i] / counts[i - 1]).toBeLessThan(2.2);
    }
  });
});

describe("a heading ends at its line end", () => {
  it.each([["\n"], ["\r\n"], ["\r"]])(
    "a backslash before the line end is heading text (%j)",
    (eol) => {
      const input = `### foo\\${eol}bar`;
      expect(
        get_tokens(input)
          .slice(0, 2)
          .map((t) => [t.type, t.match]),
      ).toEqual([
        ["heading_marker", "###"],
        ["heading", " foo\\"],
      ]);
    },
  );
});
