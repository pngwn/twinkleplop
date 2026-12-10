import fs from "node:fs";
import path from "node:path";
import { tokenize as core_tokenize } from "@twinkleplop/core";
import { verify } from "@twinkleplop/core/compile";
import { describe, expect, it, test } from "vitest";
import { TEMPLATE_DEPTH } from "./grammar.js";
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

describe("vue grammar", () => {
  test("verify", () => {
    expect(verify(raw_grammar)).toEqual([]);
  });

  it("keeps its states under the 256 a probe key can name", () => {
    expect(Object.keys(raw_grammar.states).length).toBeLessThan(256);
  });
});

describe("blocks", () => {
  it("reads a template, a script and a style", () => {
    const tokens = raw("<template><p>a</p></template>\n<script>x</script>\n<style>y</style>");
    expect(of_type(tokens, "tag_name")).toEqual([
      "template",
      "p",
      "p",
      "template",
      "script",
      "script",
      "style",
      "style",
    ]);
    expect(of_type(tokens, "raw_script")).toEqual(["x"]);
    expect(of_type(tokens, "raw_style")).toEqual(["y"]);
  });

  it("reads a script up to its own end tag in any case, and no other", () => {
    const tokens = raw("<script>a</scripts> b </div> c</SCRIPT >d");
    expect(of_type(tokens, "raw_script")).toEqual(["a</scripts> b </div> c"]);
    expect(of_type(tokens, "tag_name")).toEqual(["script", "SCRIPT"]);
  });

  it("ends a script at an end tag only before a space or `>`, as Vue does", () => {
    expect(of_type(raw("<script>a</script/>b</script>"), "raw_script")).toEqual(["a</script/>b"]);
  });

  it("reads a template with a lang other than html as plain text", () => {
    for (const lang of ['"pug"', "'pug'", "pug", '"ejs"']) {
      const tokens = raw(`<template lang=${lang}>\n  p {{ a }} <b :c="d">\n</template>`);
      expect([lang, of_type(tokens, "raw_vue_expression")]).toEqual([lang, []]);
      expect([lang, of_type(tokens, "tag_name")]).toEqual([lang, ["template", "template"]]);
    }
  });

  it("reads a template with lang html, empty or bare html as a template", () => {
    for (const lang of ['"html"', "''", "html", '""']) {
      const tokens = raw(`<template lang=${lang}><b>{{ a }}</b></template>`);
      expect([lang, of_type(tokens, "raw_vue_expression")]).toEqual([lang, [" a "]]);
    }
  });

  it("keeps the first lang other than html on a template, as Vue does", () => {
    const tokens = raw('<template lang="pug" lang="html">{{ a }}</template>');
    expect(of_type(tokens, "raw_vue_expression")).toEqual([]);
  });

  it("reads `lang=html/` as a lang other than html", () => {
    expect(of_type(raw("<template lang=html/>{{ a }}</template>"), "expression")).toEqual([]);
  });

  it("reads other blocks as plain text up to their end tag", () => {
    const tokens = raw(
      '<i18n>{ "a": "<b>x</b>" }</i18n><docs># <x-y></x-y></docs><route>{}</route>',
    );
    expect(of_type(tokens, "tag_name")).toEqual(["i18n", "i18n", "docs", "docs", "route", "route"]);
  });

  it("ends a block of another name at any end tag", () => {
    expect(of_type(raw("<story>a</b>c</story>"), "tag_name")).toEqual(["story", "b", "story"]);
  });

  it("reads comments and text between blocks", () => {
    const tokens = raw("<!-- a --> text <!-- b -->\n<template></template>");
    expect(of_type(tokens, "comment")).toEqual(["<!-- a ", "-->", "<!-- b ", "-->"]);
  });

  it("closes a block with `/>`, spaces allowed before `>`", () => {
    for (const src of ["<script src=a.js />b", "<script / >b", "<script/>b"]) {
      expect([src, of_type(raw(src), "raw_script")]).toEqual([src, []]);
    }
    // an unquoted value takes the `/`, as in Vue
    expect(of_type(raw("<script src=a.js/ >b"), "raw_script")).toEqual(["b"]);
  });

  it("ends a block's tag at `</` and reads the end tag", () => {
    expect(of_type(raw("<script </script>a"), "raw_script")).toEqual([]);
  });

  it("reads a `<` that starts no tag as text", () => {
    expect(raw("a < b <3 <")).toEqual([
      ["punctuation", "<"],
      ["punctuation", "<"],
      ["punctuation", "<"],
    ]);
  });
});

