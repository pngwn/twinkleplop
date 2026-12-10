import fs from "node:fs";
import path from "node:path";
import { tokenize as core_tokenize } from "@twinkleplop/core";
import { verify } from "@twinkleplop/core/compile";
import { describe, expect, it, test } from "vitest";
import { grammar, language, raw_grammar, tokenize } from "./index.js";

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

describe("astro grammar", () => {
  test("verify", () => {
    expect(verify(raw_grammar)).toEqual([]);
  });

  it("keeps its states under the 256 a probe key can name", () => {
    expect(Object.keys(raw_grammar.states).length).toBeLessThan(256);
  });
});

describe("frontmatter", () => {
  it("reads the code between the fences as TypeScript", () => {
    const tokens = full('---\nconst a: string = "b";\n---\n<p>{a}</p>');
    expect(of_type(tokens, "front_matter_marker")).toEqual(["---", "---"]);
    expect(of_type(tokens, "keyword")).toEqual(["const"]);
    expect(of_type(tokens, "type")).toEqual(["string"]);
    expect(of_type(tokens, "tag_name")).toEqual(["p", "p"]);
  });

  it("does not end at a `---` in a string, comment or regex", () => {
    const src = '---\nconst a = "---";\n// ---\n/* --- */\nconst b = /---/;\n---\n<p/>';
    expect(of_type(raw(src), "front_matter_marker")).toEqual(["---", "---"]);
  });

  it("runs to the end of the input with no closing fence", () => {
    const tokens = raw("---\nconst a = 1;\n<p>b</p>");
    expect(of_type(tokens, "front_matter_marker")).toEqual(["---"]);
    expect(of_type(tokens, "tag_name")).toEqual([]);
  });

  it("opens after text, as the compiler opens it", () => {
    expect(of_type(raw("hello\n---\nconst a = 1;\n---\n<p/>"), "front_matter_marker")).toEqual([
      "---",
      "---",
    ]);
  });

  it("does not open a second fence after the first tag", () => {
    expect(of_type(raw("<p/>\n---\na\n---\n"), "front_matter_marker")).toEqual([]);
  });

  it("reads text before the first tag as text, with strings and comments shown as text", () => {
    const tokens = full("it's /* not */ code\n<p/>");
    expect(tokens).toEqual([
      ["punctuation", "<"],
      ["tag_name", "p"],
      ["punctuation", "/>"],
    ]);
  });
});

describe("tags", () => {
  it("reads components and dotted names", () => {
    const tokens = raw("<Card.Header /><x-widget></x-widget><Foo>");
    expect(of_type(tokens, "tag_name")).toEqual(["Card", "Header", "x-widget", "x-widget", "Foo"]);
    expect(tokens.slice(0, 4)).toEqual([
      ["punctuation", "<"],
      ["tag_name", "Card"],
      ["punctuation", "."],
      ["tag_name", "Header"],
    ]);
  });

  it("reads directives as name, `:`, name", () => {
    for (const directive of ["client:load", "client:visible", "set:html", "class:list"]) {
      const [left, right] = directive.split(":");
      expect(raw(`<a ${directive}={b}>`).slice(2, 5)).toEqual([
        ["attr_name", left],
        ["punctuation", ":"],
        ["attr_name", right],
      ]);
    }
  });

  it("reads shorthands, spreads, template literals and every kind of value", () => {
    const tokens = raw("<a {b} {...c} d=`e${f}` g=\"h\" i='j' k=l m={n}>");
    expect(of_type(tokens, "raw_astro_expression")).toEqual(["b", "...c", "n"]);
    expect(of_type(tokens, "string")).toEqual(["`e${f}`", '"h"', "'j'", "l"]);
    expect(of_type(tokens, "attr_name")).toEqual(["d", "g", "i", "k", "m"]);
  });

  it("does not end an attribute expression at a `}` in a string or template", () => {
    const tokens = raw('<a b={"}" + `${ {c: 1}.c }`}>d</a>');
    expect(of_type(tokens, "raw_astro_expression").join("")).toBe('"}" + `${ {c: 1}.c }`');
    expect(of_type(tokens, "tag_name")).toEqual(["a", "a"]);
  });

  it("reads fragments, comments and doctypes", () => {
    const tokens = raw("<!doctype html><><!-- a --></>");
    expect(tokens).toEqual([
      ["doctype", "<!doctype html>"],
      ["punctuation", "<>"],
      ["comment", "<!-- a "],
      ["comment", "-->"],
      ["punctuation", "</>"],
    ]);
  });

  it("reads a tag with no `>` after it as text", () => {
    expect(raw("<p>a</p><Image src")).toEqual([
      ["punctuation", "<"],
      ["tag_name", "p"],
      ["punctuation", ">"],
      ["punctuation", "</"],
      ["tag_name", "p"],
      ["punctuation", ">"],
    ]);
  });

  it("ends a quoted value with no closing quote at the first space, as the compiler does", () => {
    const tokens = raw('<p>a</p><a b="c d>e</a>');
    expect(of_type(tokens, "string")).toEqual(['"c']);
    expect(of_type(tokens, "tag_name")).toEqual(["p", "p", "a"]);
  });

  it("reads a `<` that starts no tag as text", () => {
    expect(of_type(raw("<p>a < b <= c</p>"), "tag_name")).toEqual(["p", "p"]);
  });
});

