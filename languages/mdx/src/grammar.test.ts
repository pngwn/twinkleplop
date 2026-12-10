import fs from "node:fs";
import path from "node:path";
import { tokenize as core_tokenize } from "@twinkleplop/core";
import { verify } from "@twinkleplop/core/compile";
import { describe, expect, it, test } from "vitest";
import { EXPRESSION_DEPTH } from "./grammar.js";
import { grammar, raw_grammar, tokenize } from "./index.js";

const read = tokenize();

// [type, text] of each grammar token, no embedding
const raw = (src: string) => {
  const { tokens, token_types } = core_tokenize(src, grammar);
  const out: [string, string][] = [];
  for (let i = 0; i < tokens.length; i += 3) {
    out.push([token_types[tokens[i]], src.slice(tokens[i + 1], tokens[i + 2])]);
  }
  return out;
};

// [type, text] of each token after the reclassifiers
const full = (src: string) => {
  const { tokens, token_types } = read(src);
  const out: [string, string][] = [];
  for (let i = 0; i < tokens.length; i += 3) {
    out.push([token_types[tokens[i]], src.slice(tokens[i + 1], tokens[i + 2])]);
  }
  return out;
};

const of_type = (tokens: [string, string][], type: string) =>
  tokens.filter(([t]) => t === type).map(([, text]) => text);

const TAG = ["punctuation", "tag_name", "attr_name", "operator", "string", "expression"];
const TAG_AND_VALUES = [...TAG, "raw_mdx_expression"];
// the text of each tag token, joined per tag
const tags = (src: string) =>
  raw(src)
    .filter(([type]) => TAG_AND_VALUES.includes(type))
    .map(([, text]) => text)
    .join("")
    .split(/(?<=>)/);

describe("mdx grammar", () => {
  test("verify", () => {
    expect(verify(raw_grammar)).toEqual([]);
  });

  it("keeps its states under the 256 a probe key can name", () => {
    expect(Object.keys(raw_grammar.states).length).toBeLessThan(256);
  });
});

const test_dir = path.join(import.meta.dirname, "..", "test");
const fixtures = fs
  .readdirSync(test_dir)
  .filter((file) => file.endsWith(".mdx"))
  .sort();

describe("snapshots", () => {
  for (const file of fixtures) {
    const name = file.replace(".mdx", "");
    it(`tokenizes ${name}`, async () => {
      const input = fs.readFileSync(path.join(test_dir, file), "utf-8");
      const result = read(input);
      const tokens = [];
      for (let i = 0; i < result.tokens.length; i += 3) {
        const start = result.tokens[i + 1];
        const end = result.tokens[i + 2];
        const type = result.token_types[result.tokens[i]];
        tokens.push({ type, start, end, match: input.slice(start, end) });
      }
      const payload = `export const test = ${JSON.stringify(tokens, null, "\t")};\n`;
      await expect(payload).toMatchFileSnapshot(path.join(test_dir, `${name}.output.js`));
    });
  }
});

describe("esm", () => {
  it("reads import and export at column 1 up to a blank line, as tsx", () => {
    const src = 'import a from "b";\nexport const c = <D />;\n\ntext';
    expect(of_type(raw(src), "raw_script")).toEqual([
      'import a from "b";\nexport const c = <D />;',
    ]);
    const tokens = full(src);
    expect(of_type(tokens, "keyword")).toEqual(["import", "from", "export", "const"]);
    expect(of_type(tokens, "string")).toEqual(['"b"']);
  });

  it("goes on over a blank line while a brace is open and the next line is indented", () => {
    const src = "export function A() {\n  const b = 1;\n\n  return b;\n}\n\n# Next";
    expect(of_type(raw(src), "raw_script")).toEqual([
      "export function A() {\n  const b = 1;\n\n  return b;\n}",
    ]);
    expect(of_type(raw(src), "heading_marker")).toEqual(["#"]);
  });

  it("starts after a heading, a fence or a blank line, not inside a paragraph", () => {
    expect(of_type(raw("# a\nimport b"), "raw_script")).toEqual(["\nimport b"]);
    expect(of_type(raw("```\nx\n```\nexport c"), "raw_script")).toEqual(["\nexport c"]);
    expect(of_type(raw("a\n\nimport b"), "raw_script")).toEqual(["import b"]);
    expect(of_type(raw("a\nimport b"), "raw_script")).toEqual([]);
  });

  it("needs a space after the keyword and no indentation", () => {
    for (const src of ["importer", "import\tx", " import x", "exports.a = 1", "> import x"]) {
      expect([src, of_type(raw(src), "raw_script")]).toEqual([src, []]);
    }
  });
});