describe("template", () => {
  it("reads interpolations up to the first `}}`, strings and all", () => {
    const tokens = raw('<template>{{ "}}" }}{{{ a }}}</template>');
    expect(of_type(tokens, "raw_vue_expression")).toEqual([' "', "{ a "]);
  });

  it("reads directives, shorthands, arguments and modifiers", () => {
    const tokens = raw(
      '<template><a v-on:click.stop="f" :b="c" @d.e="g" #h="i" .j="k" v-if="l"></a></template>',
    );
    expect(tokens.slice(4, 41)).toEqual([
      ["attr_name", "v-on"],
      ["punctuation", ":"],
      ["attr_name", "click"],
      ["punctuation", "."],
      ["attr_name", "stop"],
      ["operator", "="],
      ["string", '"'],
      ["raw_vue_expression", "f"],
      ["string", '"'],
      ["punctuation", ":"],
      ["attr_name", "b"],
      ["operator", "="],
      ["string", '"'],
      ["raw_vue_expression", "c"],
      ["string", '"'],
      ["punctuation", "@"],
      ["attr_name", "d"],
      ["punctuation", "."],
      ["attr_name", "e"],
      ["operator", "="],
      ["string", '"'],
      ["raw_vue_expression", "g"],
      ["string", '"'],
      ["punctuation", "#"],
      ["attr_name", "h"],
      ["operator", "="],
      ["string", '"'],
      ["raw_vue_expression", "i"],
      ["string", '"'],
      ["punctuation", "."],
      ["attr_name", "j"],
      ["operator", "="],
      ["string", '"'],
      ["raw_vue_expression", "k"],
      ["string", '"'],
      ["attr_name", "v-if"],
      ["operator", "="],
    ]);
  });

  it("reads a dynamic argument as an expression, only from the argument's start", () => {
    const tokens = raw('<template><a :[key]="v" @[ev].once="h" :b[c.d]="w"></a></template>');
    expect(of_type(tokens, "raw_vue_expression")).toEqual(["key", "v", "ev", "h", "w"]);
    expect(of_type(tokens, "attr_name")).toEqual(["once", "b[c.d]"]);
  });

  it("reads static attribute values as strings, quoted or not", () => {
    const tokens = raw("<template><a b=\"c\" d='e' f=g h i=></a></template>");
    expect(of_type(tokens, "string")).toEqual(['"c"', "'e'", "g"]);
    expect(of_type(tokens, "attr_name")).toEqual(["b", "d", "f", "h", "i"]);
  });

  it("reads `v-` with no name as a plain attribute, as Vue does", () => {
    const tokens = raw('<template><a v-:b="c" v-="d"></a></template>');
    expect(of_type(tokens, "raw_vue_expression")).toEqual([]);
  });

  it("splits a v-for value at the first `in` or `of` with spaces around it", () => {
    const cases: [string, string[]][] = [
      ['"(a, i) in list"', ["(a, i) ", " list"]],
      ['"x of 10"', ["x ", " 10"]],
      ["'{ a } in b'", ["{ a } ", " b"]],
      ['"in in in b"', ["in ", " in b"]],
      ['"a in"', ["a in"]],
      ['"a in "', ["a in "]],
      ['"index of"', ["index of"]],
      ['"a\tof\nb"', ["a\t", "\nb"]],
      ["a", ["a"]],
    ];
    for (const [value, expressions] of cases) {
      const tokens = raw(`<template><a v-for=${value} :b="c"></a></template>`);
      const got = of_type(tokens, "raw_vue_expression").slice(0, -1);
      expect([value, got]).toEqual([value, expressions]);
      expect([value, of_type(tokens, "keyword").length]).toEqual([value, expressions.length - 1]);
    }
  });

  it("splits a v-for value with an argument or modifiers too", () => {
    const tokens = raw('<template><a v-for:b.c="x in y" v-for.d="p of q"></a></template>');
    expect(of_type(tokens, "keyword")).toEqual(["in", "of"]);
  });

  it("counts nested templates to find the end of the outer one", () => {
    const tokens = raw(
      "<template><template v-if=a><template #b>x</template></template><template/></template><script>s</script>",
    );
    expect(of_type(tokens, "raw_script")).toEqual(["s"]);
  });

  it("ends the outer template at `</ template >` too, as Vue does", () => {
    expect(of_type(raw("<template>a</ template >\n<script>s</script>"), "raw_script")).toEqual([
      "s",
    ]);
  });

  it(`counts ${TEMPLATE_DEPTH} templates deep, the outer one included`, () => {
    const at = (depth: number) =>
      "<template>".repeat(depth) + "</template>".repeat(depth) + "<script>s</script>";
    expect(of_type(raw(at(TEMPLATE_DEPTH)), "raw_script")).toEqual(["s"]);
    // one deeper reads the last end tag after the template has closed
    expect(of_type(raw(at(TEMPLATE_DEPTH + 1)), "raw_script")).toEqual(["s"]);
    expect(of_type(raw(at(TEMPLATE_DEPTH + 1)), "tag_name").slice(-3, -2)).toEqual(["template"]);
  });

  it("reads script and style in a template as raw, title and textarea as text", () => {
    const tokens = raw(
      "<template><script>a<b</script><style>c<d</style><title>{{ e }}<f></title><textarea><g>{{ h }}</textarea></template>",
    );
    expect(of_type(tokens, "raw_script")).toEqual(["a<b"]);
    expect(of_type(tokens, "raw_style")).toEqual(["c<d"]);
    expect(of_type(tokens, "raw_vue_expression")).toEqual([" e ", " h "]);
    expect(of_type(tokens, "tag_name")).not.toContain("f");
    expect(of_type(tokens, "tag_name")).not.toContain("g");
  });

  it("reads a tag as raw only when its first two letters are lowercase, as Vue does", () => {
    const tokens = raw(
      "<template><scRIPT>a<b</SCRIPT><Script>c<d></Script><teXTArea><e></textarea><tex><td></template>",
    );
    expect(of_type(tokens, "raw_script")).toEqual(["a<b"]);
    expect(of_type(tokens, "tag_name")).toEqual([
      "template",
      "scRIPT",
      "SCRIPT",
      "Script",
      "d",
      "Script",
      "teXTArea",
      "textarea",
      "tex",
      "td",
      "template",
    ]);
  });

  it("reads comments, declarations, CDATA and processing instructions", () => {
    const tokens = raw(
      "<template><!-- a --><!--><!---><!DOCTYPE html><![CDATA[ <b> ]]><?x?></1></template>",
    );
    expect(tokens.map(([t]) => t).slice(3, -3)).toEqual([
      "comment",
      "comment",
      "comment",
      "comment",
      "doctype",
      "comment",
      "comment",
      "comment",
      "comment",
    ]);
  });

  it("does not close a tag at `/ >`, as Vue does", () => {
    const tokens = raw("<template><template v-if=a / >x</template>{{ y }}");
    expect(of_type(tokens, "raw_vue_expression")).toEqual(["a", " y "]);
    const closed = raw("<template><template v-if=a />x</template><script>s</script>");
    expect(of_type(closed, "raw_script")).toEqual(["s"]);
  });
});