describe("expressions", () => {
  it("reads markup inside an expression", () => {
    const tokens = full("<ul>{items.map((i) => <li class={i.c}>{i.name}</li>)}</ul>");
    expect(of_type(tokens, "tag_name")).toEqual(["ul", "li", "li", "ul"]);
    expect(of_type(tokens, "function")).toEqual(["map"]);
    expect(of_type(tokens, "parameter")).toEqual(["i"]);
    expect(of_type(tokens, "expression")).toEqual(["{", "{", "}", "{", "}", "}"]);
  });

  it("reads conditionals and fragments in an expression", () => {
    const tokens = raw("<p/>{a ? <b>c</b> : <><i/></>}");
    expect(of_type(tokens, "tag_name")).toEqual(["p", "b", "b", "i"]);
    expect(of_type(tokens, "raw_astro_expression")).toEqual(["a ? ", " : "]);
  });

  it("reads `<` before a space or digit as an operator", () => {
    const tokens = raw("<p/>{a < b && c <1 && <em>d</em>}");
    expect(of_type(tokens, "tag_name")).toEqual(["p", "em", "em"]);
    expect(of_type(tokens, "raw_astro_expression")).toEqual(["a < b && c <1 && "]);
  });

  it("does not end at a `}` in a string, template literal, comment or nested brace", () => {
    const tokens = raw("<p/>{a('}', `}`, /* } */ {b: 1})}<i/>");
    expect(of_type(tokens, "raw_astro_expression").join("")).toBe("a('}', `}`, /* } */ {b: 1})");
    expect(of_type(tokens, "tag_name")).toEqual(["p", "i"]);
  });

  it("reads a `{` after a comment in an expression as an expression of its own, as the compiler does", () => {
    const tokens = raw("<p>{a<!-- b -->{c}}</p>");
    expect(of_type(tokens, "expression")).toEqual(["{", "{", "}}"]);
  });

  it("reads an expression before any tag", () => {
    expect(of_type(raw("{a}<p/>"), "raw_astro_expression")).toEqual(["a"]);
  });

  it("reads expressions as TypeScript inside brackets, so a brace is an object", () => {
    const tokens = full("<p/>{{ a: 1 }}");
    expect(of_type(tokens, "property")).toEqual(["a"]);
  });
});

describe("blocks", () => {
  it("reads scripts as TypeScript, whatever their attributes", () => {
    for (const open of ["<script>", "<script is:inline>", '<script type="module">']) {
      const tokens = full(`${open}let a: number = 1;</script>`);
      expect([open, of_type(tokens, "type")]).toEqual([open, ["number"]]);
    }
  });

  it("reads a JSON script as JSON and another type as text", () => {
    expect(of_type(full('<script type="application/ld+json">{"a": 1}</script>'), "number")).toEqual(
      ["1"],
    );
    expect(of_type(full('<script type="text/x-template">let a = 1</script>'), "keyword")).toEqual(
      [],
    );
  });

  it("reads a script up to its own end tag", () => {
    const tokens = raw("<script>a('</div>')</SCRIPT >b");
    expect(of_type(tokens, "raw_script")).toEqual(["a('</div>')"]);
  });

  it("reads styles as CSS, scss and less too, and other langs as text", () => {
    for (const lang of ['""', "scss", '"less"', "css"]) {
      expect([lang, of_type(full(`<style lang=${lang}>a { b: c }</style>`), "property")]).toEqual([
        lang,
        ["b"],
      ]);
    }
    expect(of_type(full('<style lang="stylus">a { b: c }</style>'), "property")).toEqual([]);
    for (const lang of ["constructor", "__proto__", "toString"]) {
      expect([lang, of_type(full(`<style lang="${lang}">a { b: c }</style>`), "property")]).toEqual(
        [lang, []],
      );
    }
  });

  it("reads the body of an is:raw element as text", () => {
    const tokens = raw("<pre is:raw>{a} <b>c</pre><i/>");
    expect(of_type(tokens, "tag_name")).toEqual(["pre", "pre", "i"]);
    expect(of_type(tokens, "expression")).toEqual([]);
  });

  it("reads define:vars on a style and still reads the style", () => {
    const tokens = full("<style define:vars={{ a }}>b { c: var(--a) }</style>");
    expect(of_type(tokens, "property")).toEqual(["c"]);
    expect(of_type(tokens, "attr_name")).toEqual(["define", "vars"]);
  });

  it("reads expressions in a title and textarea, and no tags", () => {
    const tokens = raw("<title>a <b> {c}</title><textarea>{d}</textarea>");
    expect(of_type(tokens, "tag_name")).toEqual(["title", "title", "textarea", "textarea"]);
    expect(of_type(tokens, "raw_astro_expression")).toEqual(["c", "d"]);
  });
});