describe("tags", () => {
  it("reads names, members, namespaces, attributes and fragments", () => {
    expect(tags("<a.b.c d e:f=\"g\" h='i' j={k} {...l} />")).toEqual([
      "<a.b.cde:f=\"g\"h='i'j={k}{...l}/>",
    ]);
    expect(of_type(raw("<a.b:c>"), "tag_name")).toEqual(["a", "b", "c"]);
    expect(tags("<>x</>")).toEqual(["<>", "</>"]);
    expect(tags("< a >")).toEqual([""]);
  });

  it("reads a tag over line ends, with the children as markdown", () => {
    const src = '<Card\n  title="t"\n  open\n>\n  **bold** {x}\n</Card>';
    expect(of_type(raw(src), "attr_name")).toEqual(["title", "open"]);
    expect(of_type(raw(src), "bold")).toEqual(["bold"]);
    expect(of_type(raw(src), "raw_mdx_expression")).toEqual(["x"]);
    expect(of_type(raw(src), "tag_name")).toEqual(["Card", "Card"]);
  });

  it("highlights attribute expressions and spreads as tsx", () => {
    const tokens = full('<A b={[1, "c"]} {...d} />');
    expect(of_type(tokens, "number")).toEqual(["1"]);
    expect(of_type(tokens, "string")).toEqual(['"c"']);
    expect(of_type(tokens, "operator")).toContain("...");
  });

  it("reads `<` before a space, a digit or `!` as text", () => {
    for (const src of ["a < b", "1 <2", "a <= b", "<!-- c -->", "x <\ny"]) {
      expect([src, tags(src)]).toEqual([src, [""]]);
    }
  });

  it("ends a tag where MDX stops reading it", () => {
    expect(tags("<https://example.com>")).toEqual(["<https:"]);
    expect(tags("<a b=c>")).toEqual(["<ab="]);
    expect(tags("<a/b>")).toEqual(["<a/"]);
    expect(tags("<a/ >")).toEqual(["<a/>"]);
  });

  it("goes on over a blank line only before a space, `/` or `>`", () => {
    expect(tags('<A\n  b="c"\n\n/>')).toEqual(['<Ab="c"/>']);
    expect(tags("<A\n\n  b>")).toEqual(["<Ab>"]);
    expect(tags("<A b\n\nc d>")).toEqual(["<Ab"]);
  });

  it("is a tag in headings, emphasis and links", () => {
    for (const src of ["# a <B />", "*a <B />*", "**a <B />**", "~~a <B />~~", "[a <B />](c)"]) {
      expect([src, of_type(raw(src), "tag_name")]).toEqual([src, ["B"]]);
    }
  });

  it("keeps the style of a `<` that is text", () => {
    expect(of_type(raw("**a < b**"), "bold")).toEqual(["a < b"]);
  });
});

describe("expressions", () => {
  it("end at the brace that closes them, outside strings, templates and comments", () => {
    const cases: [string, string][] = [
      ["{a}", "a"],
      ['{"}"}', '"}"'],
      ["{'}'}", "'}'"],
      ["{`}${ {} }`}", "`}${ {} }`"],
      ["{/* } */}", "/* } */"],
      ["{a // }\n}", "a // }\n"],
      ["{{ a: { b: 1 } }}", "{ a: { b: 1 } }"],
      ['{"\\"}"}', '"\\"}"'],
    ];
    for (const [src, body] of cases) {
      const got = of_type(raw(src + " text"), "raw_mdx_expression").join("");
      expect([src, got]).toEqual([src, body]);
    }
  });

  it("highlight their body as a tsx expression", () => {
    const tokens = full("{props.items.map((x) => <Item key={x} />)}");
    expect(of_type(tokens, "tag_name")).toEqual(["Item"]);
    expect(of_type(full("{{ a: 1 }}"), "property")).toEqual(["a"]);
  });

  it("are text after a backslash", () => {
    expect(of_type(raw("\\{a}"), "raw_mdx_expression")).toEqual([]);
    expect(of_type(raw("\\{a}"), "escape")).toEqual(["\\{"]);
  });

  it("go on over a blank line before an indented line or a closing bracket", () => {
    expect(of_type(raw("{\n\n  a\n\n}"), "raw_mdx_expression")).toEqual(["\n\n  a\n\n"]);
    expect(of_type(raw("{[\n\n]}"), "raw_mdx_expression")).toEqual(["[\n\n]"]);
    expect(of_type(raw("{\n\n<A />\n}"), "raw_mdx_expression")).toEqual(["\n\n<A />\n"]);
  });

  it("end an open one before a blank line and a line with text", () => {
    const src = "a {b\n\n# Heading";
    expect(of_type(raw(src), "raw_mdx_expression")).toEqual(["b"]);
    expect(of_type(raw(src), "heading")).toEqual([" Heading"]);
  });

  it(`count braces ${EXPRESSION_DEPTH} deep`, () => {
    const deep = "{".repeat(EXPRESSION_DEPTH) + "}".repeat(EXPRESSION_DEPTH);
    expect(of_type(raw(deep + " a"), "expression")).toEqual(["{", "}"]);
  });
});