describe("unfinished input", () => {
  it("reads an interpolation with no `}}` as text to the end, as Vue does", () => {
    const tokens = raw("<template><p>{{ a <b c=d></template><style>x</style>");
    expect(tokens.slice(-1)).toEqual([["punctuation", ">"]]);
  });

  it("reads a quoted value with no closing quote as text to the end", () => {
    for (const src of ['<template><a b="c></a></template>', "<template><a :b='c></a>"]) {
      const types = raw(src).map(([t]) => t);
      expect([src, types.includes("raw_vue_expression") || types.includes("string")]).toEqual([
        src,
        false,
      ]);
    }
  });

  it("reads a declaration or bogus comment with no `>` as text to the end", () => {
    for (const src of ["<template><!x <b>", "<template></1 <b>", "<template><?x <b>"]) {
      expect([src, of_type(raw(src), "tag_name")]).toEqual([src, ["template"]]);
    }
  });

  it("reads a comment with no end as a comment to the end", () => {
    expect(raw("<template><!-- a <b>").slice(-1)).toEqual([["comment", "<!-- a <b>"]]);
  });

  it("reads a script or style with no end tag to the end", () => {
    expect(of_type(raw("<script>a</scr"), "raw_script")).toEqual(["a</scr"]);
    expect(of_type(raw("<style>a"), "raw_style")).toEqual(["a"]);
  });

  it("never colors past the end of an unclosed tag at the end", () => {
    for (const src of [
      "<template><a",
      "<template><a :b",
      "<template><a :[b",
      "<template><a v-for",
    ]) {
      expect(() => read(src)).not.toThrow();
    }
  });
});