describe("unfinished input", () => {
  it("keeps an open expression or script to the end of the input", () => {
    expect(raw("<p>{a.map(() => <li>{b").slice(-2)).toEqual([
      ["expression", "{"],
      ["raw_astro_expression", "b"],
    ]);
    expect(raw("<script>a").at(-1)).toEqual(["raw_script", "a"]);
  });

  // kept out of the fixture folder: a file that ends inside `{` on purpose
  // nests one deeper with each copy, which the stack balance check reads as a leak
  it("keeps a nested expression open to the end of a file", () => {
    expect(raw("<ul>\n  {items.map((i) => <li class={i.c}>{i.name\n")).toEqual([
      ["punctuation", "<"],
      ["tag_name", "ul"],
      ["punctuation", ">"],
      ["expression", "{"],
      ["raw_astro_expression", "items.map((i) => "],
      ["punctuation", "<"],
      ["tag_name", "li"],
      ["attr_name", "class"],
      ["operator", "="],
      ["expression", "{"],
      ["raw_astro_expression", "i.c"],
      ["expression", "}"],
      ["punctuation", ">"],
      ["expression", "{"],
      ["raw_astro_expression", "i.name\n"],
    ]);
  });

  it("reads an open tag or comment with no `>` after it as text, as the compiler does", () => {
    for (const src of ['<a b="c', "<!-- a", "<Foo client:load"]) {
      expect([src, raw(src)]).toEqual([src, []]);
    }
  });
});

describe("stack balance", () => {
  it("reads the tail after 300 copies of every construct", () => {
    const unit =
      "<Card.A client:load {...p} {q} b={c.map((d) => <li class={d}>{d}</li>)} e=`f${g}`>" +
      "<!-- h --><>{i ? <j/> : <k>{l}</k>}</></Card.A>" +
      "<script>m</script><style>n</style><pre is:raw>o</pre><title>{p}</title>\n";
    const tail = "<script>after</script>";
    const tokens = raw(unit.repeat(300) + tail);
    expect(tokens.slice(-5)).toEqual([
      ["punctuation", ">"],
      ["raw_script", "after"],
      ["punctuation", "</"],
      ["tag_name", "script"],
      ["punctuation", ">"],
    ]);
  });
});

describe("rendering", () => {
  it("renders the text back escaped", () => {
    const html = language()("<a b={c < d && 'e'}>{f > g}</a>");
    expect(html).not.toMatch(/<a |<\/a>|&&|'e'/);
  });
});

// Fixture snapshots: each `test/<name>.astro` pairs with `test/<name>.output.js`
// (regenerate with `node generate-snapshots.js` after a build)
const test_dir = path.join(import.meta.dirname, "..", "test");
const fixtures = fs
  .readdirSync(test_dir)
  .filter((f) => f.endsWith(".astro"))
  .sort();
const outputs = import.meta.glob("../test/*.output.js", { eager: true }) as Record<
  string,
  { test: unknown[] }
>;

describe("fixtures", () => {
  for (const file of fixtures) {
    const base = file.replace(".astro", "");
    it(`matches the snapshot for ${base}`, () => {
      const expected = outputs[`../test/${base}.output.js`];
      expect(expected, `run node generate-snapshots.js for ${base}`).toBeDefined();
      const src = fs.readFileSync(path.join(test_dir, file), "utf-8");
      const { tokens, token_types } = core_tokenize(src, grammar);
      const got = [];
      for (let i = 0; i < tokens.length; i += 3) {
        got.push({
          type: token_types[tokens[i]],
          start: tokens[i + 1],
          end: tokens[i + 2],
          match: src.substring(tokens[i + 1], tokens[i + 2]),
        });
      }
      expect(got).toEqual(expected.test);
    });
  }
});