describe("markdown", () => {
  it("reads four spaces as indentation, not code", () => {
    expect(of_type(raw("    <A />"), "tag_name")).toEqual(["A"]);
    expect(of_type(raw("    code"), "code_block")).toEqual([]);
  });

  it("closes a fence after indentation and embeds it by language", () => {
    const src = "- a\n  ```ts\n  const b: C = 1;\n  ```\n\n<D />";
    expect(of_type(raw(src), "code_fence")).toEqual(["```", "```"]);
    expect(of_type(raw(src), "tag_name")).toEqual(["D"]);
    expect(of_type(full(src), "keyword")).toEqual(["const"]);
  });

  it("highlights an mdx fence as mdx", () => {
    expect(of_type(full("```mdx\n<A b={1} />\n```"), "tag_name")).toEqual(["A"]);
  });

  it("reads a backtick fence with a backtick in its info as a paragraph", () => {
    expect(of_type(raw("```a`b\n<C />"), "code_fence")).toEqual([]);
    expect(of_type(raw("```a`b\n<C />"), "tag_name")).toEqual(["C"]);
  });

  it("keeps tags and braces in code spans as code", () => {
    const src = "`<A>` `` `{b}` `` ```<c>```";
    expect(of_type(raw(src), "tag_name")).toEqual([]);
    expect(of_type(raw(src), "code")).toEqual(["<A>", " `{b}` ", "<c>"]);
  });

  it("reads a backtick run with no closing run as text", () => {
    expect(of_type(raw("a ` <B />\n\n`c`"), "tag_name")).toEqual(["B"]);
  });

  it("reads front matter only when it is closed", () => {
    expect(of_type(raw("---\na: 1\n---\n# b"), "raw_front_matter")).toEqual(["\na: 1"]);
    expect(of_type(raw("---\na: 1\n\n<B />"), "raw_front_matter")).toEqual([]);
    expect(of_type(raw("---\na: 1\n\n<B />"), "tag_name")).toEqual(["B"]);
  });

  it("highlights front matter with the language passed in", () => {
    const yaml = (src: string) => ({
      tokens: new Uint32Array([0, 0, src.length]),
      token_types: ["yaml_test"],
    });
    const result = tokenize({ front_matter: yaml })("---\na: 1\n---\n");
    expect(result.token_types[result.tokens[3]]).toBe("yaml_test");
  });

  it("reads a quote in a link destination as part of it", () => {
    expect(of_type(raw("[a](b'c) <D />"), "tag_name")).toEqual(["D"]);
    expect(of_type(raw('[a](b "c")'), "url_title")).toEqual([' "c"']);
  });
});

describe("stack balance", () => {
  it("reads the tail after 300 of every construct as alone", () => {
    const units = [
      "<A b={c} {...d} />",
      "{a}",
      "{`${a}`}",
      "{",
      "<A ",
      "`a`",
      "**a {b} <C />**\n",
      "import a from 'b'\n\n",
      "```js\na\n```\n",
    ];
    const tail = '\n\n# Tail\n\nText <A b="c">{d}</A>\n';
    const alone = raw(tail);
    for (const unit of units) {
      const head = unit.repeat(300);
      const tokens = core_tokenize(head + tail, grammar);
      const got: [string, string][] = [];
      for (let i = 0; i < tokens.tokens.length; i += 3) {
        if (tokens.tokens[i + 1] < head.length) continue;
        got.push([
          tokens.token_types[tokens.tokens[i]],
          (head + tail).slice(tokens.tokens[i + 1], tokens.tokens[i + 2]),
        ]);
      }
      expect([unit, got]).toEqual([unit, alone]);
    }
  });
});