describe("embedding", () => {
  it("reads a script by its lang", () => {
    const types = (lang: string) => full(`<script${lang}>let a: T = 1</script>`).map(([t]) => t);
    expect(types("")).toContain("keyword");
    expect(types("")).not.toContain("type");
    expect(types(' lang="ts"')).toContain("type");
    expect(types(" lang='tsx'")).toContain("type");
    expect(types(" lang=js")).toContain("keyword");
    expect(types(" lang=js")).not.toContain("type");
    expect(types(' lang="coffee"')).not.toContain("keyword");
  });

  it("reads a style by its lang, scss, less and postcss as css", () => {
    for (const lang of ["", ' lang="css"', ' lang="scss"', " lang=less", ' lang="postcss"']) {
      expect([lang, full(`<style${lang}>a { b: c }</style>`).map(([t]) => t)]).toEqual([
        lang,
        expect.arrayContaining(["property"]),
      ]);
    }
    for (const lang of [' lang="sass"', ' lang="stylus"', ' lang="x"']) {
      expect([lang, full(`<style${lang}>a { b: c }</style>`).map(([t]) => t)]).toEqual([
        lang,
        expect.not.arrayContaining(["property"]),
      ]);
    }
  });

  it("does not take a directive named lang as the lang", () => {
    expect(full('<script :lang="ts">let a: T = 1</script>').map(([t]) => t)).not.toContain("type");
  });

  it("reads template expressions as TypeScript when a script is ts or tsx", () => {
    const template = "<template>{{ a satisfies B }}</template>";
    expect(of_type(full(`${template}<script setup lang="ts"></script>`), "type")).toEqual(["B"]);
    expect(of_type(full(`${template}<script lang="tsx"></script>`), "type")).toEqual(["B"]);
    expect(of_type(full(`${template}<script></script>`), "type")).toEqual([]);
    expect(of_type(full(`${template}<script lang="ts">a</script>`), "type")).toEqual(["B"]);
    expect(of_type(full(`<script lang="ts">a</script>${template}`), "type")).toEqual(["B"]);
    expect(of_type(full(`${template}<style lang="ts"></style>`), "type")).toEqual([]);
  });

  it("reads a directive value as an expression, so braces make an object", () => {
    const tokens = full('<template><a :class="{ b: c }"></a></template>');
    expect(of_type(tokens, "property")).toEqual(["b"]);
  });

  it("gives back every character of an expression and nothing outside it", () => {
    const src = "<template>{{ a // b }}{{ ( }}{{ ) }}{{ `x }}</template>";
    const result = read(src);
    for (let i = 0; i < result.tokens.length; i += 3) {
      expect(result.tokens[i + 2]).toBeLessThanOrEqual(src.length);
    }
    expect(full(src).slice(-3)).toEqual([
      ["punctuation", "</"],
      ["tag_name", "template"],
      ["punctuation", ">"],
    ]);
  });
});

describe("stack balance", () => {
  it("reads the tail after 300 copies of every construct", () => {
    const unit =
      '<template><template v-if="a"><b :c="d" @e.f="g" v-for="h in i">{{ j }}</b><!-- k --></template>' +
      "<template #l /><textarea>{{ m }}</textarea><script>n</script></template>" +
      '<script lang="ts">o</script><style>p</style><docs>q</docs><x-y>r</x-y>\n';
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
    const html = language()("<template><a :b=\"c < d && 'e'\">{{ f > g }}</a></template>");
    expect(html).not.toMatch(/<a |<\/a>|&&|'e'/);
  });
});

// Fixture snapshots: each `test/<name>.vue` pairs with `test/<name>.output.js`
// (regenerate with `node generate-snapshots.js` after a build)
const test_dir = path.join(import.meta.dirname, "..", "test");
const fixtures = fs
  .readdirSync(test_dir)
  .filter((f) => f.endsWith(".vue"))
  .sort();
const outputs = import.meta.glob("../test/*.output.js", { eager: true }) as Record<
  string,
  { test: unknown[] }
>;

describe("fixtures", () => {
  for (const file of fixtures) {
    const base = file.replace(".vue", "");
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
